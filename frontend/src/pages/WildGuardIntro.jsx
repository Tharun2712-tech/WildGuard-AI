/**
 * WildGuard AI — Signature intro animation
 *
 * "WILDGUARD AI" drawn letter-by-letter like a hand signature:
 *   • Black background
 *   • White stroke, thin (strokeWidth 2–3)
 *   • Each letter's SVG path is revealed via stroke-dashoffset animation
 *   • Total duration ~4.5 s, then fades out and navigates to /monitoring
 *
 * Font style: Maldivine-inspired — tall, flowing cursive strokes.
 * All paths are hand-crafted SVG cursive strokes for the letters.
 */

import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

/* ─── SVG letter paths ──────────────────────────────────────────────
   ViewBox: 0 0 900 160
   Each entry = { d: pathData, length: approximatePathLength }
   Letters are connected cursive — each ends where the next begins.
   ──────────────────────────────────────────────────────────────── */
const LETTERS = [
  /* W */
  {
    d: 'M 30 30 C 32 50 34 90 38 110 C 42 90 46 55 50 40 C 54 55 58 90 62 110 C 66 90 68 50 70 30',
    len: 240,
  },
  /* I */
  {
    d: 'M 85 30 C 85 55 85 85 85 110',
    len: 80,
  },
  /* L */
  {
    d: 'M 100 30 C 100 60 100 85 100 110 C 108 110 118 110 128 112',
    len: 110,
  },
  /* D */
  {
    d: 'M 143 30 L 143 110 C 165 110 182 95 182 70 C 182 45 165 30 143 30',
    len: 180,
  },
  /* G */
  {
    d: 'M 218 50 C 210 35 195 28 183 38 C 170 50 170 90 183 103 C 196 115 215 108 220 95 C 222 88 221 78 221 70 L 205 70',
    len: 200,
  },
  /* U */
  {
    d: 'M 232 30 C 232 70 232 90 235 100 C 240 115 258 115 263 100 C 266 90 266 70 266 30',
    len: 160,
  },
  /* A */
  {
    d: 'M 278 110 C 285 85 294 55 302 30 C 310 55 319 85 326 110 M 283 78 L 321 78',
    len: 200,
  },
  /* R */
  {
    d: 'M 338 110 L 338 30 C 358 30 368 38 368 55 C 368 70 358 78 338 78 C 348 78 355 85 368 110',
    len: 185,
  },
  /* D */
  {
    d: 'M 383 30 L 383 110 C 405 110 422 95 422 70 C 422 45 405 30 383 30',
    len: 180,
  },

  /* — space then A I — */

  /* A */
  {
    d: 'M 455 110 C 462 85 471 55 479 30 C 487 55 496 85 503 110 M 460 78 L 498 78',
    len: 200,
  },
  /* I  (last letter — long trailing flourish) */
  {
    d: 'M 518 30 C 518 55 518 85 518 110 C 522 118 532 122 542 118',
    len: 110,
  },
];

/* total "animation budget" in ms */
const TOTAL_DRAW_MS  = 3800;
const HOLD_MS        = 500;
const FADE_MS        = 400;

/* per-letter draw time proportional to path length */
const totalLen = LETTERS.reduce((s, l) => s + l.len, 0);

function buildTimings() {
  let cursor = 0;
  return LETTERS.map((lt) => {
    const duration = (lt.len / totalLen) * TOTAL_DRAW_MS;
    const start    = cursor;
    cursor += duration;
    return { start, duration };
  });
}
const TIMINGS = buildTimings();

export default function WildGuardIntro() {
  const navigate  = useNavigate();
  const startRef  = useRef(null);
  const rafRef    = useRef(null);
  const [progresses, setProgresses] = useState(LETTERS.map(() => 0));
  const [fadeOut,    setFadeOut]    = useState(false);

  useEffect(() => {
    /* Phase 9 accessibility: skip the draw animation entirely when the
       user prefers reduced motion — render the finished signature and
       navigate after a short, static hold. Flow and route unchanged. */
    const reduceMotion =
      typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      setProgresses(LETTERS.map(() => 1));
      const holdTimer = setTimeout(() => {
        setFadeOut(true);
        setTimeout(() => navigate('/monitoring', { replace: true }), FADE_MS);
      }, 600);
      return () => clearTimeout(holdTimer);
    }

    startRef.current = performance.now();

    function tick(now) {
      const elapsed = now - startRef.current;
      setProgresses(LETTERS.map((lt, i) => {
        const { start, duration } = TIMINGS[i];
        if (elapsed < start)            return 0;
        if (elapsed > start + duration) return 1;
        return (elapsed - start) / duration;
      }));

      if (elapsed < TOTAL_DRAW_MS) {
        rafRef.current = requestAnimationFrame(tick);
      }
    }

    rafRef.current = requestAnimationFrame(tick);

    /* after drawing + hold → fade → navigate */
    const holdTimer = setTimeout(() => {
      setFadeOut(true);
      setTimeout(() => navigate('/monitoring', { replace: true }), FADE_MS);
    }, TOTAL_DRAW_MS + HOLD_MS);

    return () => {
      cancelAnimationFrame(rafRef.current);
      clearTimeout(holdTimer);
    };
  }, [navigate]);

  /* easing: ease-in-out cubic */
  function ease(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  return (
    <div
      style={{
        position:        'fixed',
        inset:           0,
        background:      '#000',
        display:         'flex',
        alignItems:      'center',
        justifyContent:  'center',
        zIndex:          9999,
        opacity:         fadeOut ? 0 : 1,
        transition:      `opacity ${FADE_MS}ms ease`,
      }}
    >
      <svg
        viewBox="0 0 580 160"
        style={{ width: 'min(90vw, 640px)', overflow: 'visible' }}
        fill="none"
      >
        {/* subtle glow filter */}
        <defs>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {LETTERS.map((lt, i) => {
          const p       = ease(progresses[i]);
          const visible = p > 0;
          const dash    = lt.len;
          const offset  = dash * (1 - p);

          return (
            <path
              key={i}
              d={lt.d}
              stroke="white"
              strokeWidth={visible ? 2.6 : 0}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={dash}
              strokeDashoffset={offset}
              filter="url(#glow)"
              style={{ transition: 'none' }}
            />
          );
        })}
      </svg>
    </div>
  );
}
