import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AUTHOR, EMAIL, FAQS } from '../content';
import { useParallax } from '../hooks/useParallax';
import { LinkedText } from './ModelLinks';
import { MinusIcon, PlusIcon } from './Icons';
import { JellyDoodle } from './JellyDoodle';
import { Reveal, RevealGroup, RevealItem, RevealWords } from './Reveal';

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const sectionRef = useRef<HTMLElement>(null);

  // The researcher jelly bobs along with the scroll at its own pace.
  const mascotY = useParallax(sectionRef, { from: 28, to: -22 });

  return (
    <section id="questions" ref={sectionRef} className="faq" aria-labelledby="faq-title">
      <div className="faq-grain" aria-hidden="true" />
      <div className="container faq-grid">
        <div className="faq-aside">
          <Reveal variant="blur" y={14} amount={0.3}>
            <p className="eyebrow eyebrow--dark">
              <span className="eyebrow-dot" aria-hidden="true" />
              Questions
            </p>
          </Reveal>
          <RevealWords
            id="faq-title"
            className="section-title faq-title"
            segments={[{ text: 'Fair questions.' }]}
            amount={0.5}
          />
          <Reveal delay={0.18} y={16} amount={0.3}>
            <p className="faq-lede">Straight answers, no fine print, no “revolutionary AI” talk.</p>
          </Reveal>

          <motion.div
            className="faq-mascot"
            aria-hidden="true"
            style={mascotY ? { y: mascotY } : undefined}
          >
            <span className="faq-hmm">Hmm.</span>
            <JellyDoodle kind="researcher" className="faq-doodle" />
          </motion.div>

          <Reveal className="faq-ask-line" delay={0.24} y={14} amount={0.3}>
            <p className="faq-ask">
              Still wondering something?{' '}
              <a href={`mailto:${EMAIL}?subject=Question%20about%20Jeq`}>Ask {AUTHOR.split(' ')[0]} directly</a>.
            </p>
          </Reveal>
        </div>

        <div className="faq-list-wrap">
          <RevealGroup className="faq-list" delay={0.08} stagger={0.06} amount={0.08}>
            {FAQS.map((item, index) => {
              const open = openIndex === index;
              return (
                <RevealItem
                  key={item.q}
                  className={`faq-item${open ? ' is-open' : ''}`}
                  variant="right"
                >
                  <h3 className="faq-q">
                    <button
                      type="button"
                      id={`faq-btn-${index}`}
                      className="faq-trigger"
                      aria-expanded={open}
                      aria-controls={`faq-panel-${index}`}
                      onClick={() => setOpenIndex(open ? null : index)}
                    >
                      <span className="faq-question">{item.q}</span>
                      <span className="faq-icon" aria-hidden="true">
                        {open ? <MinusIcon size={21} /> : <PlusIcon size={21} />}
                      </span>
                    </button>
                  </h3>
                  <div
                    id={`faq-panel-${index}`}
                    className={`faq-panel${open ? ' is-open' : ''}`}
                    role="region"
                    aria-labelledby={`faq-btn-${index}`}
                    aria-hidden={!open}
                    inert={!open}
                  >
                    <div className="faq-panel-inner">
                      <p>
                        <LinkedText text={item.a} />
                      </p>
                    </div>
                  </div>
                </RevealItem>
              );
            })}
          </RevealGroup>
        </div>
      </div>
    </section>
  );
}
