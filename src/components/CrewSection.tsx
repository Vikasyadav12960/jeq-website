import { useCallback, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { CREW, CREW_INTRO, type CrewId, type CrewMember } from '../content';
import { CrewFigure } from './CrewFallback';
import { CrewStage } from './CrewStage';
import { Reveal, RevealGroup, RevealItem, RevealWords } from './Reveal';

const COLS = 5;

function paletteVars(member: CrewMember) {
  return {
    '--c-color': member.color,
    '--c-dark': member.colorDark,
    '--c-light': member.colorLight,
    '--c-ink': member.ink,
    '--c-tint': member.tint,
    '--c-tint-strong': member.tintStrong,
  } as CSSProperties;
}

interface CrewSectionProps {
  /** Selected friend. Lives in App so the split orbit can pick a friend too. */
  activeId: CrewId;
  onSelect: (id: CrewId) => void;
}

/**
 * Team Zero: all ten friends on one stage. Every friend has a colour, a 3D
 * jelly figure with a signature prop, and a real button in the roster — the
 * roster and the detail card are the accessible source of truth; the stage
 * mirrors them and lets pointer users tap a figure directly.
 */
export function CrewSection({ activeId, onSelect }: CrewSectionProps) {
  const [hoverId, setHoverId] = useState<CrewId | null>(null);
  const pickRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const reduced = useReducedMotion();

  const select = onSelect;
  const hover = useCallback((id: CrewId | null) => setHoverId(id), []);

  const active = CREW.find((member) => member.id === activeId) ?? CREW[0];
  const activeIndex = CREW.findIndex((member) => member.id === active.id);

  // The roster is 5 columns on wide screens and 2 on small ones. Read the real
  // track count so ArrowUp / ArrowDown always move by one visual row.
  const rosterColumns = () => {
    const roster = pickRefs.current.find(Boolean)?.closest('.crew-roster');
    if (!roster) return COLS;
    const tracks = getComputedStyle(roster).gridTemplateColumns.split(' ').filter(Boolean).length;
    return tracks > 0 ? tracks : COLS;
  };

  const onPickKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const cols = rosterColumns();
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % CREW.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + CREW.length) % CREW.length;
    else if (event.key === 'ArrowDown') next = (index + cols) % CREW.length;
    else if (event.key === 'ArrowUp') next = (index - cols + CREW.length * 2) % CREW.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = CREW.length - 1;
    else return;
    event.preventDefault();
    pickRefs.current[next]?.focus();
    select(CREW[next].id);
  };

  return (
    <section id="crew" className="crew" aria-labelledby="crew-title">
      <div className="crew-grain" aria-hidden="true" />

      <div className="container">
        <div className="section-head section-head--center crew-head">
          <Reveal variant="blur" y={14} amount={0.4}>
            <p className="eyebrow crew-eyebrow">
              <span className="eyebrow-dot crew-eyebrow-dot" aria-hidden="true" />
              {CREW_INTRO.eyebrow}
            </p>
          </Reveal>
          <RevealWords
            id="crew-title"
            className="section-title crew-title"
            segments={[
              { text: CREW_INTRO.titleLead },
              { text: CREW_INTRO.titleEm, className: 'crew-title-em' },
            ]}
            amount={0.5}
          />
          <Reveal delay={0.22} y={18} amount={0.4}>
            <p className="section-lede crew-lede">{CREW_INTRO.lede}</p>
          </Reveal>
        </div>

        <div className="crew-layout">
          <Reveal className="crew-left" delay={0.05} amount={0.08}>
            <CrewStage activeId={activeId} hoverId={hoverId} onSelect={select} onHover={hover} />

            <RevealGroup
              className="crew-roster"
              role="group"
              aria-label="Pick a friend"
              delay={0.06}
              stagger={0.04}
              amount={0.12}
            >
              {CREW.map((member, index) => {
                const pressed = member.id === active.id;
                return (
                  <RevealItem key={member.id} className="crew-pick-cell" variant="pop">
                    <button
                      id={`crew-pick-${member.id}`}
                      ref={(el) => {
                        pickRefs.current[index] = el;
                      }}
                      type="button"
                      className="crew-pick"
                      style={paletteVars(member)}
                      aria-pressed={pressed}
                      aria-controls="crew-detail"
                      onClick={() => select(member.id)}
                      onKeyDown={(event) => onPickKeyDown(event, index)}
                      onPointerEnter={() => hover(member.id)}
                      onPointerLeave={() => setHoverId((current) => (current === member.id ? null : current))}
                      onFocus={() => hover(member.id)}
                      onBlur={() => setHoverId((current) => (current === member.id ? null : current))}
                    >
                      <span className="crew-swatch" aria-hidden="true" />
                      <span className="crew-pick-text">
                        <span className="crew-pick-name">{member.name}</span>
                        <span className="crew-pick-role">{member.role}</span>
                      </span>
                    </button>
                  </RevealItem>
                );
              })}
            </RevealGroup>
          </Reveal>

          <motion.article
            key={active.id}
            id="crew-detail"
            className="crew-detail"
            style={paletteVars(active)}
            aria-labelledby="crew-detail-name"
            initial={reduced ? false : { opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="crew-detail-watermark" aria-hidden="true">
              {active.name}
            </span>

            <div className="crew-detail-top">
              <div className="crew-detail-head">
                <p className="crew-detail-role">
                  <span className="crew-detail-role-dot" aria-hidden="true" />
                  {active.role}
                </p>
                <h3 id="crew-detail-name" className="crew-detail-name">
                  {active.name}
                </h3>
              </div>
              <span className="crew-detail-avatar" aria-hidden="true">
                <CrewFigure member={active} className="crew-detail-figure" />
              </span>
            </div>

            <p className="crew-detail-line">“{active.line}”</p>
            <p className="crew-detail-desc">{active.description}</p>

            <div className="crew-detail-skills">
              <p className="crew-detail-label" id="crew-detail-skills-label">
                Good at
              </p>
              <ul className="crew-detail-tags" aria-labelledby="crew-detail-skills-label">
                {active.skills.map((skill) => (
                  <li key={skill}>{skill}</li>
                ))}
              </ul>
              <div className="crew-detail-rail" aria-hidden="true">
                {CREW.map((member) => (
                  <span
                    key={member.id}
                    className="crew-detail-dot"
                    data-on={member.id === active.id ? 'true' : 'false'}
                    style={{ backgroundColor: member.color }}
                  />
                ))}
                <span className="crew-detail-count">
                  {String(activeIndex + 1).padStart(2, '0')} / {CREW.length}
                </span>
              </div>
            </div>
          </motion.article>
        </div>

        <p className="sr-only" aria-live="polite">
          {`Showing ${active.name}, ${active.role}, friend ${activeIndex + 1} of ${CREW.length}. ${active.line}`}
        </p>
      </div>
    </section>
  );
}
