import { useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { CREW, SPLIT_STEPS, type CrewId, type CrewMember } from '../content';
import { useParallax } from '../hooks/useParallax';
import { CrewFigure } from './CrewFallback';
import { JellyFallback } from './JellyFallback';
import { Reveal, RevealGroup, RevealItem, RevealWords } from './Reveal';

const CORE = {
  color: '#2f8fe8',
  colorDark: '#0c4f9b',
  colorLight: '#9ed6ff',
};

const RING_STEP = 360 / CREW.length;

const FRIEND_HIDDEN = { opacity: 0, scale: 0.5, y: 12 };
const FRIEND_VISIBLE = { opacity: 1, scale: 1, y: 0 };
const FRIEND_VARIANTS = { hidden: FRIEND_HIDDEN, visible: FRIEND_VISIBLE };

// Each friend pops in with its own delay, in crew order. Kept as a plain
// per-item transition (not a dynamic variant function) so the index is never
// at the mercy of variant-propagation custom values.
function friendTransition(index: number) {
  return {
    delay: 0.14 + index * 0.075,
    scale: { type: 'spring' as const, stiffness: 380, damping: 18, mass: 0.7 },
    y: { type: 'spring' as const, stiffness: 380, damping: 22, mass: 0.7 },
    opacity: { duration: 0.24, ease: 'easeOut' as const },
  };
}

function friendVars(member: CrewMember, index: number) {
  return {
    '--c-color': member.color,
    '--c-dark': member.colorDark,
    '--c-light': member.colorLight,
    '--c-ink': member.ink,
    '--c-tint': member.tint,
    '--c-tint-strong': member.tintStrong,
    '--a': `${index * RING_STEP}deg`,
  } as CSSProperties;
}

interface SplitSectionProps {
  /** Select a friend in the Crew section (state lives in App). */
  onPickCrew: (id: CrewId) => void;
}

export function SplitSection({ onPickCrew }: SplitSectionProps) {
  const [activeStep, setActiveStep] = useState(1);
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  // Turn the rings and the friend orbit only while the stage is on screen,
  // and never under reduced motion.
  const stageInView = useInView(stageRef, { amount: 0.12 });
  const spin = stageInView && !reduced;
  // Friends pop in one after another the first time the stage is 1/5 in view.
  const friendsIn = useInView(stageRef, { once: true, amount: 0.2 });

  // Decorative sparkles drift at different rates as the section passes.
  const sparkA = useParallax(sectionRef, { from: 18, to: -24 });
  const sparkB = useParallax(sectionRef, { from: 34, to: -16 });
  const sparkC = useParallax(sectionRef, { from: -16, to: 26 });

  // A plain tap or click picks the friend and lands on them in the crew
  // section; modified clicks (new tab, etc.) keep the native #crew link.
  // Wide screens land on the section top; narrower single-column layouts land
  // on the friend's roster chip so the chip and their card are both in view.
  const pickFriend = (id: CrewId) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onPickCrew(id);
    const button = document.getElementById(`crew-pick-${id}`);
    const narrow = window.matchMedia('(max-width: 1279px)').matches;
    const onChip = narrow && button !== null;
    const target = onChip ? button : document.getElementById('crew');
    target?.scrollIntoView({
      behavior: reduced ? 'auto' : 'smooth',
      block: onChip ? 'center' : 'start',
    });
    if (window.location.hash !== '#crew') window.history.pushState(null, '', '#crew');
    // Fragment navigation is bypassed, so nothing steals focus from the chip.
    requestAnimationFrame(() => {
      if (button instanceof HTMLButtonElement) button.focus({ preventScroll: true });
    });
  };

  return (
    <section id="team" ref={sectionRef} className="split" aria-labelledby="split-title">
      <div className="split-grain" aria-hidden="true" />
      <div className="container split-grid">
        <div className="split-copy">
          <Reveal variant="blur" y={14} amount={0.4}>
            <p className="eyebrow eyebrow--blue">
              <span className="eyebrow-dot" aria-hidden="true" />
              How he splits
            </p>
          </Reveal>
          <RevealWords
            id="split-title"
            className="section-title split-title"
            segments={[
              { text: 'Too big for one?' },
              { text: 'He splits.', className: 'split-title-em', break: true },
            ]}
            amount={0.5}
          />
          <Reveal delay={0.24} y={18} amount={0.4}>
            <p className="split-lede">
              Some jobs do not fit in one pair of hands. Jeq peels off a small team, points everyone at
              the same plan, and melts back into one answer.
            </p>
          </Reveal>

          <RevealGroup as="ol" className="split-steps" delay={0.06} stagger={0.075} amount={0.25}>
            {SPLIT_STEPS.map((step, index) => {
              const open = activeStep === index;
              return (
                <RevealItem
                  as="li"
                  key={step.title}
                  className={`split-step-item${open ? ' is-active' : ''}`}
                  variant="left"
                >
                  <button
                    type="button"
                    className="split-step-btn"
                    aria-expanded={open}
                    aria-controls={`split-body-${index}`}
                    onClick={() => setActiveStep(index)}
                  >
                    <span className="split-step-num" aria-hidden="true">
                      0{index + 1}
                    </span>
                    <span className="split-step-title">{step.title}</span>
                  </button>
                  <div
                    id={`split-body-${index}`}
                    className={`split-step-panel${open ? ' is-open' : ''}`}
                    aria-hidden={!open}
                  >
                    <div className="split-step-panel-inner">
                      <p>{step.body}</p>
                    </div>
                  </div>
                </RevealItem>
              );
            })}
          </RevealGroup>

          <Reveal delay={0.12} y={16} amount={0.6}>
            <p className="split-foot">Ten friends, one lead — tap any friend to meet them.</p>
          </Reveal>
        </div>

        <Reveal className="split-stage-wrap" delay={0.08} amount={0.18} y={30} variant="pop">
          <div
            ref={stageRef}
            className="split-stage"
            data-step={activeStep}
            data-spin={spin ? 'true' : 'false'}
            role="group"
            aria-label="Jeq the team lead, with his ten friends from Team Zero orbiting him. Pick a friend to meet them."
          >
            <svg className="split-orbits" viewBox="0 0 600 600" aria-hidden="true" focusable="false">
              <g className="orbit-frame">
                <ellipse cx="300" cy="300" rx="214" ry="214" className="orbit orbit--outer" />
                <circle cx="450" cy="468" r="7" className="orbit-dot orbit-dot--a" />
                <circle cx="514" cy="230" r="5" className="orbit-dot orbit-dot--b" />
                <circle cx="195" cy="498" r="6" className="orbit-dot orbit-dot--c" />
              </g>
              <ellipse cx="300" cy="300" rx="128" ry="128" className="orbit orbit--inner" />
            </svg>

            <motion.span
              className="split-spark-drift split-spark-drift--a"
              aria-hidden="true"
              style={sparkA ? { y: sparkA } : undefined}
            >
              <span className="split-spark split-spark--a" />
            </motion.span>
            <motion.span
              className="split-spark-drift split-spark-drift--b"
              aria-hidden="true"
              style={sparkB ? { y: sparkB } : undefined}
            >
              <span className="split-spark split-spark--b" />
            </motion.span>
            <motion.span
              className="split-spark-drift split-spark-drift--c"
              aria-hidden="true"
              style={sparkC ? { y: sparkC } : undefined}
            >
              <span className="split-spark split-spark--c" />
            </motion.span>
            <span className="split-dot split-dot--a" aria-hidden="true" />
            <span className="split-dot split-dot--b" aria-hidden="true" />

            <div className="split-core">
              <span className="split-core-pulse" aria-hidden="true" />
              <JellyFallback
                color={CORE.color}
                colorDark={CORE.colorDark}
                colorLight={CORE.colorLight}
                className="split-core-blob"
              />
            </div>

            <span className="split-core-tag" aria-hidden="true">
              Jeq · team lead
            </span>

            <ul className="split-orbit">
              {CREW.map((member, index) => (
                <li key={member.id} className="split-friend" style={friendVars(member, index)}>
                  <a
                    className="split-friend-link"
                    href="#crew"
                    aria-label={`${member.name}, ${member.role} — meet ${member.name} in the crew`}
                    onClick={pickFriend(member.id)}
                  >
                    <motion.span
                      className="split-friend-pop"
                      variants={FRIEND_VARIANTS}
                      initial={reduced ? false : 'hidden'}
                      animate={reduced || friendsIn ? 'visible' : 'hidden'}
                      transition={friendTransition(index)}
                    >
                      <span className="split-friend-face">
                        <span className="split-friend-bubble">
                          <CrewFigure member={member} className="split-friend-figure" />
                        </span>
                        <span className="split-friend-name">{member.name}</span>
                      </span>
                    </motion.span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
