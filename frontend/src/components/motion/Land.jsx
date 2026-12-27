/**
 * Land — Entrance animation primitive
 *
 * Fades + slides a section or card into view when mounted.
 * Supports staggered sequences via the `index` prop.
 * Respects prefers-reduced-motion via motion/react useReducedMotion.
 *
 * Props
 * ─────
 * as          any HTML tag or 'div' (default) — rendered via motion[as]
 * index       stagger position (0-based); each step adds `stagger` seconds of delay
 * delay       base delay in seconds before the first item
 * stagger     per-item delay step in seconds (default 0.07)
 * duration    animation duration in seconds (default 0.6)
 * distance    vertical travel distance in px (default 16)
 * once        if true, only animates on first mount (default true)
 * className   forwarded to the wrapper element
 * label       aria-label on the wrapper
 * children
 */

import { motion, useReducedMotion } from 'motion/react';

/** Expo ease out — snappy deceleration that feels native */
const EASE_EXPO = [0.16, 1, 0.3, 1];

export default function Land({
  as         = 'div',
  index      = 0,
  delay      = 0.04,
  stagger    = 0.07,
  duration   = 0.6,
  distance   = 16,
  once       = true,
  className  = '',
  children,
  label,
  ...props
}) {
  const reduceMotion = useReducedMotion();

  // motion[as] falls back to motion.div for unrecognised tag strings
  const Component = motion[as] ?? motion.div;

  const computedDelay = delay + index * stagger;

  return (
    <Component
      aria-label={label}
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: distance, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : {
              duration,
              delay: computedDelay,
              ease: EASE_EXPO,
            }
      }
      {...props}
    >
      {children}
    </Component>
  );
}
