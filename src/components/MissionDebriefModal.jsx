import React from 'react';
import { motion } from 'framer-motion';
import {
  Trophy,
  RotateCcw,
  Home,
  Check,
  Target,
  Sparkles,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import { formatDuration } from '../utils/leaderboardService';
import soundEngine from '../utils/soundEngine';

export default function MissionDebriefModal({
  mode,
  players,
  squadScore,
  totalRoundsPlayed,
  elapsedSeconds = 0,
  endedByHost = false,
  isSavedToLeaderboard,
  leaderboardSource = 'local',
  onOpenLeaderboard,
  onReplay,
  onExitHome,
}) {
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const topPlayer = sortedPlayers[0];

  const totalAnswered = players.reduce((acc, p) => acc + p.totalAnswered, 0);
  const totalCorrect = players.reduce((acc, p) => acc + p.correctCount, 0);
  const overallAccuracy =
    totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md" />

      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        className="vision-glass-modal relative z-10 max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-[26px] p-5 sm:rounded-[32px] sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 sm:pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
              {endedByHost ? (
                <ShieldAlert className="h-4 w-4 text-rose-400" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>
                {endedByHost ? 'Ended by Host • Auto-Submitted' : 'Match Complete'}
              </span>
            </div>
            <h2 className="font-display mt-1 text-3xl font-bold text-white">
              Final Results
            </h2>
          </div>

          <div className="rounded-2xl border border-cyan-300/40 bg-cyan-400/15 px-4 py-2 text-right">
            <div className="font-mono text-[10px] uppercase tracking-wider text-white/60">
              Total Points
            </div>
            <div className="font-display text-2xl font-bold text-cyan-300">
              {(mode === 'coop'
                ? squadScore
                : topPlayer?.score || 0
              ).toLocaleString()}
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-3.5 text-center">
            <div className="text-[11px] uppercase tracking-wider text-white/55">
              Rounds Played
            </div>
            <div className="font-display mt-1 text-xl font-bold text-white">
              {totalRoundsPlayed}
            </div>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-3.5 text-center">
            <div className="text-[11px] uppercase tracking-wider text-white/55">
              Accuracy
            </div>
            <div className="font-display mt-1 inline-flex items-center gap-1 text-xl font-bold text-emerald-300">
              <Target className="h-4 w-4" />
              {overallAccuracy}%
            </div>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-3.5 text-center">
            <div className="text-[11px] uppercase tracking-wider text-white/55">
              Time Taken
            </div>
            <div className="font-display mt-1 inline-flex items-center gap-1 text-lg font-bold text-cyan-200">
              <Clock className="h-4 w-4 text-cyan-300" />
              {formatDuration(elapsedSeconds)}
            </div>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-3.5 text-center">
            <div className="text-[11px] uppercase tracking-wider text-white/55">
              {mode === 'coop' ? 'Team' : 'MVP'}
            </div>
            <div className="font-display mt-1 truncate text-base font-bold text-amber-300">
              {mode === 'coop' ? players[0]?.name || 'Squad' : topPlayer?.name}
            </div>
          </div>
        </div>

        {isSavedToLeaderboard && (
          <div className="mt-4 flex items-center justify-between rounded-2xl border border-emerald-300/35 bg-emerald-400/10 px-4 py-2.5 text-xs text-emerald-200">
            <span className="inline-flex items-center gap-2 font-semibold">
              <Check className="h-4 w-4" />
              {leaderboardSource === 'supabase'
                ? 'Score synced to Live Global Leaderboard'
                : 'Score saved locally'}
            </span>
            <span className="font-mono text-[10px] text-emerald-300/80">
              {leaderboardSource === 'supabase'
                ? 'LIVE CLOUD'
                : 'LOCAL CACHE'}
            </span>
          </div>
        )}

        <div className="mt-4 max-h-52 space-y-2 overflow-y-auto pr-1">
          {sortedPlayers.map((p, idx) => (
            <div
              key={p.id}
              className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${
                idx === 0 && mode === 'versus'
                  ? 'border-cyan-300/50 bg-cyan-400/15'
                  : 'border-white/12 bg-white/[0.04]'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="font-display text-sm font-bold text-white/60">
                  {idx === 0 ? (
                    <Trophy className="h-4 w-4 text-amber-300" />
                  ) : (
                    `#${idx + 1}`
                  )}
                </span>
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: p.color }}
                />
                <div>
                  <div className="font-display font-semibold text-white">
                    {p.name}
                  </div>
                  <div className="text-xs text-white/55">
                    {p.correctCount}/{p.totalAnswered} Correct
                  </div>
                </div>
              </div>
              <div className="font-display text-lg font-bold tabular-nums text-cyan-300">
                {(mode === 'coop' ? squadScore : p.score).toLocaleString()} PTS
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              soundEngine.playSelectBlip(1);
              onOpenLeaderboard();
            }}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-cyan-300/50 bg-cyan-400/15 px-4 py-3 font-display text-xs font-bold tracking-wider text-cyan-200 hover:bg-cyan-400/25 active:scale-95 transition-all duration-200"
          >
            <Trophy className="h-4 w-4" />
            VIEW LEADERBOARD
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playSelectBlip(1);
              onReplay();
            }}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="liquid-shine-btn relative inline-flex flex-1 items-center justify-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-rose-400 px-4 py-3 font-display text-xs font-bold tracking-wider text-slate-950 hover:brightness-110 active:scale-95 transition-all duration-200"
          >
            <RotateCcw className="h-4 w-4" />
            PLAY AGAIN
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playSelectBlip(-1);
              onExitHome();
            }}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="vision-pill inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 font-display text-xs font-bold tracking-wider text-white/80 hover:text-white active:scale-95 transition-all duration-200"
          >
            <Home className="h-4 w-4" />
            HOME
          </button>
        </div>
      </motion.div>
    </div>
  );
}
