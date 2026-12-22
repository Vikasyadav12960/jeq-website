import { useRef } from 'react';
import { motion, useInView } from 'motion/react';
import { DAY_BLOCKS, type DayBlock } from '../content';
import { useParallax } from '../hooks/useParallax';
import { JellyDoodle } from './JellyDoodle';
import { Reveal, RevealWords } from './Reveal';

function DayArticle({ block, position }: { block: DayBlock; position: number }) {
  const headingId = `day-${block.id}-title`;
  const ref = useRef<HTMLElement>(null);
  // Once per block: the article flips data-inview and CSS runs the entrance.
  const inView = useInView(ref, { once: true, amount: 0.2 });
  // Scroll-linked drift on the soft glow behind the clock — decoration only.
  const blobY = useParallax(ref, { from: -22, to: 22 });

  return (
    <article
      ref={ref}
      className={`day-block day-block--${block.id}${block.visual === 'right' ? ' day-block--flip' : ''}`}
      data-inview={inView ? 'true' : 'false'}
      aria-labelledby={headingId}
    >
      <div className="container day-grid">
        <div className="day-visual">
          <div className="day-time-wrap">
            <span className="day-time" aria-hidden="true">
              {block.time}
            </span>
            <motion.span className="day-blob-accent" aria-hidden="true" style={blobY ? { y: blobY } : undefined} />
            <JellyDoodle
              kind={block.kind}
              className="day-doodle"
              label={`Jeq as a ${block.kind}, a glossy jelly character with googly eyes`}
            />
          </div>
        </div>

        <div className="day-copy">
          <p className="day-say">
            <span className="day-say-label">
              <span className="day-step" aria-hidden="true">
                0{position + 1}
              </span>
              {block.time} · You say
            </span>
            <span className="day-bubble">{block.user}</span>
          </p>
          <h3 id={headingId} className="day-title">
            {block.title}
          </h3>
          <p className="day-body">{block.body}</p>
          <p className="day-get">
            <span>You get</span>
            {block.get}
          </p>
        </div>
      </div>
    </article>
  );
}

export function DaySection() {
  return (
    <section id="day" className="day" aria-labelledby="day-title">
      <div className="day-intro">
        <div className="container day-intro-grid">
          <div>
            <Reveal variant="blur" y={14} amount={0.4}>
              <p className="eyebrow eyebrow--dark">
                <span className="eyebrow-dot" aria-hidden="true" />
                What he does
              </p>
            </Reveal>
            <RevealWords
              id="day-title"
              className="section-title"
              segments={[{ text: 'He changes with your day.' }]}
              amount={0.5}
            />
          </div>
          <Reveal className="day-intro-copy" delay={0.22} y={22} amount={0.4}>
            <p>
              Imagine a small bakery, two ovens and one very full Tuesday. Jeq does not need a new app
              for every problem — he changes hats.
            </p>
            <p className="day-intro-tag">
              <span className="tuesday-pin" aria-hidden="true" />
              One Tuesday · four hats · zero new tabs
            </p>
          </Reveal>
        </div>
      </div>

      {DAY_BLOCKS.map((block, index) => (
        <DayArticle key={block.id} block={block} position={index} />
      ))}
    </section>
  );
}
