import React from 'react';

export default function CircularTimer({ timeLeft, totalTime }) {
  const safeTotal = Math.max(1, totalTime);
  const progress = Math.max(0, Math.min(1, timeLeft / safeTotal));
  const radius = 23;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const isCritical = timeLeft <= 5;
  const isWarning = timeLeft <= 10 && timeLeft > 5;

  const strokeColor = isCritical
    ? '#F43F5E'
    : isWarning
      ? '#F59E0B'
      : '#0EA5E9';

  const glowShadow = isCritical
    ? 'drop-shadow(0 0 12px rgba(244, 63, 94, 0.75))'
    : isWarning
      ? 'drop-shadow(0 0 10px rgba(245, 158, 11, 0.5))'
      : 'drop-shadow(0 0 10px rgba(14, 165, 233, 0.5))';

  return (
    <div
      className={`relative flex items-center justify-center rounded-full transition-transform duration-200 ${
        isCritical ? 'scale-105' : ''
      }`}
      title="Time Remaining"
    >
      <svg
        width="58"
        height="58"
        viewBox="0 0 58 58"
        className="-rotate-90"
        style={{ filter: glowShadow }}
      >
        <circle
          cx="29"
          cy="29"
          r={radius}
          fill="rgba(11, 9, 20, 0.65)"
          stroke="rgba(255, 255, 255, 0.14)"
          strokeWidth="4"
        />
        <circle
          cx="29"
          cy="29"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-[stroke-dashoffset,stroke] duration-300 ease-linear"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`font-display text-base font-bold tabular-nums leading-none ${
            isCritical
              ? 'animate-pulse text-rose-400'
              : isWarning
                ? 'text-amber-300'
                : 'text-white'
          }`}
        >
          {timeLeft}
        </span>
        <span className="mt-0.5 text-[8px] font-semibold uppercase tracking-widest text-white/50">
          SEC
        </span>
      </div>
    </div>
  );
}
