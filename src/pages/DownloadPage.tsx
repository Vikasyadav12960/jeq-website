import { useEffect, useState, type CSSProperties, type MouseEvent } from 'react';
import {
  DOWNLOAD_URL,
  LOGIN_PATH,
  ROLES,
  normalizeRole,
  type Role,
  type RoleKey,
} from '../content';
import { hrefFor, navigate } from '../lib/router';
import { authReady, currentAccount, signOut, subscribe, type Account } from '../lib/accountStore';
import { ArrowIcon, CheckIcon } from '../components/Icons';
import { BrandMark } from '../components/BrandMark';
import { JellyDoodle } from '../components/JellyDoodle';

interface ResolvedRole {
  key: RoleKey;
  label: string;
  word: string;
  palette: Role;
}

/** Built-in roles keep their jelly; custom words borrow a palette from the same hash App uses. */
function resolveRole(raw: string): ResolvedRole {
  const word = normalizeRole(raw) || 'writer';
  const known = ROLES.find((role) => role.word === word);
  if (known) return { key: known.key, label: known.label, word: known.word, palette: known };

  let hash = 7;
  for (const char of word) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  const palette = ROLES[hash % ROLES.length];
  return {
    key: palette.key,
    label: word.charAt(0).toUpperCase() + word.slice(1),
    word,
    palette,
  };
}

function themeFor(role: Role): CSSProperties {
  return {
    '--acct-color': role.color,
    '--acct-dark': role.colorDark,
    '--acct-tint': role.tint,
    '--acct-tint-strong': role.tintStrong,
    '--acct-ink': role.ink,
  } as CSSProperties;
}

const STAGES = [
  { id: 'engine', name: 'Engine foundation', state: 'done' },
  { id: 'shell', name: 'Desktop shell', state: 'done' },
  { id: 'installer', name: 'Windows 11 installer', state: 'active' },
] as const;

const DONE_COUNT = STAGES.filter((stage) => stage.state === 'done').length;

function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] || 'friend';
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'J';
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : '';
  return `${first}${last}`.toUpperCase();
}

function memberSince(createdAt: number): string | null {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return null;
  return `Member since ${date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })}`;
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

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 4v10" />
      <path d="m7.5 10 4.5 4.5 4.5-4.5" />
      <path d="M5 19h14" />
    </svg>
  );
}

function SignOutIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
      <path d="m15 8 4 4-4 4" />
      <path d="M19 12H9" />
    </svg>
  );
}

