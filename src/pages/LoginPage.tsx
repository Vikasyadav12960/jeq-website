import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { DOWNLOAD_PATH, LOGIN_PATH, ROLES, normalizeRole, type Role, type RoleKey } from '../content';
import { navigate, useRoute } from '../lib/router';
import {
  authReady,
  currentAccount,
  isRemoteAuth,
  signIn,
  signUp,
  subscribe,
  type AuthResult,
} from '../lib/accountStore';
import { ArrowIcon } from '../components/Icons';
import { BrandMark } from '../components/BrandMark';
import { JellyDoodle } from '../components/JellyDoodle';

type Mode = 'create' | 'signin';
type FieldKey = 'name' | 'email' | 'password';
type FieldErrors = Partial<Record<FieldKey, string>>;

/** Deliberately forgiving: the store does the real check, this just catches typos early. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function roleFromParam(raw: string | null): RoleKey {
  const word = normalizeRole(raw ?? '');
  return ROLES.find((role) => role.word === word)?.key ?? 'writer';
}

/** Role colours as CSS custom properties so auth.css can tint whichever role is picked. */
function themeFor(role: Role): CSSProperties {
  return {
    '--acct-color': role.color,
    '--acct-dark': role.colorDark,
    '--acct-tint': role.tint,
    '--acct-tint-strong': role.tintStrong,
    '--acct-ink': role.ink,
  } as CSSProperties;
}

function describedBy(...ids: Array<string | false | undefined>): string | undefined {
  const value = ids.filter(Boolean).join(' ');
  return value || undefined;
}

/** True for an unmodified primary click, the only kind we turn into SPA navigation. */
function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

/** Sets the tab title while this page is mounted, then hands the old title back. */
function useDocumentTitle(title: string) {
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => {
      if (document.title === title) document.title = previous;
    };
  }, [title]);
}

function validate(mode: Mode, values: { name: string; email: string; password: string }): FieldErrors {
  const errors: FieldErrors = {};
  const name = values.name.trim();
  const email = values.email.trim();

  if (mode === 'create' && name.length < 2) {
    errors.name = 'Enter your name (at least 2 characters).';
  }
  if (!email) {
    errors.email = 'Enter your email address.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'That email doesn’t look right. Check for a typo.';
  }
  if (mode === 'create') {
    if (values.password.length < 8) errors.password = 'Use at least 8 characters for your password.';
  } else if (!values.password) {
    errors.password = 'Enter your password.';
  }
  return errors;
}

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M2.6 12S6.2 5.8 12 5.8 21.4 12 21.4 12 17.8 18.2 12 18.2 2.6 12 2.6 12Z" />
      <circle cx="12" cy="12" r="3.1" />
      {off && <path d="M4.4 4.4 19.6 19.6" />}
    </svg>
  );
}

interface FieldShellProps {
  id: string;
  label: string;
  hint?: { id: string; text: string };
  error?: string;
  children: ReactNode;
}

