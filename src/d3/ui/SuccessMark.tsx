import { motion, useReducedMotion } from 'framer-motion';

/**
 * Success tick: a ring that draws in, a filled disc, then a clean check.
 * Replaces the hand-drawn Lottie, whose tick read as a squiggle.
 */
export function SuccessMark({ size = 120, label }: { size?: number; label: string }) {
  const still = useReducedMotion();
  const ease = [0.16, 1, 0.3, 1] as const;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={label}>
      <motion.circle
        cx="60"
        cy="60"
        r="56"
        fill="none"
        stroke="var(--fj3-primary)"
        strokeWidth="4"
        strokeLinecap="round"
        transform="rotate(-90 60 60)"
        initial={still ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.6, ease }}
      />
      <motion.circle
        cx="60"
        cy="60"
        r="46"
        fill="var(--fj3-accent)"
        initial={still ? false : { scale: 0 }}
        animate={{ scale: 1 }}
        style={{ originX: '60px', originY: '60px' }}
        transition={{ delay: 0.25, type: 'spring', stiffness: 320, damping: 20 }}
      />
      <motion.path
        d="M40 61 L54 75 L81 46"
        fill="none"
        stroke="var(--fj3-on-accent)"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={still ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.5, duration: 0.45, ease }}
      />
    </svg>
  );
}
