/**
 * Account adapter for Jeq.
 *
 * Backed by Supabase Auth when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
 * are configured, otherwise by the local-preview implementation: same
 * SignUp/SignIn results, versioned `localStorage` keys (`jeq.accounts.v1`,
 * `jeq.session.v1`) and PBKDF2-SHA256 password hashes (a random 16-byte salt
 * and its own iteration count so the cost can be raised later without breaking
 * old accounts).
 *
 * Supabase restores its session asynchronously, but both account pages ask
 * `currentAccount()` during their first render. The signed-in account is
 * therefore mirrored into `jeq.account.v1` and read synchronously from there;
 * `authReady()` re-derives that mirror from the real session, which stays the
 * source of truth.
 */
import type { User } from '@supabase/supabase-js';
import { normalizeRole } from '../content';
import { remoteAuthEnabled, supabase } from './supabase';

export interface Account {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: number;
}

export type AuthField = 'name' | 'email' | 'password' | 'form';
export type AuthResult =
  | { ok: true; account: Account; needsConfirmation?: boolean }
  | { ok: false; field: AuthField; message: string };

type AuthFailure = Extract<AuthResult, { ok: false }>;

interface StoredAccount extends Account {
  salt: string;
  hash: string;
  iterations: number;
}

interface StoredSession {
  email: string;
  startedAt: number;
}

const ACCOUNTS_KEY = 'jeq.accounts.v1';
const SESSION_KEY = 'jeq.session.v1';
const MIRROR_KEY = 'jeq.account.v1';
const PBKDF2_ITERATIONS = 210_000;
const SALT_BYTES = 16;
const HASH_BYTES = 32;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STORAGE_ERROR: AuthFailure = {
  ok: false,
  field: 'form',
  message: 'This browser is blocking local storage, so preview accounts cannot be saved here.',
};

const CRYPTO_ERROR: AuthFailure = {
  ok: false,
  field: 'form',
  message: 'This browser cannot run the secure password check, so preview accounts are unavailable here.',
};

const INVALID_CREDENTIALS: AuthFailure = {
  ok: false,
  field: 'form',
  message: 'Email or password is incorrect.',
};

const ALREADY_REGISTERED: AuthFailure = {
  ok: false,
  field: 'email',
  message: 'An account with this email already exists. Sign in instead.',
};

const REMOTE_SIGNUP_ERROR: AuthFailure = {
  ok: false,
  field: 'form',
  message: 'We could not create your account. Please try again.',
};

const REMOTE_SIGNIN_ERROR: AuthFailure = {
  ok: false,
  field: 'form',
  message: 'We could not sign you in. Please try again.',
};

const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of [...listeners]) listener();
}

function onStorage(event: StorageEvent): void {
  const key = event.key;
  if (key === null || key === ACCOUNTS_KEY || key === SESSION_KEY || key === MIRROR_KEY) notify();
}

/** Fires on sign in/out/sign up and when another tab changes our keys. */
export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener('storage', onStorage);
  return () => {
    if (!listeners.delete(listener)) return;
    if (listeners.size === 0) window.removeEventListener('storage', onStorage);
  };
}

function storageBlocked(): boolean {
  try {
    const probe = '__jeq_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return false;
  } catch {
    return true;
  }
}

function readJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function isAccount(value: unknown): value is Account {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.name === 'string' &&
    typeof record.email === 'string' &&
    typeof record.role === 'string' &&
    typeof record.createdAt === 'number'
  );
}

function isStoredAccount(value: unknown): value is StoredAccount {
  if (!isAccount(value)) return false;
  const record = value as Account & Record<string, unknown>;
  return (
    typeof record.salt === 'string' &&
    typeof record.hash === 'string' &&
    typeof record.iterations === 'number'
  );
}

function readAccounts(): StoredAccount[] {
  const raw = readJson(ACCOUNTS_KEY);
  return Array.isArray(raw) ? raw.filter(isStoredAccount) : [];
}

function readSession(): StoredSession | null {
  const raw = readJson(SESSION_KEY);
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  if (typeof record.email !== 'string' || typeof record.startedAt !== 'number') return null;
  return { email: record.email, startedAt: record.startedAt };
}

/** Drops the salt and hash so they never leave this module. */
function publicAccount(record: StoredAccount): Account {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    role: record.role,
    createdAt: record.createdAt,
  };
}

function normalizeName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

function validateSignUp(name: string, email: string, password: string): AuthResult | null {
  if (name.length < 2) {
    return { ok: false, field: 'name', message: 'Enter your name (at least 2 characters).' };
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { ok: false, field: 'email', message: 'Enter a valid email address.' };
  }
  if (password.length < 8) {
    return { ok: false, field: 'password', message: 'Use at least 8 characters for your password.' };
  }
  return null;
}

function validateSignIn(email: string, password: string): AuthResult | null {
  if (!email) return { ok: false, field: 'email', message: 'Enter your email address.' };
  if (!EMAIL_PATTERN.test(email)) {
    return { ok: false, field: 'email', message: 'Enter a valid email address.' };
  }
  if (!password) return { ok: false, field: 'password', message: 'Enter your password.' };
  return null;
}

