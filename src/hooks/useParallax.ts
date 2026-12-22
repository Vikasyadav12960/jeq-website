import type { RefObject } from 'react';
import { useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react';

type ScrollOffset = NonNullable<Parameters<typeof useScroll>[0]>['offset'];

interface ParallaxOptions {
  /** Offset (px) when the target first enters from the bottom. */
  from?: number;
  /** Offset (px) when the target has left through the top. */
  to?: number;
  offset?: ScrollOffset;
}

/**
 * Scroll-linked drift for decorative layers only. Returns a MotionValue that
 * is bound straight to `style={{ y }}` (no React state per frame), or
 * `undefined` when the visitor prefers reduced motion.
 */
export function useParallax(
  target: RefObject<HTMLElement | null>,
  { from = 24, to = -24, offset = ['start end', 'end start'] }: ParallaxOptions = {},
): MotionValue<number> | undefined {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target, offset });
  const y = useTransform(scrollYProgress, [0, 1], [from, to]);
  return reduced ? undefined : y;
}
