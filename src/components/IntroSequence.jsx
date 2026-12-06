import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Aperture, SkipForward, Volume2 } from 'lucide-react';
import soundEngine from '../utils/soundEngine';

const SHUTTER_FLASH_TIMES = [1850, 2180, 2480, 2820, 3160, 3480];

export default function IntroSequence({ autoStart = false, onComplete }) {
  const [stage, setStage] = useState(autoStart ? 'playing' : 'gate');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [shutterFlash, setShutterFlash] = useState(false);

  const completedRef = useRef(false);
  const timersRef = useRef([]);
  const rafRef = useRef(null);

  const markSeen = () => {
    try {
      sessionStorage.setItem('turing_lens_intro_seen', 'true');
    } catch {
      // Ignore sessionStorage restrictions
    }
  };

  const finishIntro = (skipped = false) => {
    if (completedRef.current) return;
    completedRef.current = true;
    markSeen();
    if (skipped) {
      soundEngine.stopDolbyIntroSequence();
    }
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
    onComplete();
  };

  const startPlayback = () => {
    markSeen();
    soundEngine.unlock();
    soundEngine.playDolbyIntroSequence();
    setStage('playing');
  };

  useEffect(() => {
    if (autoStart) {
      startPlayback();
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      timersRef.current.forEach((id) => clearTimeout(id));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (stage !== 'playing') return undefined;

    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      setElapsedMs(elapsed);
      if (elapsed >= 6500) {
        finishIntro(false);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    SHUTTER_FLASH_TIMES.forEach((ms) => {
      const onId = setTimeout(() => setShutterFlash(true), ms);
      const offId = setTimeout(() => setShutterFlash(false), ms + 140);
      timersRef.current.push(onId, offId);
    });

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      timersRef.current.forEach((id) => clearTimeout(id));
      timersRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const t = elapsedMs / 1000;
  const isPhase1 = t < 1.8;
  const isPhase2 = t >= 1.8 && t < 3.8;
  const isPhase3 = t >= 3.8 && t < 5.5;
  const isPhase4 = t >= 5.5;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden select-none transition-colors duration-700 ${
        isPhase4 ? 'bg-[#030408]/0' : 'bg-[#030408]'
      }`}
    >
      {/* INITIAL THEATER GATE */}
      <AnimatePresence>
        {stage === 'gate' && (
          <motion.div
            key="theater-gate"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.06 }}
            transition={{ duration: 0.45 }}
            className="relative flex h-full w-full flex-col items-center justify-center bg-[#030408] px-6 text-center"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-[420px] w-[420px] rounded-full blur-[120px]"
              style={{
                background:
                  'radial-gradient(circle, rgba(14,165,233,0.16) 0%, rgba(79,29,150,0.18) 45%, transparent 75%)',
              }}
            />

            <div className="relative mb-10 flex items-center justify-center">
              <motion.div
                animate={{ scale: [1, 1.18, 1], opacity: [0.35, 0.75, 0.35] }}
                transition={{
                  duration: 3.4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute h-44 w-44 rounded-full border border-cyan-400/35 shadow-[0_0_45px_rgba(14,165,233,0.22)]"
              />
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
                className="flex h-32 w-32 items-center justify-center rounded-full border border-dashed border-white/25 bg-white/[0.02] backdrop-blur-xl"
              >
                <Aperture className="h-11 w-11 text-cyan-300/85 drop-shadow-[0_0_16px_rgba(14,165,233,0.75)]" />
              </motion.div>
            </div>

            <div className="mb-3 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.28em] text-white/50">
              <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
              <span>Spatial Audio Experience</span>
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 400, damping: 24 }}
              onClick={startPlayback}
              className="liquid-shine-btn relative inline-flex items-center gap-2.5 overflow-hidden rounded-full border-t border-l border-white/50 bg-gradient-to-r from-cyan-400/25 via-violet-500/25 to-rose-500/20 px-6 py-3.5 font-display text-xs font-bold tracking-[0.16em] text-white shadow-[0_0_44px_rgba(14,165,233,0.35),inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-2xl sm:gap-3 sm:px-9 sm:py-4 sm:text-base sm:tracking-[0.2em]"
            >
              <Aperture className="h-5 w-5 text-cyan-300" />
              <span>INITIALIZE OPTICAL LENS</span>
            </motion.button>

            <p className="mt-4 font-mono text-[11px] text-white/35">
              Turn up volume for synthesized Dolby Atmos pre-roll
            </p>

            <button
              type="button"
              onClick={() => finishIntro(true)}
              className="absolute right-6 bottom-6 font-mono text-xs tracking-wider text-white/40 hover:text-white/85 transition-colors"
            >
              Skip Intro →
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 6.5-SECOND DOLBY ATMOS / IMAX CHOREOGRAPHY */}
      {stage === 'playing' && (
        <motion.div
          animate={
            isPhase4 ? { opacity: 0, scale: 1.18 } : { opacity: 1, scale: 1 }
          }
          transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
          className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#030408]"
          style={{ perspective: 1200 }}
        >
          <motion.div
            aria-hidden="true"
            animate={{
              opacity: isPhase1 ? 0.45 : isPhase2 ? 0.75 : isPhase3 ? 0.9 : 0,
              scale: isPhase3 ? 1.25 : 1,
            }}
            transition={{ duration: 0.8 }}
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(14,165,233,0.28) 0%, rgba(79,29,150,0.22) 34%, rgba(244,63,94,0.12) 56%, transparent 74%)',
            }}
          />

          {(isPhase2 || isPhase3) && (
            <motion.div
              aria-hidden="true"
              initial={{ rotate: -35, opacity: 0 }}
              animate={{ rotate: 35, opacity: [0, 0.55, 0.25] }}
              transition={{ duration: 2.8, ease: 'easeInOut' }}
              className="pointer-events-none absolute -inset-1/2"
              style={{
                background:
                  'conic-gradient(from 90deg at 50% 50%, transparent 0deg, rgba(14,165,233,0.22) 30deg, transparent 70deg, rgba(244,63,94,0.18) 210deg, transparent 250deg)',
              }}
            />
          )}

          {/* PHASE 1: Horizontal Laser Beam Slice */}
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{
              scaleX: isPhase1 ? [0, 1, 1] : 1,
              opacity: isPhase1 ? [0, 1, 0.35] : 0,
            }}
            transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute h-[2px] w-full bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_28px_rgba(14,165,233,0.95),0_0_60px_rgba(139,92,246,0.8)]"
          />

          {/* PHASE 1 & 4: 3D Concentric Camera Aperture Rings */}
          <motion.div
            initial={{ scale: 0.15, opacity: 0, rotateZ: -90 }}
            animate={
              isPhase4
                ? { scale: 3.1, opacity: 0, rotateZ: 180 }
                : {
                    scale: isPhase1 ? 1 : isPhase2 ? 1.12 : 1.32,
                    opacity: isPhase3 ? 0.28 : 0.9,
                    rotateZ: isPhase1 ? 45 : isPhase2 ? 120 : 165,
                  }
            }
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none relative flex items-center justify-center"
            style={{ transformStyle: 'preserve-3d' }}
          >
            <div className="h-[260px] w-[260px] rounded-full border border-cyan-300/45 shadow-[0_0_65px_rgba(14,165,233,0.35),inset_0_0_45px_rgba(79,29,150,0.45)] sm:h-[460px] sm:w-[460px]" />

            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
              className="absolute h-[195px] w-[195px] rounded-full border-2 border-dashed border-violet-300/50 shadow-[0_0_30px_rgba(168,85,247,0.4)] sm:h-[340px] sm:w-[340px]"
            />

            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
              className="absolute h-[125px] w-[125px] rounded-full border-2 border-t-cyan-300 border-r-white/70 border-b-rose-400 border-l-violet-400 shadow-[0_0_40px_rgba(14,165,233,0.65)] sm:h-[210px] sm:w-[210px]"
            />
          </motion.div>

          {/* PHASE 2: Reality vs. Synthetic Split-Prism */}
          <AnimatePresence>
            {isPhase2 && (
              <motion.div
                key="split-prism"
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.15 }}
                transition={{ duration: 0.35 }}
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <div className="relative grid h-72 w-[90%] max-w-3xl grid-cols-2 overflow-hidden rounded-[36px] border border-white/25 shadow-[0_30px_90px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:h-80">
                  <div
                    className="relative flex flex-col justify-between border-r border-white/25 bg-cyan-500/[0.08] p-4 sm:p-6"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, rgba(14,165,233,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(14,165,233,0.18) 1px, transparent 1px)',
                      backgroundSize: '28px 28px',
                    }}
                  >
                    <span className="font-mono text-[9px] tracking-[0.2em] text-cyan-300 sm:text-[10px] sm:tracking-[0.28em]">
                      OPTICAL // REALITY
                    </span>
                    <span className="font-display text-xl font-bold tracking-widest text-cyan-200 sm:text-3xl">
                      REAL
                    </span>
                  </div>

                  <div
                    className="relative flex flex-col items-end justify-between bg-rose-500/[0.08] p-4 text-right sm:p-6"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, rgba(244,63,94,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,63,94,0.18) 1px, transparent 1px)',
                      backgroundSize: '28px 28px',
                    }}
                  >
                    <span className="font-mono text-[9px] tracking-[0.2em] text-rose-300 sm:text-[10px] sm:tracking-[0.28em]">
                      NEURAL // ILLUSION
                    </span>
                    <span className="font-display text-xl font-bold tracking-widest text-rose-300 sm:text-3xl">
                      SYNTHETIC
                    </span>
                  </div>

                  <motion.div
                    animate={{ rotate: [45, 225] }}
                    transition={{ duration: 2.0, ease: 'easeInOut' }}
                    className="absolute top-1/2 left-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/60 bg-gradient-to-br from-cyan-300/35 via-white/15 to-rose-400/35 shadow-[0_0_50px_rgba(255,255,255,0.45)] backdrop-blur-2xl"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 0.15s High-Contrast Shutter Micro-Flashes */}
          <AnimatePresence>
            {shutterFlash && (
              <motion.div
                key="shutter-flash"
                initial={{ opacity: 0.75 }}
                animate={{ opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="pointer-events-none absolute inset-0 z-30 bg-white mix-blend-overlay"
              />
            )}
          </AnimatePresence>

          {/* PHASE 3 & 4: Anamorphic Lens Flare + 3D "TURING LENS" Reveal */}
          {(isPhase3 || isPhase4) && (
            <div className="pointer-events-none relative z-20 flex flex-col items-center px-4 text-center">
              <motion.div
                initial={{ x: '-110%', opacity: 0 }}
                animate={{ x: '110%', opacity: [0, 1, 0.85, 0] }}
                transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
                className="absolute top-1/2 h-3 w-[120vw] -translate-y-1/2 bg-gradient-to-r from-transparent via-cyan-200 to-transparent blur-[3px] shadow-[0_0_55px_rgba(14,165,233,1),0_0_110px_rgba(255,255,255,0.9)]"
              />

              <motion.div
                initial={{
                  scale: 1.4,
                  opacity: 0,
                  filter: 'blur(26px)',
                  letterSpacing: '0.42em',
                }}
                animate={{
                  scale: isPhase4 ? 1.12 : 1,
                  opacity: isPhase4 ? 0 : 1,
                  filter: 'blur(0px)',
                  letterSpacing: '-0.02em',
                }}
                transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                className="relative"
              >
                <span
                  aria-hidden="true"
                  className="font-display pointer-events-none absolute inset-0 text-4xl font-bold text-black/90 sm:text-8xl lg:text-[7rem]"
                  style={{
                    transform: 'translateY(8px)',
                    filter: 'blur(6px)',
                  }}
                >
                  TURING LENS
                </span>

                <h1
                  className="font-display relative text-4xl font-bold sm:text-8xl lg:text-[7rem]"
                  style={{
                    filter:
                      'drop-shadow(0 6px 18px rgba(0,0,0,0.95)) drop-shadow(0 0 38px rgba(14,165,233,0.75)) drop-shadow(0 0 70px rgba(244,63,94,0.35))',
                  }}
                >
                  <span className="bg-gradient-to-b from-white via-slate-100 to-cyan-100 bg-clip-text text-transparent">
                    TURING{' '}
                  </span>
                  <span className="bg-gradient-to-r from-cyan-300 via-sky-200 to-rose-300 bg-clip-text text-transparent">
                    LENS
                  </span>
                </h1>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: isPhase4 ? 0 : 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.32 }}
                className="mt-4 font-mono text-[10px] font-semibold tracking-[0.2em] text-white/80 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:mt-5 sm:text-sm sm:tracking-[0.34em]"
              >
                REALITY • ILLUSION • SPATIAL PERCEPTION
              </motion.div>
            </div>
          )}

          {/* Persistent Translucent SKIP INTRO Button */}
          <button
            type="button"
            onClick={() => finishIntro(true)}
            className="vision-pill fixed right-6 bottom-6 z-50 inline-flex items-center gap-2 rounded-full px-4 py-2 font-mono text-xs font-semibold tracking-wider text-white/80 hover:bg-white/[0.15] hover:text-white active:scale-95 transition-all duration-200"
          >
            <span>SKIP INTRO</span>
            <SkipForward className="h-3.5 w-3.5 text-cyan-300" />
          </button>
        </motion.div>
      )}
    </motion.div>
  );
}
