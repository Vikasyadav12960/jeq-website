import { useRef, type CSSProperties, type KeyboardEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MODEL_LINKS, ROLES, type RoleKey } from '../content';
import { LinkedText } from './ModelLinks';
import { JellyDoodle } from './JellyDoodle';
import { Reveal, RevealGroup, RevealItem, RevealWords } from './Reveal';

interface WhoSectionProps {
  /** Which palette the hero is currently wearing. Also decides the card shown. */
  displayIndex: number;
  /** The active built-in role key, or null when a custom role is active. */
  activeKey: RoleKey | null;
  onSelect: (index: number) => void;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EASE_POP: [number, number, number, number] = [0.34, 1.56, 0.64, 1];

const CARD_VARIANTS = {
  hidden: { opacity: 0, y: 16, scale: 0.992 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.32, ease: EASE_OUT } },
  exit: { opacity: 0, y: -10, scale: 0.992, transition: { duration: 0.24, ease: EASE_OUT } },
};

const VISUAL_VARIANTS = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.42, ease: EASE_OUT } },
};

const COPY_VARIANTS = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.055, delayChildren: 0.1 } },
};

const LINE_VARIANTS = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT } },
};

const TAG_LIST_VARIANTS = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.045 } },
};

const TAG_VARIANTS = {
  hidden: { opacity: 0, y: 10, scale: 0.86 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.44, ease: EASE_POP } },
};

export function WhoSection({ displayIndex, activeKey, onSelect }: WhoSectionProps) {
  const role = ROLES[displayIndex];
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const reduced = useReducedMotion();

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, current: number) => {
    let next = current;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (current + 1) % ROLES.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (current - 1 + ROLES.length) % ROLES.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = ROLES.length - 1;
    else return;
    event.preventDefault();
    tabRefs.current[next]?.focus();
    onSelect(next);
  };

  const cardStyle = {
    '--role-color': role.color,
    '--role-dark': role.colorDark,
    '--role-light': role.colorLight,
    '--role-tint': role.tint,
    '--role-tint-strong': role.tintStrong,
    '--role-ink': role.ink,
  } as CSSProperties;

  return (
    <section id="who" className="who section-pad" aria-labelledby="who-title">
      <div className="container">
        <div className="section-head section-head--center">
          <Reveal variant="blur" y={14} amount={0.4}>
            <p className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              Who he can be
            </p>
          </Reveal>
          <RevealWords
            id="who-title"
            className="section-title"
            segments={[{ text: 'One agent instead of sixteen.' }]}
            amount={0.5}
          />
          <Reveal delay={0.22} y={18} amount={0.4}>
            <p className="section-lede">
              Pick a hat. Underneath it is the same Jeq — same memory, same rules, same you.
            </p>
          </Reveal>
        </div>

        <RevealGroup
          className="role-tabs"
          role="group"
          aria-label="Pick who Jeq should be"
          stagger={0.05}
          amount={0.4}
        >
          {ROLES.map((item, index) => {
            const pressed = activeKey === item.key;
            return (
              <RevealItem key={item.key} variant="pop">
                <button
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  type="button"
                  className={`role-chip${pressed ? ' is-active' : ''}`}
                  aria-pressed={pressed}
                  onClick={() => onSelect(index)}
                  onKeyDown={(event) => onTabKeyDown(event, index)}
                >
                  <span className="role-chip-dot" style={{ background: item.color }} aria-hidden="true" />
                  {item.label}
                </button>
              </RevealItem>
            );
          })}
        </RevealGroup>

        <div className="role-card-shell" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.article
              key={role.key}
              className="role-card"
              style={cardStyle}
              variants={CARD_VARIANTS}
              initial={reduced ? false : 'hidden'}
              whileInView={reduced ? undefined : 'visible'}
              animate={reduced ? 'visible' : undefined}
              exit="exit"
              viewport={{ once: true, amount: 0.16 }}
              aria-labelledby={`role-title-${role.key}`}
            >
              <motion.div className="role-visual" variants={VISUAL_VARIANTS}>
                <span className="role-watermark" aria-hidden="true">
                  {role.label}
                </span>
                <span className="role-visual-glow" aria-hidden="true" />
                <JellyDoodle kind={role.key} className="role-doodle" label={`Jeq dressed as a ${role.word}`} />
              </motion.div>

              <motion.div className="role-copy" variants={COPY_VARIANTS}>
                <motion.p className="role-kicker" variants={LINE_VARIANTS}>
                  {role.kicker}
                </motion.p>
                <motion.h3 id={`role-title-${role.key}`} className="role-title" variants={LINE_VARIANTS}>
                  {role.title}
                </motion.h3>
                <motion.p className="role-desc" variants={LINE_VARIANTS}>
                  {role.description}
                </motion.p>

                <motion.ul
                  className="role-tags"
                  aria-label={`${role.label} strengths`}
                  variants={TAG_LIST_VARIANTS}
                >
                  {role.tags.map((tag) => (
                    <motion.li key={tag} variants={TAG_VARIANTS}>
                      {tag}
                    </motion.li>
                  ))}
                </motion.ul>

                <motion.p className="role-note" variants={LINE_VARIANTS}>
                  <span className="role-note-mark" aria-hidden="true" />
                  One memory. One set of rules. A new hat whenever the job changes.
                </motion.p>
              </motion.div>
            </motion.article>
          </AnimatePresence>
        </div>

        <Reveal className="model-strip" y={24} amount={0.2}>
          <div className="model-strip-copy">
            <h3>He borrows the brain you already trust.</h3>
            <p>
              <LinkedText text="No model is bundled in. Run Ollama or LM Studio on your own PC, or connect your own OpenAI, Anthropic, Gemini or OpenAI-compatible key." />
            </p>
          </div>
          <RevealGroup
            as="ul"
            className="model-chips"
            aria-label="Models Jeq can connect to"
            delay={0.14}
            stagger={0.055}
            amount={0.3}
          >
            {MODEL_LINKS.map((chip) => (
              <RevealItem as="li" key={chip.label} variant="pop">
                <a href={chip.href} target="_blank" rel="noopener noreferrer">
                  {chip.label}
                  <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true" focusable="false">
                    <path
                      d="M3.5 8.5 8.5 3.5M4.6 3.5h3.9v3.9"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </RevealItem>
            ))}
          </RevealGroup>
        </Reveal>
      </div>
    </section>
  );
}
