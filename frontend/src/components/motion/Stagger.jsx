/**
 * Stagger — Coordinated list entrance animation container
 *
 * Wraps a list of items so they stagger into view one after another.
 * Uses motion/react's `stagger` utility for orchestrated timing.
 *
 * The container itself uses `variants` with `staggerChildren` so every
 * direct child that is a motion element receives the staggered delay
 * automatically — no per-item `index` prop needed.
 *
 * Respects prefers-reduced-motion — all items appear instantly.
 *
 * Props
 * ─────
 * children          the items to stagger (should be motion elements or
 *                   wrapped in <StaggerItem>)
 * staggerDelay      seconds between each child's entrance (default 0.07)
 * initialDelay      seconds before the first child animates (default 0.05)
 * as                wrapper tag (default 'div')
 * className         forwarded to the wrapper
 *
 * Usage
 * ─────
 *   <Stagger>
 *     {items.map(item => (
 *       <StaggerItem key={item.id}>…</StaggerItem>
 *     ))}
 *   </Stagger>
 */

import { motion, useReducedMotion } from 'motion/react';

/** Container variants — orchestrates staggerChildren */
const makeContainerVariants = (staggerDelay, initialDelay, reduceMotion) => ({
  hidden: {},
  show: {
    transition: reduceMotion
      ? { duration: 0 }
      : {
          staggerChildren: staggerDelay,
          delayChildren:   initialDelay,
        },
  },
});

/** Child variants — each item slides up and fades in */
const ITEM_VARIANTS = {
  hidden: { opacity: 0, y: 14, scale: 0.98 },
  show:   {
    opacity: 1,
    y:       0,
    scale:   1,
    transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] },
  },
};

const ITEM_VARIANTS_REDUCED = {
  hidden: { opacity: 1, y: 0, scale: 1 },
  show:   { opacity: 1, y: 0, scale: 1 },
};

export default function Stagger({
  children,
  staggerDelay = 0.07,
  initialDelay = 0.05,
  as           = 'div',
  className    = '',
  ...props
}) {
  const reduceMotion = useReducedMotion();
  const Component    = motion[as] ?? motion.div;

  return (
    <Component
      className={className}
      variants={makeContainerVariants(staggerDelay, initialDelay, reduceMotion)}
      initial="hidden"
      animate="show"
      {...props}
    >
      {children}
    </Component>
  );
}

/**
 * StaggerItem — Individual item inside a <Stagger> container.
 * Automatically picks up stagger timing from the parent container.
 *
 * Props
 * ─────
 * as          wrapper tag (default 'div')
 * className   forwarded to the element
 * children
 */
export function StaggerItem({
  as        = 'div',
  className = '',
  children,
  ...props
}) {
  const reduceMotion = useReducedMotion();
  const Component    = motion[as] ?? motion.div;

  return (
    <Component
      className={className}
      variants={reduceMotion ? ITEM_VARIANTS_REDUCED : ITEM_VARIANTS}
      {...props}
    >
      {children}
    </Component>
  );
}