/* ---------- Supabase Auth ---------- */

function accountFromUser(user: User): Account {
  const email = user.email ?? '';
  const metadata: Record<string, unknown> = user.user_metadata ?? {};
  const rawName = typeof metadata.name === 'string' ? metadata.name : '';
  return {
    id: user.id,
    name: normalizeName(rawName) || email.split('@')[0],
    email,
    role: normalizeRole(String(metadata.role ?? '')) || 'writer',
    createdAt: Date.parse(user.created_at) || Date.now(),
  };
}

function readMirror(): Account | null {
  const raw = readJson(MIRROR_KEY);
  return isAccount(raw) ? raw : null;
}

function sameAccount(a: Account | null, b: Account | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.id === b.id &&
    a.name === b.name &&
    a.email === b.email &&
    a.role === b.role &&
    a.createdAt === b.createdAt
  );
}

/** Writes (or clears) the mirror and tells subscribers when the account changed. */
function mirrorUser(user: User | null): void {
  const next = user ? accountFromUser(user) : null;
  if (sameAccount(readMirror(), next)) return;
  try {
    if (next) window.localStorage.setItem(MIRROR_KEY, JSON.stringify(next));
    else window.localStorage.removeItem(MIRROR_KEY);
  } catch {
    // Storage unavailable: the mirror is only a cache, the session still holds.
  }
  notify();
}

if (supabase) {
  // One global listener: sign in, token refresh, user updates and sign out from
  // any tab keep the mirror honest, and our subscribers hear about each change.
  supabase.auth.onAuthStateChange((_event, session) => {
    mirrorUser(session?.user ?? null);
  });
}

let ready: Promise<void> | null = null;

/** Resolves once the stored Supabase session has been checked (immediately in local mode). */
export function authReady(): Promise<void> {
  if (!supabase) return Promise.resolve();
  ready ??= supabase.auth
    .getSession()
    .then(({ data, error }) => {
      // A failed check says nothing about the session, so leave the mirror alone.
      if (!error) mirrorUser(data.session?.user ?? null);
    })
    .catch(() => {});
  return ready;
}

/** Known sign-up failures get a specific line; anything else stays behind the generic one. */
function remoteSignUpError(message: string): AuthResult {
  if (/already registered|already exists/i.test(message)) return ALREADY_REGISTERED;
  if (/email_address_invalid|invalid email/i.test(message)) {
    return { ok: false, field: 'email', message: 'That email address was rejected. Use a different one.' };
  }
  if (/email rate limit|over_email_send_rate_limit|smtp_send_failed|smtp_authentication_failed|mail_domain_not_verified|bad_json|bad_request/i.test(message)) {
    return {
      ok: false,
      field: 'form',
      message:
        'Could not send the confirmation email — the hourly email limit was reached. Try again later, or sign in if the account already exists.',
    };
  }
  if (/rate limit|too many/i.test(message)) {
    return { ok: false, field: 'form', message: 'Too many attempts just now. Wait a minute and try again.' };
  }
  return REMOTE_SIGNUP_ERROR;
}

function remoteSignInError(message: string): AuthResult {
  if (/invalid login credentials|invalid_grant/i.test(message)) return INVALID_CREDENTIALS;
  if (/email not confirmed/i.test(message)) {
    return {
      ok: false,
      field: 'form',
      message: 'Confirm your email first — open the link we sent, then sign in.',
    };
  }
  if (/rate limit|too many/i.test(message)) {
    return { ok: false, field: 'form', message: 'Too many attempts just now. Wait a minute and try again.' };
  }
  return REMOTE_SIGNIN_ERROR;
}

async function signUpRemote(input: {
  name: string;
  email: string;
  password: string;
  role: string;
}): Promise<AuthResult> {
  if (!supabase) return REMOTE_SIGNUP_ERROR;

  const name = normalizeName(input.name);
  const email = normalizeEmail(input.email);
  const invalid = validateSignUp(name, email, input.password);
  if (invalid) return invalid;

  const role = normalizeRole(input.role) || 'writer';
  const { data, error } = await supabase.auth.signUp({
    email,
    password: input.password,
    options: {
      data: { name, role },
      emailRedirectTo: `${window.location.origin}/login?mode=signin`,
    },
  });

  if (error) return remoteSignUpError(error.message);
  if (data.user?.identities?.length === 0) return ALREADY_REGISTERED;
  if (!data.user) return REMOTE_SIGNUP_ERROR;

  if (!data.session) {
    // Email confirmation is on: the account exists, but nobody is signed in yet.
    return { ok: true, account: accountFromUser(data.user), needsConfirmation: true };
  }

  mirrorUser(data.session.user);
  return { ok: true, account: accountFromUser(data.session.user) };
}

