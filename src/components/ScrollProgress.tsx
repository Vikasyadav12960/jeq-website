import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';

/**
 * Slim fixed reading-progress bar pinned to the very top of the viewport.
 * Purely decorative (aria-hidden), pointer-events: none, and driven by
 * MotionValues so scrolling never re-renders React.
 */
export function ScrollProgress() {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 240, damping: 36, restDelta: 0.001 });
  const scaleX = reduced ? scrollYProgress : smooth;

  return <motion.div className="scroll-progress" style={{ scaleX }} aria-hidden="true" />;
}
