/**
 * Count — Animated numerical counter
 *
 * Tweens a number from `from` to `value` using a smooth ease curve.
 * Applies a custom `format` function on every frame so locale strings,
 * decimals, units, and prefixes all work without extra wrappers.
 *
 * Respects prefers-reduced-motion — snaps to `value` immediately.
 *
 * Props
 * ─────
 * value       target number (animates toward this)
 * from        starting number (default 0)
 * format      (n: number) => string — formatter applied every frame
 * duration    animation duration in seconds (default 1.2)
 * delay       delay before animation starts in seconds (default 0)
 * className   forwarded to the <span>
 * aria-label  overrides the accessible label (defaults to format(value))
 *
 * Usage
 * ─────
 *   <Count value={1234} format={n => Math.round(n).toLocaleString()} />
 *   <Count value={98.6} format={n => n.toFixed(1) + '°'} duration={0.8} />
 */

import { useEffect } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';

/** Cubic ease-out — smooth deceleration into the final number */
const EASE_OUT = [0.33, 1, 0.68, 1];

export default function Count({
  value                = 0,
  from                 = 0,
  format               = (n) => Math.round(n).toLocaleString('en-US'),
  duration             = 1.2,
  delay                = 0,
  className            = '',
  'aria-label': ariaLabel,
}) {
  const reduceMotion = useReducedMotion();
  const motionValue  = useMotionValue(reduceMotion ? value : from);
  const text         = useTransform(motionValue, (n) => format(n));

  useEffect(() => {
    if (reduceMotion) {
      motionValue.set(value);
      return undefined;
    }

    const controls = animate(motionValue, value, {
      duration,
      delay,
      ease: EASE_OUT,
    });

    return () => controls.stop();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration, delay, reduceMotion]);

  return (
    <motion.span
      className={className}
      aria-label={ariaLabel ?? format(value)}
    >
      {text}
    </motion.span>
  );
}
