/**
 * Reveal — Scroll-triggered entrance animation
 *
 * Animates its children into view the first time the element enters
 * the viewport. Uses motion/react's `useInView` hook.
 *
 * Unlike Land (which fires on mount), Reveal fires when the element
 * is scrolled into view — useful for sections below the fold.
 *
 * Respects prefers-reduced-motion.
 *
 * Props
 * ─────
 * as          wrapper tag (default 'div')
 * direction   entrance direction: 'up' | 'down' | 'left' | 'right' (default 'up')
 * distance    travel distance in px (default 20)
 * duration    animation duration in seconds (default 0.6)
 * delay       additional delay in seconds (default 0)
 * threshold   fraction of element visible before triggering (default 0.15)
 * once        only animate the first time (default true)
 * className
 * children
 *
 * Usage
 * ─────
 *   <Reveal direction="up">
 *     <SomeExpensiveSection />
 *   </Reveal>
 */

import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

const EASE_EXPO = [0.16, 1, 0.3, 1];

const getInitial = (direction, distance, reduceMotion) => {
  if (reduceMotion) return { opacity: 0 };
  const map = {
    up:    { opacity: 0, y:  distance },
    down:  { opacity: 0, y: -distance },
    left:  { opacity: 0, x:  distance },
    right: { opacity: 0, x: -distance },
  };
  return map[direction] ?? map.up;
};

const getAnimate = (direction) => {
  const base = { opacity: 1, y: 0, x: 0, scale: 1 };
  return base;
};

export default function Reveal({
  as         = 'div',
  direction  = 'up',
  distance   = 20,
  duration   = 0.6,
  delay      = 0,
  threshold  = 0.15,
  once       = true,
  className  = '',
  children,
  ...props
}) {
  const ref          = useRef(null);
  const reduceMotion = useReducedMotion();
  const isInView     = useInView(ref, { amount: threshold, once });
  const Component    = motion[as] ?? motion.div;

  return (
    <Component
      ref={ref}
      className={className}
      initial={getInitial(direction, distance, reduceMotion)}
      animate={isInView ? getAnimate(direction) : undefined}
      transition={
        reduceMotion
          ? { duration: 0.15 }
          : { duration, delay, ease: EASE_EXPO }
      }
      {...props}
    >
      {children}
    </Component>
  );
}
