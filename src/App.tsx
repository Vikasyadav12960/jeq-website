import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { DOWNLOAD_PATH, LOGIN_PATH, ROLES, normalizeRole, CREW, type CrewId } from './content';
import type { ActiveRole } from './types';
import { useRoute } from './lib/router';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { WhoSection } from './components/WhoSection';
import { DaySection } from './components/DaySection';
import { SplitSection } from './components/SplitSection';
import { CrewSection } from './components/CrewSection';
import { BossSection } from './components/BossSection';
import { FaqSection } from './components/FaqSection';
import { FinalCta } from './components/FinalCta';
import { Footer } from './components/Footer';

const FIRST = ROLES[0];

// The account pages carry Supabase, so they load only when their route is
// opened. The landing page's first paint stays the size it was before accounts
// moved off localStorage.
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((module) => ({ default: module.LoginPage })),
);
const DownloadPage = lazy(() =>
  import('./pages/DownloadPage').then((module) => ({ default: module.DownloadPage })),
);

/** Matches the auth shell so the chunk swap does not flash a bare page. */
function AccountLoading() {
  return (
    <div className="auth-page">
      <div className="auth-grain" aria-hidden="true" />
      <main className="auth-main">
        <div className="container auth-shell">
          <div className="auth-card acct-loading" role="status" aria-live="polite">
            <span className="auth-spinner" aria-hidden="true" />
            Loading…
          </div>
        </div>
      </main>
    </div>
  );
}

function accountPageFor(path: string) {
  if (path === LOGIN_PATH) return <LoginPage />;
  if (path === DOWNLOAD_PATH) return <DownloadPage />;
  return null;
}

export default function App() {
  const route = useRoute();

  const [activeRole, setActiveRole] = useState<ActiveRole>({
    index: 0,
    label: FIRST.label,
    word: FIRST.word,
    custom: false,
  });

  const selectRole = useCallback((index: number) => {
    const role = ROLES[index];
    setActiveRole({ index, label: role.label, word: role.word, custom: false });
  }, []);

  const cycleRole = useCallback(() => {
    setActiveRole((previous) => {
      const index = (previous.index + 1) % ROLES.length;
      const role = ROLES[index];
      return { index, label: role.label, word: role.word, custom: false };
    });
  }, []);

  const applyCustom = useCallback(
    (raw: string) => {
      const cleaned = normalizeRole(raw);
      if (!cleaned) return false;

      const builtIn = ROLES.findIndex((role) => role.word === cleaned);
      if (builtIn >= 0) {
        selectRole(builtIn);
        return true;
      }

      setActiveRole((previous) => {
        let hash = 7;
        for (const char of cleaned) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
        const offset = (hash % (ROLES.length - 1)) + 1;
        const index = (previous.index + offset) % ROLES.length;
        const label = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
        return { index, label, word: cleaned, custom: true };
      });
      return true;
    },
    [selectRole],
  );

  const [crewId, setCrewId] = useState<CrewId>(CREW[0].id);

  const palette = ROLES[activeRole.index];
  const activeKey = activeRole.custom ? null : palette.key;

  // Start each new page at the top, but leave the initial load's scroll alone.
  const previousPath = useRef(route.path);
  useEffect(() => {
    if (previousPath.current === route.path) return;
    previousPath.current = route.path;
    window.scrollTo(0, 0);
  }, [route.path]);

  const accountPage = accountPageFor(route.path);

  return (
    <MotionConfig reducedMotion="user">
      {accountPage ? (
        <Suspense fallback={<AccountLoading />}>{accountPage}</Suspense>
      ) : (
        <>
          <a className="skip-link" href="#main">
            Skip to content
          </a>
          <Navbar />
          <main id="main">
            <Hero activeRole={activeRole} palette={palette} onCycle={cycleRole} onApplyCustom={applyCustom} />
            <WhoSection displayIndex={activeRole.index} activeKey={activeKey} onSelect={selectRole} />
            <DaySection />
            <SplitSection onPickCrew={setCrewId} />
            <CrewSection activeId={crewId} onSelect={setCrewId} />
            <BossSection />
            <FaqSection />
            <FinalCta suggestedRole={activeRole.word} palette={palette} />
          </main>
          <Footer />
        </>
      )}
    </MotionConfig>
  );
}