function AuthHeader({ onHome }: { onHome: (event: MouseEvent<HTMLAnchorElement>) => void }) {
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

export function DownloadPage() {
  const [account, setAccount] = useState<Account | null>(() => currentAccount());

  useDocumentTitle('Your Jeq account · Jeq');

  // Stay in step with this tab and others; a missing account goes back to sign in.
  useEffect(() => {
    let cancelled = false;
    const sync = () => {
      const next = currentAccount();
      setAccount(next);
      if (!next && !cancelled) navigate(hrefFor(LOGIN_PATH, { mode: 'signin' }), { replace: true });
    };
    const unsubscribe = subscribe(sync);
    // Wait for Supabase to restore its session before deciding there is no
    // account; the promise also runs after App's route listener exists on a
    // first page load, which is why there is no separate queueMicrotask.
    void authReady().then(sync);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const onHome = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isPlainLeftClick(event)) return;
    event.preventDefault();
    navigate('/');
  };

  const handleSignOut = () => {
    signOut();
    navigate(hrefFor(LOGIN_PATH, { mode: 'signin' }), { replace: true });
  };

  if (!account) {
    return (
      <div className="auth-page">
        <div className="auth-grain" aria-hidden="true" />
        <AuthHeader onHome={onHome} />
        <main className="auth-main">
          <div className="container auth-shell">
            <div className="auth-card acct-loading" role="status" aria-live="polite">
              <span className="auth-spinner" aria-hidden="true" />
              Checking your account…
            </div>
          </div>
        </main>
      </div>
    );
  }

  const role = resolveRole(account.role);
  const palette = role.palette;
  const firstName = firstNameOf(account.name);
  const joined = memberSince(account.createdAt);
  const progress = `${(DONE_COUNT / STAGES.length) * 100}%`;

  return (
    <div className="auth-page acct-page" style={themeFor(palette)}>
      <div className="auth-grain" aria-hidden="true" />
      <AuthHeader onHome={onHome} />
      <main className="auth-main">
        <div className="container acct-wrap">
          <section className="auth-card acct-card" aria-labelledby="acct-title">
            <header className="acct-hero">
              <p className="eyebrow auth-eyebrow acct-eyebrow">
                <span className="eyebrow-dot" aria-hidden="true" />
                Early access
              </p>
              <div className="acct-medallion" aria-hidden="true">
                <JellyDoodle kind={palette.key} className="acct-medallion-jelly" />
              </div>
              <h1 id="acct-title" className="acct-title">
                You’re in, {firstName}.
              </h1>
              <p className="acct-lede">
                Signed in as <strong>{account.email}</strong>. Jeq will be your{' '}
                <span className="acct-role-pill">
                  <span className="acct-role-dot" aria-hidden="true" />
                  {role.label}
                </span>.
              </p>
            </header>

            <section className="acct-status" aria-labelledby="acct-status-title">
              <div className="acct-status-head">
                <h2 id="acct-status-title" className="acct-label">
                  Build status
                </h2>
                <span className="acct-badge">
                  <span className="acct-pulse" aria-hidden="true" />
                  In progress
                </span>
              </div>

              <ol className="acct-stages">
                {STAGES.map((stage) => (
                  <li key={stage.id} className={`acct-stage acct-stage--${stage.state}`}>
                    <span className="acct-stage-mark" aria-hidden="true">
                      {stage.state === 'done' ? <CheckIcon size={14} /> : <span className="acct-pulse" />}
                    </span>
                    <span className="acct-stage-name">{stage.name}</span>
                    <span className={`acct-stage-state acct-stage-state--${stage.state}`}>
                      {stage.state === 'done' ? 'Done' : 'In progress'}
                    </span>
                  </li>
                ))}
              </ol>

              <div className="acct-progress">
                <div
                  className="acct-progress-track"
                  role="progressbar"
                  aria-label="Build progress"
                  aria-valuemin={0}
                  aria-valuemax={STAGES.length}
                  aria-valuenow={DONE_COUNT}
                  aria-valuetext={`${DONE_COUNT} of ${STAGES.length} stages done`}
                >
                  <span className="acct-progress-fill" style={{ width: progress }} />
                </div>
                <p className="acct-progress-caption">
                  {DONE_COUNT} of {STAGES.length} stages done
                </p>
              </div>
            </section>

            <div className="acct-download">
              {DOWNLOAD_URL ? (
                <a className="btn btn-ink acct-download-btn" href={DOWNLOAD_URL} download>
                  <span className="acct-download-label">
                    <DownloadIcon />
                    Download for Windows 11
                  </span>
                </a>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-ink acct-download-btn"
                    disabled
                    aria-describedby="acct-download-note"
                  >
                    <span className="acct-download-label">
                      <DownloadIcon />
                      Download for Windows 11
                    </span>
                    <span className="acct-soon">Coming soon</span>
                  </button>
                  <p className="acct-download-note" id="acct-download-note">
                    The installer isn’t ready yet. We’ll email <strong>{account.email}</strong> the
                    moment it is.
                  </p>
                </>
              )}
            </div>

            <div className="acct-account">
              <span className="acct-avatar" aria-hidden="true">
                {initialsFor(account.name)}
              </span>
              <div className="acct-account-copy">
                <strong className="acct-account-name">{account.name}</strong>
                <span className="acct-account-mail">{account.email}</span>
                {joined && <span className="acct-account-meta">{joined}</span>}
              </div>
              <button type="button" className="btn btn-outline acct-signout" onClick={handleSignOut}>
                <SignOutIcon />
                Sign out
              </button>
            </div>
          </section>

          <div className="acct-foot">
            <a className="auth-back" href="/" onClick={onHome}>
              <ArrowIcon size={16} className="auth-back-icon" />
              Back to the site
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