function FieldShell({ id, label, hint, error, children }: FieldShellProps) {
  return (
    <div className={`auth-field${error ? ' is-invalid' : ''}`}>
      <div className="auth-field-head">
        <label className="auth-label" htmlFor={id}>
          {label}
        </label>
        {hint && (
          <span className="auth-hint" id={hint.id}>
            {hint.text}
          </span>
        )}
      </div>
      {children}
      {error && (
        <p className="auth-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function AuthHeader() {
  const onHome = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isPlainLeftClick(event)) return;
    event.preventDefault();
    navigate('/');
  };

  return (
    <header className="auth-header">
      <div className="container auth-header-inner">
        <a className="brand auth-brand" href="/" onClick={onHome} aria-label="Jeq — back to the site">
          <BrandMark />
          <span>Jeq</span>
        </a>
        <a className="auth-back" href="/" onClick={onHome}>
          <ArrowIcon size={16} className="auth-back-icon" />
          Back to the site
        </a>
      </div>
    </header>
  );
}

function AuthVisual({ mode, role }: { mode: Mode; role: Role }) {
  const creating = mode === 'create';
  const word = creating ? role.word : 'Jeq';
  const wordSize = word.length <= 3 ? 'xs' : word.length <= 5 ? 'sm' : word.length <= 6 ? 'md' : word.length <= 8 ? 'lg' : 'xl';

  return (
    <aside className="auth-visual" style={themeFor(role)} aria-hidden="true">
      <span className="auth-visual-tag">
        <span className="auth-visual-dot" />
        {creating ? 'Your Jeq' : 'Welcome back'}
      </span>
      <div className="auth-visual-stage">
        <span className="auth-visual-word" data-size={wordSize}>
          {word}
        </span>
        <JellyDoodle kind={role.key} className="auth-visual-jelly" />
      </div>
      <div className="auth-visual-caption">
        <span className="auth-visual-kicker">{creating ? role.kicker : 'Your Jeq is waiting'}</span>
        <p className="auth-visual-line">
          {creating ? role.title : 'Sign in and we’ll take you straight to your account.'}
        </p>
      </div>
    </aside>
  );
}

export function LoginPage() {
  const route = useRoute();
  const modeParam = route.search.get('mode');
  const roleParam = route.search.get('role');

  const [mode, setMode] = useState<Mode>(() => (modeParam === 'signin' ? 'signin' : 'create'));
  const [roleKey, setRoleKey] = useState<RoleKey>(() => roleFromParam(roleParam));
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(false);
  const [leaving, setLeaving] = useState(() => currentAccount() !== null);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);
  // Set only when the page opened with an email-link callback in the query.
  const callbackRef = useRef<URLSearchParams | null>(
    ['code', 'error', 'error_code', 'error_description'].some((key) => route.search.has(key))
      ? route.search
      : null,
  );

  const role = ROLES.find((entry) => entry.key === roleKey) ?? ROLES[0];
  const creating = mode === 'create';

  useDocumentTitle(creating ? 'Create your Jeq account · Jeq' : 'Sign in · Jeq');

  // Follow the query string if this page is already mounted when it changes.
  useEffect(() => {
    setMode(modeParam === 'signin' ? 'signin' : 'create');
  }, [modeParam]);

  useEffect(() => {
    setRoleKey(roleFromParam(roleParam));
  }, [roleParam]);

  // Already signed in? Skip the form. Also follows a sign-in from another tab.
  useEffect(() => {
    let cancelled = false;
    const goToAccount = () => {
      if (cancelled) return;
      if (!currentAccount()) {
        // A mirror left behind by an expired Supabase session should not trap the spinner.
        setLeaving(false);
        return;
      }
      setLeaving(true);
      navigate(DOWNLOAD_PATH, { replace: true });
    };
    // Child effects run before App's route listener exists on a first page load,
    // so the opening check waits a microtask. Later store updates hit a live router.
    queueMicrotask(goToAccount);
    const unsubscribe = subscribe(goToAccount);
    // Supabase restores its session after the first render; follow that answer too.
    void authReady().then(() => {
      if (cancelled) return;
      if (currentAccount()) {
        goToAccount();
        return;
      }
      const callback = callbackRef.current;
      if (!callback) return;
      callbackRef.current = null;
      // The email link could not be exchanged: expired, already used, or
      // opened in another browser, where the PKCE verifier does not exist.
      setPending(false);
      setLeaving(false);
      setFormError(
        'That email link did not work. It may have expired, or been opened in a different browser. Sign in, or create the account again.',
      );
      const rest = new URLSearchParams(window.location.search);
      for (const key of ['code', 'error', 'error_code', 'error_description']) rest.delete(key);
      const query = rest.toString();
      navigate(`${LOGIN_PATH}${query ? `?${query}` : ''}`, { replace: true });
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // The banner is rendered on demand, so move focus to it once it exists.
  useEffect(() => {
    if (formError) bannerRef.current?.focus();
  }, [formError]);

  useEffect(() => {
    if (notice) noticeRef.current?.focus();
  }, [notice]);

  const focusField = (field: FieldKey) => {
    const target =
      field === 'name' ? nameRef.current : field === 'email' ? emailRef.current : passwordRef.current;
    (target ?? emailRef.current)?.focus();
  };

  const changeMode = (next: Mode) => {
    if (pending || next === mode) return;
    setMode(next);
    setErrors({});
    setFormError('');
    setNotice('');
    setPassword('');
    setShowPassword(false);
  };

  const setField = (field: FieldKey, value: string) => {
    if (field === 'name') setName(value);
    else if (field === 'email') setEmail(value);
    else setPassword(value);

    if (errors[field]) setErrors((previous) => ({ ...previous, [field]: undefined }));
    if (formError) setFormError('');
    if (notice) setNotice('');
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    const nextErrors = validate(mode, { name, email, password });
    setFormError('');
    setNotice('');
    if (nextErrors.name || nextErrors.email || nextErrors.password) {
      setErrors(nextErrors);
      focusField(nextErrors.name ? 'name' : nextErrors.email ? 'email' : 'password');
      return;
    }

    setErrors({});
    setPending(true);

    let result: AuthResult;
    try {
      result = creating
        ? await signUp({ name: name.trim(), email: email.trim(), password, role: role.word })
        : await signIn({ email: email.trim(), password });
    } catch {
      if (!mountedRef.current) return;
      setPending(false);
      setFormError('Something went wrong on this device. Please try again.');
      return;
    }

    if (!mountedRef.current) return;

    if (result.ok) {
      if (result.needsConfirmation) {
        // Confirmation is on: nobody is signed in yet, so keep the form and say what happened.
        setPending(false);
        setNotice(
          `Almost there — we sent a confirmation link to ${email.trim()}. Open it, then sign in.`,
        );
        return;
      }
      navigate(DOWNLOAD_PATH, { replace: true });
      return;
    }

    setPending(false);
    if (result.field === 'form' || (result.field === 'name' && !creating)) {
      setFormError(result.message);
      return;
    }

    const field: FieldKey = result.field;
    setErrors({ [field]: result.message });
    focusField(field);
  };

  const loadingCard = (
    <div className="auth-card acct-loading" role="status" aria-live="polite">
      <span className="auth-spinner" aria-hidden="true" />
      Checking your account…
    </div>
  );

  return (
    <div className="auth-page">
      <div className="auth-grain" aria-hidden="true" />
      <AuthHeader />
      <main className="auth-main">
        <div className="container auth-shell">
          {leaving ? (
            loadingCard
          ) : (
            <div className="auth-card">
              <section className="auth-panel auth-panel--form" aria-labelledby="login-title">
                <p className="eyebrow auth-eyebrow">
                  <span className="eyebrow-dot" aria-hidden="true" />
                  Early access
                </p>
                <h1 id="login-title" className="auth-title">
                  {creating ? 'Create your Jeq account.' : 'Welcome back.'}
                </h1>
                <p className="auth-lede">
                  {creating
                    ? 'Tell us who your Jeq should be, and we’ll let you know the moment the Windows 11 installer is ready for early testers.'
                    : 'Sign in to check your early-access status and get back to your Jeq.'}
                </p>

                <div className="auth-switch" role="group" aria-label="Account mode">
                  <button
                    type="button"
                    className="auth-switch-btn"
                    aria-pressed={creating}
                    disabled={pending}
                    onClick={() => changeMode('create')}
                  >
                    Create account
                  </button>
                  <button
                    type="button"
                    className="auth-switch-btn"
                    aria-pressed={!creating}
                    disabled={pending}
                    onClick={() => changeMode('signin')}
                  >
                    Sign in
                  </button>
                </div>

                <form className="auth-form" onSubmit={onSubmit} noValidate>
                  {notice && (
                    <div
                      className="auth-banner auth-banner--notice"
                      id="login-notice"
                      role="status"
                      aria-live="polite"
                      tabIndex={-1}
                      ref={noticeRef}
                    >
                      <span className="auth-banner-mark" aria-hidden="true">
                        ✓
                      </span>
                      <p>{notice}</p>
                    </div>
                  )}

                  {formError && (
                    <div className="auth-banner" role="alert" tabIndex={-1} ref={bannerRef}>
                      <span className="auth-banner-mark" aria-hidden="true">
                        !
                      </span>
                      <p>{formError}</p>
                    </div>
                  )}

                  {creating && (
                    <FieldShell id="login-name" label="Name" error={errors.name}>
                      <div className="auth-control">
                        <input
                          ref={nameRef}
                          id="login-name"
                          className="auth-input"
                          name="name"
                          type="text"
                          value={name}
                          onChange={(event) => setField('name', event.target.value)}
                          placeholder="What should we call you?"
                          autoComplete="name"
                          autoCapitalize="words"
                          spellCheck={false}
                          maxLength={60}
                          aria-invalid={errors.name ? true : undefined}
                          aria-describedby={describedBy(errors.name && 'login-name-error')}
                        />
                      </div>
                    </FieldShell>
                  )}

                  <FieldShell id="login-email" label="Email" error={errors.email}>
                    <div className="auth-control">
                      <input
                        ref={emailRef}
                        id="login-email"
                        className="auth-input"
                        name="email"
                        type="email"
                        value={email}
                        onChange={(event) => setField('email', event.target.value)}
                        placeholder="you@example.com"
                        autoComplete="email"
                        inputMode="email"
                        autoCapitalize="off"
                        spellCheck={false}
                        maxLength={254}
                        aria-invalid={errors.email ? true : undefined}
                        aria-describedby={describedBy(errors.email && 'login-email-error')}
                      />
                    </div>
                  </FieldShell>

                  <FieldShell
                    id="login-password"
                    label="Password"
                    hint={creating ? { id: 'login-password-hint', text: 'At least 8 characters' } : undefined}
                    error={errors.password}
                  >
                    <div className="auth-control auth-control--password">
                      <input
                        ref={passwordRef}
                        id="login-password"
                        className="auth-input"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(event) => setField('password', event.target.value)}
                        placeholder={creating ? 'Choose a password' : 'Your password'}
                        autoComplete={creating ? 'new-password' : 'current-password'}
                        autoCapitalize="off"
                        spellCheck={false}
                        maxLength={128}
                        aria-invalid={errors.password ? true : undefined}
                        aria-describedby={describedBy(
                          creating && 'login-password-hint',
                          errors.password && 'login-password-error',
                        )}
                      />
                      <button
                        type="button"
                        className="auth-eye"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        aria-controls="login-password"
                        onClick={() => setShowPassword((value) => !value)}
                      >
                        <EyeIcon off={showPassword} />
                      </button>
                    </div>
                  </FieldShell>

                  {creating && (
                    <fieldset className="auth-roles" style={themeFor(role)}>
                      <legend className="auth-label auth-roles-legend">What should Jeq be for you?</legend>
                      <div className="auth-role-list">
                        {ROLES.map((entry) => (
                          <button
                            key={entry.key}
                            type="button"
                            className="auth-role"
                            style={themeFor(entry)}
                            aria-pressed={entry.key === roleKey}
                            onClick={() => setRoleKey(entry.key)}
                          >
                            <span className="auth-role-dot" aria-hidden="true" />
                            {entry.label}
                          </button>
                        ))}
                      </div>
                      <p className="auth-role-note" aria-live="polite">
                        <span className="auth-role-note-kicker">{role.kicker}</span>
                        <span>{role.title}</span>
                      </p>
                    </fieldset>
                  )}

                  <button
                    type="submit"
                    className="btn btn-ink auth-submit"
                    disabled={pending}
                    aria-busy={pending || undefined}
                  >
                    {pending ? (
                      <>
                        <span className="auth-spinner" aria-hidden="true" />
                        {creating ? 'Creating account…' : 'Signing in…'}
                      </>
                    ) : (
                      <>
                        {creating ? 'Create account' : 'Sign in'}
                        <ArrowIcon size={18} />
                      </>
                    )}
                  </button>
                  <span className="sr-only" role="status">
                    {pending ? (creating ? 'Creating your account…' : 'Signing in…') : ''}
                  </span>
                </form>

                <div className="auth-footnote">
                  <p className="auth-fine">
                    {isRemoteAuth()
                      ? 'Your account is secured by Supabase.'
                      : 'Preview account — saved on this device until the Jeq service goes live.'}
                  </p>
                  <p className="auth-faq">
                    Questions?{' '}
                    <a className="auth-inline-link" href="/#questions">
                      Read the FAQ
                    </a>
                  </p>
                </div>
              </section>

              <AuthVisual mode={mode} role={role} />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
