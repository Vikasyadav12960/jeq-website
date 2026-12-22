import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { motion } from 'motion/react';
import { LOGIN_PATH, normalizeRole, type Role } from '../content';
import { hrefFor, navigate } from '../lib/router';
import { useParallax } from '../hooks/useParallax';
import { ArrowIcon } from './Icons';
import { JellyDoodle } from './JellyDoodle';
import { Reveal, RevealGroup, RevealItem, RevealWords } from './Reveal';

interface FinalCtaProps {
  suggestedRole: string;
  palette: Role;
}

export function FinalCta({ suggestedRole, palette }: FinalCtaProps) {
  const [draft, setDraft] = useState(suggestedRole);
  const sectionRef = useRef<HTMLElement>(null);

  // Big "Jeq" word and the two sparks drift as the section passes.
  const wordY = useParallax(sectionRef, { from: 18, to: -26 });
  const sparkA = useParallax(sectionRef, { from: 26, to: -20 });
  const sparkB = useParallax(sectionRef, { from: -22, to: 24 });

  useEffect(() => {
    setDraft(suggestedRole);
  }, [suggestedRole]);

  const cleanRole = normalizeRole(draft) || 'writer';
  const loginHref = hrefFor(LOGIN_PATH, { role: cleanRole });

  // Enter in the role field goes to the create-account page with that role chosen.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setDraft(cleanRole);
    navigate(loginHref);
  };

  // Plain left-click stays in the app; modified and middle clicks keep the real href.
  const onGetJeq = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    setDraft(cleanRole);
    navigate(loginHref);
  };

  return (
    <section id="get" ref={sectionRef} className="get" aria-labelledby="get-title">
      <div className="get-grain" aria-hidden="true" />
      <div className="container get-inner">
        <div className="get-head">
          <Reveal variant="blur" y={14} amount={0.4}>
            <p className="eyebrow eyebrow--dark">
              <span className="eyebrow-dot" aria-hidden="true" />
              Early access
            </p>
          </Reveal>
          <RevealWords
            id="get-title"
            className="section-title get-title"
            segments={[{ text: 'Take him home.' }]}
            amount={0.5}
          />
          <Reveal delay={0.2} y={16} amount={0.4}>
            <p className="get-lede">
              Create your account, tell us who your Jeq should be, and we’ll write when the Windows 11
              installer is ready for early testers.
            </p>
          </Reveal>
        </div>

        <Reveal className="get-visual" delay={0.14} y={20} amount={0.25} variant="pop">
          <motion.span
            className="get-jelly-word"
            aria-hidden="true"
            style={wordY ? { y: wordY } : undefined}
          >
            Jeq
          </motion.span>
          <JellyDoodle kind={palette.key} className="get-doodle" label={`Jeq as a ${palette.word}`} />
          <motion.span
            className="get-spark-drift get-spark-drift--a"
            aria-hidden="true"
            style={sparkA ? { y: sparkA } : undefined}
          >
            <span className="get-spark get-spark--a" />
          </motion.span>
          <motion.span
            className="get-spark-drift get-spark-drift--b"
            aria-hidden="true"
            style={sparkB ? { y: sparkB } : undefined}
          >
            <span className="get-spark get-spark--b" />
          </motion.span>
        </Reveal>

        <Reveal className="get-cta" delay={0.24} y={22} amount={0.25}>
          <form className="cta-bar" onSubmit={onSubmit} noValidate>
            <label className="cta-label" htmlFor="take-role">
              Mine should be a
            </label>
            <input
              id="take-role"
              className="cta-input"
              name="role"
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={() => setDraft(cleanRole)}
              placeholder="writer"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={16}
              enterKeyHint="go"
            />
            <a className="btn btn-ink cta-submit" href={loginHref} onClick={onGetJeq}>
              Get Jeq
              <ArrowIcon size={18} />
            </a>
          </form>

          <p className="get-note">
            <span className="get-note-mark" aria-hidden="true">
              i
            </span>
            Jeq is still in development. There is no installer to download yet — create your account
            and we’ll tell you the moment the Windows 11 build is ready.
          </p>
        </Reveal>

        <RevealGroup className="get-status" delay={0.08} stagger={0.07} amount={0.18}>
          <RevealItem className="status-col" variant="up">
            <span className="status-col-label">Platform</span>
            <strong>Windows 11</strong>
            <span>Desktop app · Tauri + local engine</span>
          </RevealItem>
          <RevealItem className="status-col" variant="up">
            <span className="status-col-label">Installer</span>
            <strong className="status-pill status-pill--soon">
              <span className="status-dot" aria-hidden="true" />
              In development
            </strong>
            <span>No download available yet</span>
          </RevealItem>
          <RevealItem className="status-col" variant="up">
            <span className="status-col-label">Build progress</span>
            <strong>M0 done</strong>
            <span>Engine foundation and desktop shell are in place</span>
          </RevealItem>
          <RevealItem className="status-col" variant="up">
            <span className="status-col-label">Early list</span>
            <strong className="status-pill status-pill--open">Open an account</strong>
            <span>Create your login to join</span>
          </RevealItem>
        </RevealGroup>
      </div>
    </section>
  );
}
