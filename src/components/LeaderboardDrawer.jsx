import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Trophy,
  ShieldCheck,
  Flame,
  Target,
  Globe,
  RefreshCw,
} from 'lucide-react';
import soundEngine from '../utils/soundEngine';

export default function LeaderboardDrawer({
  isOpen,
  onClose,
  entries,
  source = 'local',
  isLoading = false,
  onRefresh,
}) {
  const [filterMode, setFilterMode] = useState('ALL');

  const filtered = entries.filter((entry) => {
    if (filterMode === 'ALL') return true;
    return entry.mode?.includes('Co-Op');
  });

  const isLive = source === 'supabase';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              soundEngine.playSelectBlip(-1);
              onClose();
            }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="vision-glass-modal relative z-10 flex h-full w-full max-w-md flex-col rounded-l-[32px] p-6 text-slate-100"
          >
            <div className="flex items-start justify-between border-b border-white/10 pb-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
                  <Globe className="h-3.5 w-3.5" />
                  <span>Top Teams</span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold ${
                      isLive
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                        : 'border-white/15 bg-white/[0.06] text-white/55'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isLive ? 'animate-pulse bg-emerald-400' : 'bg-white/45'
                      }`}
                    />
                    {isLive ? 'LIVE SYNC' : 'LOCAL'}
                  </span>
                </div>
                <h2 className="font-display mt-1.5 text-2xl font-bold tracking-tight text-white">
                  Global Leaderboard
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {onRefresh && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSelectBlip();
                      onRefresh();
                    }}
                    onMouseEnter={() => soundEngine.playHoverTick()}
                    className="vision-pill rounded-full p-2.5 text-white/75 hover:text-cyan-300 active:scale-95 transition-all duration-200"
                    aria-label="Refresh leaderboard"
                    title="Refresh live scores"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${isLoading ? 'animate-spin text-cyan-300' : ''}`}
                    />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSelectBlip(-1);
                    onClose();
                  }}
                  onMouseEnter={() => soundEngine.playHoverTick()}
                  className="vision-pill rounded-full p-2.5 text-white/75 hover:text-white active:scale-95 transition-all duration-200"
                  aria-label="Close leaderboard"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-white/15 bg-white/[0.04] p-1">
              {[
                { id: 'ALL', label: 'All Entries' },
                { id: 'COOP', label: 'Club Teams' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playSelectBlip();
                    setFilterMode(tab.id);
                  }}
                  onMouseEnter={() => soundEngine.playHoverTick()}
                  className={`rounded-xl py-2 text-xs font-semibold tracking-wide active:scale-95 transition-all duration-200 ${
                    filterMode === tab.id
                      ? 'bg-gradient-to-r from-cyan-400/25 to-violet-500/25 text-white border border-white/25 shadow-[0_0_16px_rgba(14,165,233,0.2)]'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Entries List */}
            <div className="mt-5 flex-1 space-y-3 overflow-y-auto pr-1">
              {filtered.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
                  <Trophy className="mx-auto mb-2 h-7 w-7 text-amber-300/70" />
                  <p className="font-display text-sm font-semibold text-white">
                    No team scores recorded yet
                  </p>
                  <p className="mt-1 text-xs text-white/55">
                    Complete a match to claim the #1 spot on the live board!
                  </p>
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const isTop = idx === 0;
                  return (
                    <div
                      key={item.id}
                      onMouseEnter={() => soundEngine.playHoverTick()}
                      className={`rounded-2xl border p-4 transition-all duration-200 hover:border-white/30 ${
                        isTop
                          ? 'border-cyan-300/45 bg-gradient-to-r from-cyan-400/15 via-violet-500/10 to-transparent'
                          : 'border-white/12 bg-white/[0.05]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border text-sm font-bold ${
                              idx === 0
                                ? 'border-amber-300/50 bg-amber-300/20 text-amber-300'
                                : idx === 1
                                  ? 'border-white/30 bg-white/15 text-white'
                                  : idx === 2
                                    ? 'border-rose-400/35 bg-rose-400/15 text-rose-300'
                                    : 'border-white/15 bg-white/[0.04] text-white/60'
                            }`}
                          >
                            {idx === 0 ? (
                              <Trophy className="h-4 w-4" />
                            ) : (
                              `#${idx + 1}`
                            )}
                          </div>

                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-display font-semibold tracking-wide text-white">
                                {item.callsign}
                              </span>
                              {item.verified && (
                                <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" />
                              )}
                            </div>
                            <div className="mt-0.5 text-[11px] text-white/55">
                              {item.mode}
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="font-display text-lg font-bold tabular-nums text-white">
                            {item.score.toLocaleString()}
                          </div>
                          <div className="text-[10px] font-medium uppercase tracking-wider text-white/45">
                            PTS
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-white/[0.08] pt-2.5 text-[11px] text-white/75">
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <Target className="h-3 w-3" />
                          {item.accuracy}% Acc
                        </span>
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <Flame className="h-3 w-3" />
                          {item.streak} Streak
                        </span>
                        <span className="rounded-full bg-white/[0.08] px-2.5 py-0.5 text-[10px] font-medium text-white/80">
                          {item.tierCleared}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
