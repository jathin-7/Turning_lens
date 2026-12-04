import React from 'react';
import { motion } from 'framer-motion';

/**
 * Animated SVG Green Tick (Correct) or Red Cross (Wrong) glyph.
 */
export default function ResultGlyph({ isCorrect, size = 'sm' }) {
  const isLarge = size === 'lg';
  const dim = isLarge ? 'h-16 w-16' : 'h-8 w-8';
  const strokeWidth = isLarge ? 3.2 : 3.6;

  if (isCorrect) {
    return (
      <motion.div
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: [0.4, 1.18, 1], opacity: 1 }}
        transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
        className={`relative flex shrink-0 items-center justify-center rounded-full border border-emerald-400/80 bg-emerald-500/20 text-emerald-400 shadow-[0_0_24px_rgba(34,197,94,0.5)] ${dim}`}
      >
        <motion.span
          initial={{ scale: 0.85, opacity: 0.85 }}
          animate={{ scale: 1.75, opacity: 0 }}
          transition={{ duration: 0.85, ease: 'easeOut' }}
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-400"
        />
        <svg
          viewBox="0 0 32 32"
          fill="none"
          className={isLarge ? 'h-9 w-9' : 'h-4.5 w-4.5'}
        >
          <motion.path
            d="M7.5 16.5L13.5 22.5L24.5 10"
            stroke="#22C55E"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.38, delay: 0.08, ease: 'easeOut' }}
          />
        </svg>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{
        scale: [0.5, 1.12, 1],
        opacity: 1,
        x: [0, -7, 7, -5, 5, -2, 2, 0],
      }}
      transition={{ duration: 0.52, ease: 'easeOut' }}
      className={`relative flex shrink-0 items-center justify-center rounded-full border border-red-400/80 bg-red-500/20 text-red-400 shadow-[0_0_24px_rgba(239,68,68,0.5)] ${dim}`}
    >
      <motion.span
        initial={{ scale: 0.85, opacity: 0.85 }}
        animate={{ scale: 1.75, opacity: 0 }}
        transition={{ duration: 0.85, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-0 rounded-full border-2 border-red-400"
      />
      <svg
        viewBox="0 0 32 32"
        fill="none"
        className={isLarge ? 'h-9 w-9' : 'h-4.5 w-4.5'}
      >
        <motion.path
          d="M9.5 9.5L22.5 22.5"
          stroke="#EF4444"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.22, delay: 0.06, ease: 'easeOut' }}
        />
        <motion.path
          d="M22.5 9.5L9.5 22.5"
          stroke="#EF4444"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.22, delay: 0.18, ease: 'easeOut' }}
        />
      </svg>
    </motion.div>
  );
}
