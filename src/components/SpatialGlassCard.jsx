import React, { useRef } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';

/**
 * VisionOS Physical Glass Container with mouse-tracked 3D perspective tilt
 * and dynamic specular sheen sweep.
 */
export default function SpatialGlassCard({
  children,
  className = '',
  tiltStrength = 8,
  floatDelay = 0,
  enableFloat = false,
  onClick,
  onMouseEnter,
}) {
  const cardRef = useRef(null);
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const smoothX = useSpring(mouseX, { stiffness: 220, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 220, damping: 24 });

  const rotateY = useTransform(
    smoothX,
    [0, 1],
    [-tiltStrength, tiltStrength]
  );
  const rotateX = useTransform(
    smoothY,
    [0, 1],
    [tiltStrength, -tiltStrength]
  );

  const sheenX = useTransform(smoothX, [0, 1], ['-35%', '115%']);
  const sheenY = useTransform(smoothY, [0, 1], ['-35%', '115%']);

  const handlePointerMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    mouseX.set(Math.max(0, Math.min(1, x)));
    mouseY.set(Math.max(0, Math.min(1, y)));
  };

  const handlePointerLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  return (
    <div style={{ perspective: 1100 }} className="h-full">
      <motion.div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={onClick}
        onMouseEnter={onMouseEnter}
        animate={
          enableFloat
            ? {
                y: [0, -6, 0],
              }
            : undefined
        }
        transition={
          enableFloat
            ? {
                duration: 5.5,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: floatDelay,
              }
            : undefined
        }
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        whileHover={{ scale: 1.015 }}
        whileTap={onClick ? { scale: 0.985 } : undefined}
        className={`vision-glass group relative h-full overflow-hidden rounded-[28px] transition-shadow duration-300 ${className}`}
      >
        {/* Dynamic glossy cursor sheen */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1/2 z-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            left: sheenX,
            top: sheenY,
            background:
              'radial-gradient(circle at center, rgba(255,255,255,0.18) 0%, rgba(14,165,233,0.06) 35%, transparent 65%)',
          }}
        />

        {/* Ambient glossy top rim shimmer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-70"
        />

        <div className="relative z-10 h-full">{children}</div>
      </motion.div>
    </div>
  );
}
