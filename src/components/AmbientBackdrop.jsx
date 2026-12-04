import React from 'react';

export default function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[#0B0914]"
    >
      {/* Electric Violet Core Aurora */}
      <div
        className="animate-aurora-a absolute -top-[28%] -left-[18%] h-[88vh] w-[88vw] rounded-full blur-[130px]"
        style={{
          background:
            'radial-gradient(circle, rgba(79, 29, 150, 0.68) 0%, rgba(79, 29, 150, 0.22) 45%, transparent 74%)',
        }}
      />

      {/* Vibrant Cyan Upper-Right Glow */}
      <div
        className="animate-aurora-b absolute -top-[18%] -right-[16%] h-[74vh] w-[74vw] rounded-full blur-[130px]"
        style={{
          background:
            'radial-gradient(circle, rgba(14, 165, 233, 0.38) 0%, rgba(14, 165, 233, 0.12) 48%, transparent 74%)',
        }}
      />

      {/* Warm Coral Lower-Right Pulse */}
      <div
        className="animate-aurora-c absolute -bottom-[26%] right-[5%] h-[78vh] w-[78vw] rounded-full blur-[140px]"
        style={{
          background:
            'radial-gradient(circle, rgba(244, 63, 94, 0.34) 0%, rgba(244, 63, 94, 0.10) 48%, transparent 75%)',
        }}
      />

      {/* Subtle Floating 3D Spatial Glass Orbs with Depth-of-Field Blur */}
      <div
        className="animate-orb-float absolute top-[14%] left-[8%] h-44 w-44 rounded-full border-t border-l border-white/25 bg-gradient-to-br from-cyan-400/20 via-white/5 to-transparent blur-[2px]"
        style={{
          boxShadow:
            'inset 0 10px 30px rgba(255,255,255,0.22), 0 24px 60px rgba(14,165,233,0.2)',
        }}
      />

      <div
        className="animate-orb-float absolute top-[24%] right-[9%] h-56 w-56 rounded-full border-t border-l border-white/20 bg-gradient-to-br from-rose-500/20 via-violet-500/10 to-transparent blur-[6px]"
        style={{
          animationDelay: '-3.5s',
          boxShadow:
            'inset 0 12px 32px rgba(255,255,255,0.18), 0 30px 70px rgba(244,63,94,0.18)',
        }}
      />

      <div
        className="animate-orb-float absolute bottom-[12%] left-[18%] h-32 w-32 rounded-full border-t border-l border-white/25 bg-gradient-to-br from-violet-400/25 via-white/5 to-transparent blur-[3px]"
        style={{
          animationDelay: '-6s',
          boxShadow:
            'inset 0 8px 20px rgba(255,255,255,0.2), 0 20px 50px rgba(79,29,150,0.28)',
        }}
      />

      {/* Ultra-soft spatial horizon vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, transparent 32%, rgba(7, 5, 14, 0.58) 100%)',
        }}
      />
    </div>
  );
}
