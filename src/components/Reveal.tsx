import { Fragment, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EASE_POP: [number, number, number, number] = [0.34, 1.56, 0.64, 1];

export type RevealVariant = 'up' | 'left' | 'right' | 'pop' | 'blur';

/* --------------------------------------------------------------------------
   Reveal — one block, richer than a plain slide: a little scale, optional
   blur, or a sideways entrance. Every entrance runs once.
   -------------------------------------------------------------------------- */

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  amount?: number;
  variant?: RevealVariant;
  duration?: number;
}

function hiddenFor(variant: RevealVariant, y: number) {
  switch (variant) {
    case 'left':
      return { opacity: 0, x: -(y + 12), scale: 0.985 };
    case 'right':
      return { opacity: 0, x: y + 12, scale: 0.985 };
    case 'pop':
      return { opacity: 0, y: Math.round(y * 0.65), scale: 0.88 };
    case 'blur':
      return { opacity: 0, y: Math.round(y * 0.5), filter: 'blur(7px)' };
    case 'up':
    default:
      return { opacity: 0, y, scale: 0.975 };
  }
}

const SHOWN = {
  up: { opacity: 1, y: 0, scale: 1 },
  left: { opacity: 1, x: 0, scale: 1 },
  right: { opacity: 1, x: 0, scale: 1 },
  pop: { opacity: 1, y: 0, scale: 1 },
  blur: { opacity: 1, y: 0, filter: 'blur(0px)' },
};

export function Reveal({
  children,
  className,
  delay = 0,
  y = 26,
  amount = 0.18,
  variant = 'up',
  duration,
}: RevealProps) {
  const reduced = useReducedMotion();
  const springy = variant === 'pop';
  const seconds = duration ?? (variant === 'blur' ? 0.78 : springy ? 0.62 : 0.72);

  return (
    <motion.div
      className={className}
      initial={reduced ? false : hiddenFor(variant, y)}
      whileInView={reduced ? undefined : SHOWN[variant]}
      viewport={{ once: true, amount }}
      transition={{ duration: seconds, ease: springy ? EASE_POP : EASE_OUT, delay }}
    >
      {children}
    </motion.div>
  );
}

/* --------------------------------------------------------------------------
   RevealGroup + RevealItem — a container that staggers its motion children.
   Works on div / ul / ol (and li items) so existing markup keeps its shape.
   -------------------------------------------------------------------------- */

interface RevealGroupProps {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'ul' | 'ol';
  delay?: number;
  stagger?: number;
  amount?: number;
  role?: string;
  'aria-label'?: string;
}

const GROUP_VARIANTS = {
  hidden: {},
  visible: (custom: { delay: number; stagger: number }) => ({
    transition: { staggerChildren: custom.stagger, delayChildren: custom.delay },
  }),
};

export function RevealGroup({
  children,
  className,
  as = 'div',
  delay = 0,
  stagger = 0.06,
  amount = 0.2,
  ...rest
}: RevealGroupProps) {
  const reduced = useReducedMotion();
  const Comp = (as === 'ul' ? motion.ul : as === 'ol' ? motion.ol : motion.div) as typeof motion.div;

  return (
    <Comp
      className={className}
      initial={reduced ? 'visible' : 'hidden'}
      animate={reduced ? 'visible' : undefined}
      whileInView={reduced ? undefined : 'visible'}
      viewport={{ once: true, amount }}
      variants={GROUP_VARIANTS}
      custom={{ delay, stagger }}
      {...rest}
    >
      {children}
    </Comp>
  );
}

export const ITEM_VARIANTS = {
  up: {
    hidden: { opacity: 0, y: 20, scale: 0.985 },
    visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: EASE_OUT } },
  },
  left: {
    hidden: { opacity: 0, x: -26 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.62, ease: EASE_OUT } },
  },
  right: {
    hidden: { opacity: 0, x: 26 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.62, ease: EASE_OUT } },
  },
  pop: {
    hidden: { opacity: 0, y: 12, scale: 0.8 },
    visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.55, ease: EASE_POP } },
  },
  blur: {
    hidden: { opacity: 0, y: 10, filter: 'blur(6px)' },
    visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.68, ease: EASE_OUT } },
  },
};

interface RevealItemProps {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'li';
  variant?: RevealVariant;
}

export function RevealItem({ children, className, as = 'div', variant = 'up' }: RevealItemProps) {
  const Comp = (as === 'li' ? motion.li : motion.div) as typeof motion.div;
  return (
    <Comp className={className} variants={ITEM_VARIANTS[variant]}>
      {children}
    </Comp>
  );
}

/* --------------------------------------------------------------------------
   RevealWords — headings that rise word by word. Styled segments keep their
   own wrapper (so the Crew highlight stays one continuous marker stroke);
   words rise with opacity + rotate and nothing is clipped.
   -------------------------------------------------------------------------- */

export interface RevealWordSegment {
  text: string;
  /** Applied to a wrapper around every word in this segment. */
  className?: string;
  /** Start this segment on a new line. */
  break?: boolean;
}

interface RevealWordsProps {
  segments: RevealWordSegment[];
  as?: 'h1' | 'h2' | 'h3' | 'p';
  id?: string;
  className?: string;
  delay?: number;
  stagger?: number;
  amount?: number;
  duration?: number;
}

export function RevealWords({
  segments,
  as = 'h2',
  id,
  className,
  delay = 0,
  stagger = 0.055,
  amount = 0.45,
  duration = 0.62,
}: RevealWordsProps) {
  const reduced = useReducedMotion();
  const Comp = (
    as === 'h1' ? motion.h1 : as === 'h3' ? motion.h3 : as === 'p' ? motion.p : motion.h2
  ) as typeof motion.h2;

  let order = 0;

  return (
    <Comp
      id={id}
      className={className}
      initial={reduced ? 'visible' : 'hidden'}
      animate={reduced ? 'visible' : undefined}
      whileInView={reduced ? undefined : 'visible'}
      viewport={{ once: true, amount }}
    >
      {segments.map((segment, segmentIndex) => {
        const words = segment.text.trim().split(/\s+/);
        const inner = words.map((word, wordIndex) => {
          const index = order;
          order += 1;
          const tilt = index % 2 === 0 ? 4.5 : -4.5;
          return (
            <Fragment key={`${segmentIndex}-${wordIndex}`}>
              {wordIndex > 0 ? ' ' : null}
              <motion.span
                className="rv-word"
                variants={{
                  hidden: { opacity: 0, y: '0.42em', rotate: tilt },
                  visible: {
                    opacity: 1,
                    y: '0em',
                    rotate: 0,
                    transition: { duration, ease: EASE_OUT, delay: delay + index * stagger },
                  },
                }}
              >
                {word}
              </motion.span>
            </Fragment>
          );
        });

        return (
          <Fragment key={segmentIndex}>
            {segmentIndex > 0 ? (segment.break ? <br /> : ' ') : null}
            {segment.className ? <span className={segment.className}>{inner}</span> : inner}
          </Fragment>
        );
      })}
    </Comp>
  );
}
