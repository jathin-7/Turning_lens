import React from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  AlertOctagon,
  ArrowRight,
  Crosshair,
  Flame,
  Award,
} from 'lucide-react';
import ResultGlyph from './ResultGlyph';
import soundEngine from '../utils/soundEngine';

export default function ForensicRevealPanel({
  roundItem,
  roundNumber,
  mode,
  players,
  squadScore,
  squadStreak,
  roundResults,
  activeBeaconIndex,
  onSelectBeacon,
  onNextRound,
  isFinalRound,
}) {
  const isSynthetic = roundItem.isSynthetic;
  const correctCount = roundResults.filter((r) => r.isCorrect).length;
  const allCorrect =
    roundResults.length > 0 && correctCount === roundResults.length;
  const noneCorrect = roundResults.length > 0 && correctCount === 0;
  const anyCorrect = correctCount > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="mt-3 grid grid-cols-1 gap-3.5 sm:mt-4 sm:gap-4 lg:grid-cols-12"
    >
      {/* Left: Verdict & Explanation */}
      <div
        className={`vision-glass rounded-[24px] p-4 sm:rounded-[28px] sm:p-5 lg:col-span-7 ${
          isSynthetic
            ? 'bg-gradient-to-br from-rose-500/15 via-white/[0.04] to-transparent'
            : 'bg-gradient-to-br from-cyan-400/15 via-white/[0.04] to-transparent'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`rounded-2xl p-2.5 ${
                isSynthetic
                  ? 'bg-rose-500/20 text-rose-300'
                  : 'bg-cyan-400/20 text-cyan-300'
              }`}
            >
              {isSynthetic ? (
                <AlertOctagon className="h-6 w-6" />
              ) : (
                <CheckCircle2 className="h-6 w-6" />
              )}
            </div>
            <div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-white/55">
                Round {roundNumber || roundItem.id} Reveal
              </div>
              <h3
                className={`font-display text-xl font-bold tracking-wide sm:text-2xl ${
                  isSynthetic ? 'text-rose-300' : 'text-cyan-300'
                }`}
              >
                {isSynthetic ? 'SYNTHETIC AI IMPOSTOR' : '100% REAL PHOTO'}
              </h3>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-full border py-1 pr-3.5 pl-1.5 font-mono text-xs font-bold ${
              allCorrect
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-300 shadow-[0_0_20px_rgba(34,197,94,0.25)]'
                : noneCorrect
                  ? 'border-red-400/60 bg-red-500/20 text-red-300 shadow-[0_0_20px_rgba(239,68,68,0.25)]'
                  : 'border-amber-300/45 bg-amber-400/15 text-amber-200'
            }`}
          >
            {(allCorrect || noneCorrect) && (
              <ResultGlyph isCorrect={allCorrect} size="sm" />
            )}
            <span className={allCorrect || noneCorrect ? '' : 'pl-2'}>
              {mode === 'coop'
                ? anyCorrect
                  ? 'CORRECT!'
                  : 'WRONG!'
                : roundResults.length === 1
                  ? allCorrect
                    ? 'CORRECT!'
                    : 'WRONG!'
                  : `${correctCount}/${roundResults.length} CORRECT`}
            </span>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-white/90">
          {roundItem.explanation}
        </p>

        {/* Interactive Beacon Callouts */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {roundItem.beacons.map((beacon, idx) => {
            const active = activeBeaconIndex === idx;
            return (
              <button
                key={`${beacon.label}-${idx}`}
                type="button"
                onClick={() => {
                  soundEngine.playBeaconPing();
                  onSelectBeacon(idx);
                }}
                onMouseEnter={() => soundEngine.playHoverTick()}
                className={`rounded-2xl border p-3.5 text-left active:scale-95 transition-all duration-200 ${
                  active
                    ? isSynthetic
                      ? 'border-rose-400/70 bg-rose-500/15'
                      : 'border-cyan-300/70 bg-cyan-400/15'
                    : 'border-white/15 bg-white/[0.04] hover:border-white/30'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-white">
                    <Crosshair
                      className={`h-3.5 w-3.5 ${
                        isSynthetic ? 'text-rose-300' : 'text-cyan-300'
                      }`}
                    />
                    BEACON #{idx + 1}
                  </span>
                  <span className="font-mono text-[10px] text-white/55">
                    {beacon.x}%, {beacon.y}%
                  </span>
                </div>
                <div className="font-display mt-1 text-sm font-bold text-white">
                  {beacon.label}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Scores & Next Button */}
      <div className="vision-glass flex flex-col justify-between rounded-[24px] p-4 sm:rounded-[28px] sm:p-5 lg:col-span-5">
        <div>
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="font-display text-sm font-bold uppercase tracking-wider text-white/85">
              {mode === 'coop' ? 'Squad Score' : 'Scoreboard'}
            </span>
            {mode === 'coop' && (
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                  <Flame className="h-3.5 w-3.5" />
                  {squadStreak} Streak
                </span>
                <span className="font-display text-lg font-bold text-cyan-300">
                  {squadScore.toLocaleString()} PTS
                </span>
              </div>
            )}
          </div>

          <div className="mt-3 max-h-52 space-y-2 overflow-y-auto pr-1">
            {mode === 'coop' ? (
              roundResults.map((res) => (
                <div
                  key={res.playerId}
                  className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${
                    res.isCorrect
                      ? 'border-emerald-400/40 bg-emerald-500/10'
                      : 'border-red-400/40 bg-red-500/10'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <ResultGlyph isCorrect={res.isCorrect} size="sm" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        Team: {res.playerName}
                      </div>
                      <div className="text-xs text-white/65">
                        Picked{' '}
                        <span className="font-medium text-white">
                          {res.choice === 'timeout'
                            ? 'Time Up'
                            : res.choice === 'synthetic'
                              ? 'Synthetic AI'
                              : 'Real Photo'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div
                    className={`font-display text-base font-bold tabular-nums ${
                      res.isCorrect ? 'text-emerald-400' : 'text-white/55'
                    }`}
                  >
                    {res.delta > 0 ? `+${res.delta}` : '+0'}
                  </div>
                </div>
              ))
            ) : (
              [...players]
                .sort((a, b) => b.score - a.score)
                .map((player, rank) => {
                  const res = roundResults.find(
                    (r) => r.playerId === player.id
                  );
                  return (
                    <div
                      key={player.id}
                      className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 ${
                        res
                          ? res.isCorrect
                            ? 'border-emerald-400/35 bg-emerald-500/[0.08]'
                            : 'border-red-400/35 bg-red-500/[0.08]'
                          : 'border-white/15 bg-white/[0.05]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {res ? (
                          <ResultGlyph isCorrect={res.isCorrect} size="sm" />
                        ) : (
                          <span className="font-mono text-xs text-white/50">
                            #{rank + 1}
                          </span>
                        )}
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: player.color }}
                        />
                        <div>
                          <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                            <span className="font-mono text-[11px] text-white/45">
                              #{rank + 1}
                            </span>
                            <span>{player.name}</span>
                          </div>
                          {res && (
                            <div className="text-[11px] text-white/60">
                              {res.choice === 'timeout'
                                ? 'Time Up'
                                : res.choice === 'synthetic'
                                  ? 'Synthetic'
                                  : 'Real'}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-display text-sm font-bold tabular-nums text-white">
                          {player.score.toLocaleString()}
                        </div>
                        {res && (
                          <div
                            className={`font-mono text-[11px] font-bold ${
                              res.isCorrect
                                ? 'text-emerald-400'
                                : 'text-white/55'
                            }`}
                          >
                            {res.delta > 0 ? `+${res.delta}` : '+0'}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playSelectBlip(2);
            onNextRound();
          }}
          onMouseEnter={() => soundEngine.playHoverTick()}
          className="liquid-shine-btn relative mt-5 inline-flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-full border-t border-l border-white/55 bg-gradient-to-r from-cyan-400 via-sky-400 to-rose-400 px-6 py-3.5 font-display text-sm font-bold tracking-wider text-slate-950 shadow-[0_12px_32px_rgba(14,165,233,0.35)] hover:brightness-110 active:scale-95 transition-all duration-200"
        >
          {isFinalRound ? (
            <>
              <Award className="h-4 w-4" />
              <span>SEE FINAL RESULTS</span>
            </>
          ) : (
            <>
              <span>NEXT ROUND</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
}
