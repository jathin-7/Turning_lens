import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Shield,
  Play,
  Sparkles,
  Layers,
  Users,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { roundsData } from '../data/roundsData';
import soundEngine from '../utils/soundEngine';

export default function SetupModal({
  isOpen,
  onClose,
  onLaunch,
  maxRounds = roundsData.length,
  globalEnded = false,
}) {
  const [teamName, setTeamName] = useState('');
  const [teamError, setTeamError] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setTeamError(false);
    }
  }, [isOpen]);

  const handleStart = (e) => {
    e.preventDefault();
    if (globalEnded) {
      soundEngine.playTimerPulse(true);
      return;
    }

    const trimmed = teamName.trim();
    if (!trimmed) {
      soundEngine.playTimerPulse(true);
      setTeamError(true);
      setShakeKey((k) => k + 1);
      return;
    }

    soundEngine.playLockInThud();
    onLaunch({
      mode: 'coop',
      totalRounds: maxRounds,
      players: [
        {
          id: `team-${Date.now()}`,
          name: trimmed,
          color: '#0EA5E9',
          score: 0,
          streak: 0,
          correctCount: 0,
          totalAnswered: 0,
        },
      ],
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              soundEngine.playSelectBlip(-1);
              onClose();
            }}
            className="absolute inset-0 bg-black/65 backdrop-blur-md"
          />

          <motion.form
            onSubmit={handleStart}
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="vision-glass-modal relative z-10 flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-[26px] sm:rounded-[32px]"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-white/10 px-4 py-4 sm:px-6 sm:py-5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>AI Club Game Lobby</span>
                </div>
                <h2 className="font-display mt-1 text-2xl font-bold text-white">
                  Register Your Team
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSelectBlip(-1);
                  onClose();
                }}
                onMouseEnter={() => soundEngine.playHoverTick()}
                className="vision-pill rounded-full p-2.5 text-white/75 hover:text-white active:scale-95 transition-all duration-200"
                aria-label="Close setup modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:space-y-6 sm:px-6 sm:py-5">
              {globalEnded && (
                <div className="flex items-center gap-3 rounded-2xl border border-rose-400/60 bg-rose-500/15 px-4 py-3 text-xs text-rose-200">
                  <Lock className="h-4 w-4 shrink-0 text-rose-300" />
                  <span>
                    The host has ended the current round for everyone. Please
                    wait for the host to start a new event.
                  </span>
                </div>
              )}

              {/* Active Mode Banner (Squad Co-Op • Fixed 20 Rounds) */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-widest text-white/60">
                  Match Format
                </label>
                <div className="mt-2.5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-400/65 bg-rose-500/15 p-3.5 shadow-[0_0_28px_rgba(244,63,94,0.2)] sm:flex-row sm:gap-3.5 sm:p-4">
                  <div className="flex items-start gap-3.5">
                    <div className="rounded-2xl bg-rose-500/25 p-2.5 text-rose-300">
                      <Shield className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-display font-bold text-white">
                        Squad Co-Op (Club Mode)
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-white/70">
                        Every team plays all {maxRounds} rounds in a unique
                        shuffled image order.
                      </p>
                    </div>
                  </div>

                  <span className="vision-pill inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-bold text-cyan-200">
                    <Layers className="h-3 w-3 text-cyan-300" />
                    {maxRounds} ROUNDS
                  </span>
                </div>
              </div>

              {/* Compulsory Team Name Field */}
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="club-team-name"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-white/75"
                  >
                    <Users className="h-3.5 w-3.5 text-cyan-300" />
                    <span>Team Name</span>
                    <span className="text-rose-400" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-rose-300/85">
                    Required
                  </span>
                </div>

                <motion.div
                  key={shakeKey}
                  animate={
                    teamError ? { x: [0, -8, 8, -6, 6, -3, 3, 0] } : undefined
                  }
                  transition={{ duration: 0.4 }}
                  className="mt-2.5"
                >
                  <input
                    id="club-team-name"
                    type="text"
                    maxLength={32}
                    autoFocus
                    disabled={globalEnded}
                    value={teamName}
                    onChange={(e) => {
                      setTeamName(e.target.value);
                      if (teamError && e.target.value.trim()) {
                        setTeamError(false);
                      }
                    }}
                    placeholder="Enter your club or team name..."
                    className={`w-full rounded-2xl border bg-white/[0.06] px-4 py-3.5 text-base font-medium text-white placeholder-white/40 transition-all focus:outline-none disabled:opacity-50 ${
                      teamError
                        ? 'border-red-400/85 ring-2 ring-red-500/35'
                        : 'border-white/20 focus:border-cyan-400/75 focus:ring-2 focus:ring-cyan-400/25'
                    }`}
                  />
                </motion.div>

                {teamError && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-red-400">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Please enter a team name before starting the game.
                    </span>
                  </p>
                )}
              </div>
            </div>

            {/* Footer CTA */}
            <div className="flex flex-col gap-3 border-t border-white/10 bg-black/25 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="text-center text-xs text-white/65 sm:text-left">
                {teamName.trim()
                  ? `Team: ${teamName.trim()} • ${maxRounds} Rounds`
                  : `Team Name required • ${maxRounds} Rounds`}
              </div>
              <button
                type="submit"
                disabled={globalEnded}
                onMouseEnter={() => soundEngine.playHoverTick()}
                className={`liquid-shine-btn relative inline-flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-full border-t border-l border-white/60 px-7 py-3 font-display text-sm font-bold tracking-wider transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto ${
                  teamName.trim() && !globalEnded
                    ? 'bg-gradient-to-r from-cyan-400 via-sky-400 to-rose-400 text-slate-950 shadow-[0_10px_30px_rgba(14,165,233,0.4)] hover:brightness-110 active:scale-95'
                    : 'bg-white/15 text-white/65 hover:bg-white/20 active:scale-95'
                }`}
              >
                <Play
                  className={`h-4 w-4 ${
                    teamName.trim() && !globalEnded
                      ? 'fill-slate-950'
                      : 'fill-white/65'
                  }`}
                />
                START GAME
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}
