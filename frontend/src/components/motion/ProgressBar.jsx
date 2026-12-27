/**
 * ProgressBar â€” Animated fill bar
 *
 * Tweens from 0 to `percent` on mount (or whenever percent changes).
 * Commonly used for risk levels, confidence scores, and loading states.
 *
 * Respects prefers-reduced-motion â€” snaps to target width instantly.
 *
 * Props
 * â”€â”€â”€â”€â”€
 * percent     0â€“100, target fill level
 * color       CSS color string or variable (default: var(--wg-accent))
 * height      bar height in px (default 5)
 * radius      border-radius in px (default 4)
 * duration    tween duration in seconds (default 0.8)
 * delay       delay before tween starts in seconds (default 0)
 * label       aria-label (default: `${percent}%`)
 * className   extra classes on the outer track div
 * showLabel   whether to show the percentage text (default false)
 *
 * Usage
 * â”€â”€â”€â”€â”€
 *   <ProgressBar percent={75} color="var(--wg-danger)" />
 *   <ProgressBar percent={confidence * 100} height={8} showLabel />
 */

import { motion, useReducedMotion } from 'motion/react';

export default function ProgressBar({
  percent   = 0,
  color     = 'var(--wg-accent, #c8c8c4)',
  height    = 5,
  radius    = 4,
  duration  = 0.8,
  delay     = 0,
  label,
  className = '',
  showLabel = false,
}) {
  const reduceMotion = useReducedMotion();
  const pct          = Math.max(0, Math.min(100, percent));

  const trackStyle = {
    height,
    borderRadius: radius,
    background: 'var(--wg-well, rgba(255,255,255,.065))',
    overflow: 'hidden',
    position: 'relative',
  };

  const fillStyle = {
    height: '100%',
    borderRadius: radius,
    background: color,
    transformOrigin: 'left center',
  };

  return (
    <div className={`wg-progress${className ? ' ' + className : ''}`}>
      <div
        style={trackStyle}
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? `${Math.round(pct)}%`}
      >
        <motion.div
          style={fillStyle}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: pct / 100 }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { duration, delay, ease: [0.33, 1, 0.68, 1] }
          }
        />
      </div>
      {showLabel && (
        <span
          style={{
            fontSize: '0.68rem',
            color: 'var(--wg-muted, #9a9a94)',
            marginLeft: '0.4rem',
            fontFamily: "'JetBrains Mono', monospace",
          }}
        >
          {Math.round(pct)}%
        </span>
      )}
    </div>
  );
}
