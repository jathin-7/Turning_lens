import React from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Play,
  ZoomIn,
  Users,
  Zap,
  Aperture,
  Film,
  ShieldAlert,
} from 'lucide-react';
import SpatialGlassCard from './SpatialGlassCard';
import { roundsData } from '../data/roundsData';
import soundEngine from '../utils/soundEngine';

const LOBBY_AVATARS = [
  { name: 'Team Alpha', color: '#0EA5E9' },
  { name: 'Cyber Club', color: '#F43F5E' },
  { name: 'Pixel Squad', color: '#A855F7' },
  { name: 'Apex Unit', color: '#10B981' },
];

export default function HeroLandingView({
  onOpenSetup,
  onOpenLeaderboard,
  onOpenAdmin,
  onReplayIntro,
  isMuted,
  onToggleMute,
}) {
  // Live visual sample for the Interactive Mini-Lens Bento tile
  const sampleImageUrl = roundsData[0]?.imageUrl || '/rounds/01.webp';
  const matchRoundCount = Math.min(20, roundsData.length);

  return (
    <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl flex-col justify-between px-4 pt-5 pb-8 sm:px-8 lg:px-10">
      {/* Floating Spatial Glass Top Navbar */}
      <motion.header
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="flex items-center justify-between"
      >
        <div className="vision-pill flex items-center gap-2 rounded-full px-3 py-1.5 sm:gap-2.5 sm:px-4 sm:py-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 via-violet-500 to-rose-500 shadow-[0_0_16px_rgba(14,165,233,0.55)] sm:h-7 sm:w-7">
            <Aperture className="h-3.5 w-3.5 text-white sm:h-4 sm:w-4" />
          </div>
          <span className="font-display text-xs font-bold tracking-wider text-white sm:text-sm">
            TURING LENS
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playSelectBlip();
              onOpenLeaderboard();
            }}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="vision-pill inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-semibold tracking-wide text-white/90 hover:bg-white/[0.12] hover:text-white active:scale-95 transition-all duration-200 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-xs"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-300 sm:h-4 sm:w-4" />
            <span>Leaderboard</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playSelectBlip();
              onOpenAdmin?.();
            }}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="vision-pill flex h-9 w-9 items-center justify-center rounded-full text-white/75 hover:bg-white/[0.12] hover:text-amber-300 active:scale-95 transition-all duration-200 sm:h-10 sm:w-10"
            aria-label="Host Admin Portal"
            title="Host Admin Portal"
          >
            <ShieldAlert className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playSelectBlip(1);
              onReplayIntro?.();
            }}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="vision-pill flex h-9 w-9 items-center justify-center rounded-full text-white/80 hover:bg-white/[0.12] hover:text-cyan-300 active:scale-95 transition-all duration-200 sm:h-10 sm:w-10"
            aria-label="Replay Intro"
            title="Replay Cinema Intro"
          >
            <Film className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="vision-pill flex h-9 w-9 items-center justify-center rounded-full text-white/85 hover:bg-white/[0.12] hover:text-white active:scale-95 transition-all duration-200 sm:h-10 sm:w-10"
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            title={isMuted ? 'Unmute audio' : 'Mute audio'}
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-cyan-300" />
            )}
          </button>
        </div>
      </motion.header>

      {/* Hero Centerpiece */}
      <main className="my-auto flex flex-col items-center py-6 text-center sm:py-8 lg:py-10">
        {/* Luminous Pill Badge */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="vision-pill mb-5 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[10px] font-semibold tracking-[0.12em] text-white/95 shadow-[0_0_32px_rgba(79,29,150,0.45)] sm:mb-6 sm:px-5 sm:py-2 sm:text-xs sm:tracking-[0.18em]"
        >
          <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
          <span>REALITY OR ILLUSION? • {matchRoundCount} ROUNDS</span>
        </motion.div>

        {/* Giant Liquid-Glass Display Title with Deep 3D Shadow Contrast */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="relative flex flex-col items-center"
        >
          {/* Soft dark contrast halo behind typography */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-14 -inset-y-10 -z-10 rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(4, 3, 12, 0.85) 0%, rgba(11, 9, 20, 0.45) 55%, transparent 80%)',
            }}
          />

          <div className="relative inline-block">
            {/* Deep 3D Shadow & Chromatic Rim Layer */}
            <span
              aria-hidden="true"
              className="font-display pointer-events-none absolute inset-0 select-none text-5xl font-bold tracking-tight text-black/85 sm:text-8xl lg:text-[6.5rem] lg:leading-[0.96]"
              style={{
                transform: 'translateY(6px)',
                filter:
                  'blur(4px) drop-shadow(0 18px 36px rgba(0, 0, 0, 0.95))',
              }}
            >
              TURING LENS
            </span>

            {/* Crisp High-Contrast Liquid-Glass Foreground */}
            <h1
              className="font-display relative select-none text-5xl font-bold tracking-tight sm:text-8xl lg:text-[6.5rem] lg:leading-[0.96]"
              style={{
                filter:
                  'drop-shadow(0 4px 12px rgba(0, 0, 0, 0.92)) drop-shadow(0 0 28px rgba(14, 165, 233, 0.55)) drop-shadow(0 0 56px rgba(244, 63, 94, 0.25))',
              }}
            >
              <span className="bg-gradient-to-b from-white via-slate-100 to-cyan-100 bg-clip-text text-transparent">
                TURING{' '}
              </span>
              <span className="bg-gradient-to-r from-cyan-300 via-sky-200 to-rose-300 bg-clip-text text-transparent">
                LENS
              </span>
            </h1>
          </div>

          {/* Vibrant REAL vs. SYNTHETIC Sub-Badge */}
          <div className="vision-pill mt-5 inline-flex items-center gap-3 rounded-full px-6 py-2 shadow-[0_14px_34px_rgba(0,0,0,0.75)]">
            <span className="font-display text-sm font-bold tracking-[0.22em] text-cyan-300 drop-shadow-[0_2px_8px_rgba(14,165,233,0.6)] sm:text-base">
              REAL
            </span>
            <span className="font-display text-xs font-medium italic text-white/75 sm:text-sm">
              vs.
            </span>
            <span className="font-display text-sm font-bold tracking-[0.22em] text-rose-400 drop-shadow-[0_2px_8px_rgba(244,63,94,0.6)] sm:text-base">
              SYNTHETIC
            </span>
          </div>
        </motion.div>

        {/* Punchy Tagline */}
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg"
        >
          Spot the AI impostor before the clock runs out. Gather your squad,
          trust your instincts, and test your eyes.
        </motion.p>

        {/* Massive Glossy Tactile PLAY NOW Pill CTA */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="mt-8"
        >
          <motion.button
            type="button"
            whileHover={{ scale: 1.04, y: -2 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playLockInThud();
              onOpenSetup();
            }}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="liquid-shine-btn relative inline-flex items-center gap-3.5 overflow-hidden rounded-full border-t border-l border-white/60 bg-gradient-to-r from-cyan-400 via-sky-400 to-rose-400 px-11 py-4.5 font-display text-lg font-bold tracking-[0.16em] text-slate-950 shadow-[0_18px_48px_rgba(14,165,233,0.45),0_0_64px_rgba(244,63,94,0.28)]"
          >
            <Play className="h-5 w-5 fill-slate-950" />
            <span>PLAY NOW</span>
          </motion.button>
        </motion.div>
      </main>

      {/* Interactive 3-Card Asymmetric VisionOS Bento Showcase */}
      <motion.section
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        {/* BENTO 1: Interactive Mini-Lens Tile (5 cols) */}
        <div className="lg:col-span-5">
          <SpatialGlassCard
            tiltStrength={7}
            enableFloat
            floatDelay={0}
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playSelectBlip(1);
              onOpenSetup();
            }}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="cursor-pointer p-5"
          >
            <div className="flex h-full flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-display text-base font-bold text-white">
                    Optical Zoom & Edge Lens
                  </div>
                  <p className="text-xs text-white/60">
                    Sweep for glitches, warped lines & hidden clues
                  </p>
                </div>
                <span className="vision-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-semibold text-cyan-300">
                  <ZoomIn className="h-3 w-3" />
                  3.8x
                </span>
              </div>

              {/* Live Sample Plate with Animated Sweeping Glass Magnifier Ring */}
              <div className="relative h-36 w-full overflow-hidden rounded-2xl border border-white/15 bg-black/40">
                <img
                  src={sampleImageUrl}
                  alt="Sample puzzle preview"
                  className="h-full w-full object-cover opacity-90"
                />

                {/* Animated Sweeping Magnifier Ring */}
                <motion.div
                  animate={{
                    x: ['12%', '62%', '34%', '12%'],
                    y: ['14%', '28%', '45%', '14%'],
                  }}
                  transition={{
                    duration: 8.5,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="pointer-events-none absolute top-0 left-0 flex h-20 w-20 items-center justify-center rounded-full border-2 border-cyan-200/90 ring-2 ring-black/60 bg-cyan-400/15 shadow-[0_14px_38px_rgba(0,0,0,0.88),0_0_32px_rgba(14,165,233,0.75),inset_0_0_18px_rgba(255,255,255,0.4)] backdrop-blur-[1px]"
                >
                  <div className="h-px w-full bg-white/40" />
                  <div className="absolute h-full w-px bg-white/40" />
                  <div className="absolute h-3 w-3 rounded-full border border-cyan-300" />
                </motion.div>

                <div className="absolute right-2.5 bottom-2.5 rounded-full bg-black/55 px-2.5 py-0.5 font-mono text-[10px] text-white/80 backdrop-blur-md">
                  LIVE LENS PREVIEW
                </div>
              </div>
            </div>
          </SpatialGlassCard>
        </div>

        {/* BENTO 2: Squad Lobby Tile (1-5 Players) (4 cols) */}
        <div className="lg:col-span-4">
          <SpatialGlassCard
            tiltStrength={8}
            enableFloat
            floatDelay={0.8}
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playSelectBlip(1);
              onOpenSetup();
            }}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="cursor-pointer p-5"
          >
            <div className="flex h-full flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display text-base font-bold text-white">
                    Official Team Login
                  </div>
                  <p className="text-xs text-white/60">
                    Squad Co-Op • Verified Club Teams Only
                  </p>
                </div>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-rose-300">
                  <Users className="h-4 w-4" />
                </div>
              </div>

              {/* Sleek Glowing Player Avatar Pills */}
              <div className="flex flex-wrap items-center gap-2">
                {LOBBY_AVATARS.map((avatar, i) => (
                  <motion.div
                    key={avatar.name}
                    animate={{ y: [0, -3, 0] }}
                    transition={{
                      duration: 3.2,
                      repeat: Infinity,
                      delay: i * 0.28,
                      ease: 'easeInOut',
                    }}
                    className="flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.08] py-1.5 pr-3 pl-1.5 backdrop-blur-xl"
                  >
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-full font-display text-[11px] font-bold text-slate-950"
                      style={{
                        backgroundColor: avatar.color,
                        boxShadow: `0 0 14px ${avatar.color}`,
                      }}
                    >
                      {avatar.name[0]}
                    </span>
                    <span className="text-xs font-medium text-white">
                      {avatar.name}
                    </span>
                  </motion.div>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs">
                <span className="text-white/70">Registered Teams Portal</span>
                <span className="font-semibold text-cyan-300">Team Sign In →</span>
              </div>
            </div>
          </SpatialGlassCard>
        </div>

        {/* BENTO 3: 25-Round Gauntlet & Multiplier Tile (3 cols) */}
        <div className="lg:col-span-3">
          <SpatialGlassCard
            tiltStrength={9}
            enableFloat
            floatDelay={1.6}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="p-5"
          >
            <div className="flex h-full flex-col justify-between gap-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-display text-base font-bold text-white">
                    {matchRoundCount}-Round Challenge
                  </div>
                  <p className="text-xs text-white/60">
                    Clean scoring • Zero negative points
                  </p>
                </div>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-amber-300">
                  <Zap className="h-4 w-4" />
                </div>
              </div>

              {/* Clean Points & Streak Badges */}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2.5 text-center">
                  <div className="font-display text-sm font-bold text-emerald-300">
                    +100 PTS
                  </div>
                  <div className="text-[10px] text-white/65">Per Right Pick</div>
                </div>
                <div className="rounded-2xl border border-amber-300/40 bg-amber-400/15 px-3 py-2.5 text-center">
                  <div className="font-display text-sm font-bold text-amber-300">
                    +25 STREAK
                  </div>
                  <div className="text-[10px] text-white/65">Combo Bonus</div>
                </div>
              </div>

              {/* Escalating Levels Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-medium">
                  <span className="text-white/75">
                    {matchRoundCount} Escalating Levels
                  </span>
                  <span className="font-mono text-emerald-300">
                    0 Penalty
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/15 bg-white/[0.06] p-0.5">
                  <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-cyan-400 via-violet-400 to-rose-400 shadow-[0_0_12px_rgba(14,165,233,0.6)]" />
                </div>
              </div>
            </div>
          </SpatialGlassCard>
        </div>
      </motion.section>
    </div>
  );
}