async function signInRemote(input: { email: string; password: string }): Promise<AuthResult> {
  if (!supabase) return REMOTE_SIGNIN_ERROR;

  const email = normalizeEmail(input.email);
  const invalid = validateSignIn(email, input.password);
  if (invalid) return invalid;

  const { data, error } = await supabase.auth.signInWithPassword({ email, password: input.password });
  if (error) return remoteSignInError(error.message);
  if (!data.session) return REMOTE_SIGNIN_ERROR;

  mirrorUser(data.session.user);
  return { ok: true, account: accountFromUser(data.session.user) };
}

/* ---------- Local preview adapter ---------- */

/** A `Uint8Array` over a plain `ArrayBuffer`, which Web Crypto's `BufferSource` accepts. */
type Bytes = Uint8Array<ArrayBuffer>;

function toBase64(bytes: Bytes): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value: string): Bytes {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

async function deriveHash(password: string, salt: Bytes, iterations: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    key,
    HASH_BYTES * 8,
  );
  return new Uint8Array(bits);
}

/** Constant-ish time compare so a wrong hash does not stop at the first bad byte. */
function equalBytes(a: Bytes, b: Bytes): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) diff |= a[index] ^ b[index];
  return diff === 0;
}

async function signUpLocal(input: {
  name: string;
  email: string;
  password: string;
  role: string;
}): Promise<AuthResult> {
  if (storageBlocked()) return STORAGE_ERROR;

  const name = normalizeName(input.name);
  const email = normalizeEmail(input.email);
  const invalid = validateSignUp(name, email, input.password);
  if (invalid) return invalid;

  const accounts = readAccounts();
  if (accounts.some((account) => account.email === email)) {
    return ALREADY_REGISTERED;
  }

  const role = normalizeRole(input.role) || 'writer';

  let record: StoredAccount;
  try {
    const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
    const hash = await deriveHash(input.password, salt, PBKDF2_ITERATIONS);
    record = {
      id: crypto.randomUUID(),
      name,
      email,
      role,
      createdAt: Date.now(),
      salt: toBase64(salt),
      hash: toBase64(hash),
      iterations: PBKDF2_ITERATIONS,
    };
  } catch {
    return CRYPTO_ERROR;
  }

  const saved = writeJson(ACCOUNTS_KEY, [...accounts, record]);
  const session: StoredSession = { email, startedAt: Date.now() };
  if (!saved || !writeJson(SESSION_KEY, session)) {
    // Put the account list back if the session could not be stored.
    if (saved) writeJson(ACCOUNTS_KEY, accounts);
    return STORAGE_ERROR;
  }

  notify();
  return { ok: true, account: publicAccount(record) };
}

async function signInLocal(input: { email: string; password: string }): Promise<AuthResult> {
  if (storageBlocked()) return STORAGE_ERROR;

  const email = normalizeEmail(input.email);
  const invalid = validateSignIn(email, input.password);
  if (invalid) return invalid;

  const account = readAccounts().find((item) => item.email === email);

  let matches = false;
  try {
    // Derive even for an unknown email so both failures cost about the same.
    const salt = account ? fromBase64(account.salt) : new Uint8Array(SALT_BYTES);
    const iterations = account ? account.iterations : PBKDF2_ITERATIONS;
    const hash = await deriveHash(input.password, salt, iterations);
    matches = account !== undefined && equalBytes(hash, fromBase64(account.hash));
  } catch {
    return CRYPTO_ERROR;
  }

  if (!account || !matches) return INVALID_CREDENTIALS;

  const session: StoredSession = { email, startedAt: Date.now() };
  if (!writeJson(SESSION_KEY, session)) return STORAGE_ERROR;

  notify();
  return { ok: true, account: publicAccount(account) };
}

function signOutLocal(): void {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage unavailable: there is no session to clear.
  }
  notify();
}

/** Session email looked up against the stored accounts; null when signed out. */
function currentAccountLocal(): Account | null {
  const session = readSession();
  if (!session) return null;
  const record = readAccounts().find((account) => account.email === session.email);
  return record ? publicAccount(record) : null;
}

/* ---------- Public surface ---------- */

export async function signUp(input: {
  name: string;
  email: string;
  password: string;
  role: string;
}): Promise<AuthResult> {
  return supabase ? signUpRemote(input) : signUpLocal(input);
}

export async function signIn(input: { email: string; password: string }): Promise<AuthResult> {
  return supabase ? signInRemote(input) : signInLocal(input);
}

export function signOut(): void {
  const client = supabase;
  if (!client) {
    signOutLocal();
    return;
  }
  try {
    window.localStorage.removeItem(MIRROR_KEY);
  } catch {
    // Storage unavailable: there is no mirror to clear.
  }
  notify();
  // Pages expect a synchronous sign out. The call revokes the refresh token;
  // if it fails (offline, 5xx) auth-js keeps the local session, so clear it
  // locally instead of letting the next page load sign the user back in.
  void client.auth
    .signOut()
    .then(({ error }) => (error ? client.auth.signOut({ scope: 'local' }) : undefined))
    .catch(() => client.auth.signOut({ scope: 'local' }).catch(() => {}));
}

export function currentAccount(): Account | null {
  return supabase ? readMirror() : currentAccountLocal();
}

export function isRemoteAuth(): boolean {
  return remoteAuthEnabled;
}
