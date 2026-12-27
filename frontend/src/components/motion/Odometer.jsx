/**
 * Odometer — Slot-machine digit roller
 *
 * Each digit slides vertically through a 0–9 strip to its target value,
 * giving a satisfying mechanical counter effect.
 * Non-digit characters (commas, dots, spaces, units) render as plain text.
 *
 * Respects prefers-reduced-motion — digits snap to target instantly.
 *
 * Props
 * ─────
 * value       number to display
 * format      (n: number) => string — applied before splitting into digits
 * duration    per-digit scroll duration in seconds (default 0.8)
 * className   extra class names on the wrapper span
 *
 * CSS dependencies
 * ────────────────
 * Requires .wg-odometer, .wg-odometer__digit, .wg-odometer__strip,
 * .wg-odometer__number  — defined in motion.css.
 *
 * Usage
 * ─────
 *   <Odometer value={4321} />
 *   <Odometer value={score} format={n => n.toFixed(0)} duration={0.6} />
 */

import { motion, useReducedMotion } from 'motion/react';

/** Expo ease out */
const EXPO = [0.16, 1, 0.3, 1];

/** All ten digit characters in order — the strip scrolled behind the window */
const DIGITS = '0123456789'.split('');

export default function Odometer({
  value     = 0,
  format    = (n) => Math.round(n).toLocaleString('en-US'),
  duration  = 0.8,
  className = '',
}) {
  const reduceMotion = useReducedMotion();
  const formatted    = format(value);

  return (
    <span
      className={`wg-odometer${className ? ' ' + className : ''}`}
      role="text"
      aria-label={formatted}
    >
      {[...formatted].map((char, idx) => {
        const isDigit = /\d/.test(char);
        const digit   = Number(char);

        if (!isDigit) {
          return (
            <span key={`sep-${idx}`} className="wg-odometer__sep" aria-hidden="true">
              {char}
            </span>
          );
        }

        return (
          <span
            key={`d-${formatted.length - idx}-${idx}`}
            className="wg-odometer__digit"
            aria-hidden="true"
          >
            <motion.span
              className="wg-odometer__strip"
              initial={false}
              animate={{ y: `${-(digit * (1 / 10)) * 100}%` }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration, ease: EXPO }
              }
            >
              {DIGITS.map((d) => (
                <span key={d} className="wg-odometer__number">
                  {d}
                </span>
              ))}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}
