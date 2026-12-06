import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ScanEye,
  ZoomIn,
  ShieldCheck,
  Cpu,
  Volume2,
  VolumeX,
  LogOut,
  Flame,
  Lock,
  Shield,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Wrench,
  Trash2,
} from 'lucide-react';
import CircularTimer from './CircularTimer';
import ForensicViewport from './ForensicViewport';
import ForensicRevealPanel from './ForensicRevealPanel';
import { isImageReady } from '../utils/imagePreloader';
import soundEngine from '../utils/soundEngine';

function getTierAccent(tierLabel = '') {
  if (tierLabel.includes('Tier 5')) return '#F43F5E';
  if (tierLabel.includes('Tier 4')) return '#F59E0B';
  if (tierLabel.includes('Tier 3')) return '#A855F7';
  if (tierLabel.includes('Tier 2')) return '#38BDF8';
  return '#0EA5E9';
}

export default function ForensicArenaView({
  roundItem,
  roundIndex,
  totalRounds,
  mode,
  players,
  squadScore,
  squadStreak,
  turnIndex,
  phase,
  onLockInVerdict,
  onTimeoutTurn,
  roundResults,
  onNextRound,
  onAbortToHome,
  isMuted,
  onToggleMute,
  devMode,
  canToggleDev = false,
  onToggleDevMode,
  onUpdateRound,
  onAddDevBeacon,
  onRemoveDevBeacon,
  onDevJumpRound,
  onCopyRoundsData,
}) {
  const totalTime = roundItem.timeLimit || 25;
  const tierAccent = getTierAccent(roundItem.tier);

  const [timeLeft, setTimeLeft] = useState(totalTime);
  const [edgeFilterActive, setEdgeFilterActive] = useState(false);
  const [loupeZoom, setLoupeZoom] = useState(2.5);
  const [activeBeaconIndex, setActiveBeaconIndex] = useState(0);
  const [copiedRoundsFile, setCopiedRoundsFile] = useState(false);
  const [imageReady, setImageReady] = useState(() =>
    isImageReady(roundItem.imageUrl)
  );

  useEffect(() => {
    setTimeLeft(totalTime);
    setActiveBeaconIndex(0);
    setImageReady(isImageReady(roundItem.imageUrl));
  }, [roundItem.id, roundItem.imageUrl, turnIndex, totalTime]);

  useEffect(() => {
    if (phase !== 'inspect' || devMode || !imageReady) return undefined;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onTimeoutTurn();
          return 0;
        }
        const next = prev - 1;
        if (next <= 5) {
          soundEngine.playTimerPulse(true);
        } else if (next <= 10 && next % 2 === 0) {
          soundEngine.playTimerPulse(false);
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [phase, devMode, imageReady, roundItem.id, turnIndex, onTimeoutTurn]);

  const activePlayer = players[turnIndex] || players[0];

  const correctCount = roundResults.filter((r) => r.isCorrect).length;
  const roundOutcome =
    phase !== 'reveal' || roundResults.length === 0
      ? null
      : correctCount === roundResults.length
        ? 'correct'
        : correctCount === 0
          ? 'wrong'
          : 'mixed';

  const handleToggleEdgeLens = () => {
    const next = !edgeFilterActive;
    soundEngine.playLensToggle(next);
    setEdgeFilterActive(next);
  };

  const handleCycleZoom = () => {
    soundEngine.playSelectBlip(1);
    setLoupeZoom((prev) => (prev === 2.5 ? 3.5 : prev === 3.5 ? 1.8 : 2.5));
  };

  const handleCopyAll = async () => {
    const ok = await onCopyRoundsData();
    if (ok) {
      soundEngine.playRevealChord(true);
      setCopiedRoundsFile(true);
      setTimeout(() => setCopiedRoundsFile(false), 2200);
    }
  };

  return (
    <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-3 py-3 sm:px-6 sm:py-4 lg:px-8">
      {/* Floating Spatial Glass Top HUD */}
      <header className="vision-glass flex flex-wrap items-center justify-between gap-2 rounded-[24px] px-3.5 py-2.5 sm:gap-3 sm:rounded-full sm:px-5">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="rounded-full border border-white/20 bg-white/[0.08] px-3 py-1 sm:px-4 sm:py-1.5">
            <span className="font-display text-xs font-bold text-white sm:text-base">
              Round {roundIndex + 1}/{totalRounds}
            </span>
          </div>

          <div
            className="flex max-w-[165px] items-center gap-1.5 rounded-full border px-2.5 py-1 sm:max-w-none sm:gap-2 sm:px-3.5 sm:py-1.5"
            style={{
              borderColor: `${tierAccent}60`,
              backgroundColor: `${tierAccent}18`,
            }}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full sm:h-2.5 sm:w-2.5"
              style={{
                backgroundColor: tierAccent,
                boxShadow: `0 0 12px ${tierAccent}`,
              }}
            />
            <span className="font-display truncate text-[11px] font-bold tracking-wide text-white sm:text-sm">
              {roundItem.tier}
            </span>
          </div>

          <div className="hidden items-center gap-2 xl:flex">
            <span className="font-display text-sm font-semibold text-white">
              {roundItem.title}
            </span>
          </div>
        </div>

        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-2.5">
          {mode === 'coop' && (
            <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 sm:gap-3 sm:px-4 sm:py-1.5">
              <span className="font-display text-xs font-bold text-cyan-300 sm:text-sm">
                {squadScore.toLocaleString()} PTS
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 sm:text-xs">
                <Flame className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                {squadStreak}
              </span>
            </div>
          )}

          <CircularTimer
            timeLeft={phase === 'reveal' ? 0 : timeLeft}
            totalTime={totalTime}
          />

          {canToggleDev && (
            <button
              type="button"
              onClick={onToggleDevMode}
              onMouseEnter={() => soundEngine.playHoverTick()}
              className={`vision-pill flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-semibold active:scale-95 transition-all duration-200 ${
                devMode
                  ? 'border-amber-300/70 bg-amber-400/20 text-amber-200'
                  : 'text-white/70 hover:text-white'
              }`}
              title="Toggle Dev Editor (Ctrl+Shift+D)"
            >
              <Wrench className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">DEV</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="vision-pill flex h-10 w-10 items-center justify-center rounded-full text-white/85 hover:text-white active:scale-95 transition-all duration-200"
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-cyan-300" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playSelectBlip(-1);
              onAbortToHome();
            }}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="vision-pill flex h-10 w-10 items-center justify-center rounded-full text-white/80 hover:text-rose-300 active:scale-95 transition-all duration-200"
            title="Exit to Home"
            aria-label="Exit to Home"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Center Stage */}
      <main className="my-2.5 flex flex-1 flex-col justify-center sm:my-4">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-0.5 sm:mb-3 sm:px-1">
          <div className="text-xs text-white/70">
            <span className="font-display font-semibold text-white xl:hidden">
              {roundItem.title}
            </span>
            <span className="hidden xl:inline">
              {devMode
                ? 'Dev Mode paused countdown. Click the image to place flaw beacons.'
                : 'Sweep your cursor or drag to inspect with the 2.5x Magnifying Loupe.'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleCycleZoom}
              onMouseEnter={() => soundEngine.playHoverTick()}
              className="vision-pill inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-mono text-[11px] font-semibold text-white hover:bg-white/[0.12] active:scale-95 transition-all duration-200 sm:gap-1.5 sm:px-3.5 sm:text-xs"
            >
              <ZoomIn className="h-3 w-3 text-cyan-300 sm:h-3.5 sm:w-3.5" />
              <span>ZOOM {loupeZoom.toFixed(1)}x</span>
            </button>

            <button
              type="button"
              onClick={handleToggleEdgeLens}
              onMouseEnter={() => soundEngine.playHoverTick()}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-display text-[11px] font-bold tracking-wide active:scale-95 transition-all duration-200 sm:gap-2 sm:px-4 sm:text-xs ${
                edgeFilterActive
                  ? 'border-cyan-300 bg-cyan-400/25 text-cyan-200 shadow-[0_0_24px_rgba(14,165,233,0.4)]'
                  : 'vision-pill text-white/90 hover:bg-white/[0.12]'
              }`}
            >
              <ScanEye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="sm:hidden">Edge Lens</span>
              <span className="hidden sm:inline">High-Contrast Edge Lens</span>
            </button>
          </div>
        </div>

        <ForensicViewport
          roundItem={roundItem}
          roundNumber={roundIndex + 1}
          edgeFilterActive={edgeFilterActive}
          loupeZoom={loupeZoom}
          isRevealMode={phase === 'reveal'}
          roundOutcome={roundOutcome}
          activeBeaconIndex={activeBeaconIndex}
          onSelectBeacon={setActiveBeaconIndex}
          onImageReadyChange={setImageReady}
          devMode={devMode}
          onAddDevBeacon={(coords) => onAddDevBeacon(roundItem.id, coords)}
        />

        {/* Floating Quick Dev Beacon & Explanation Editor Bar (?dev=true) */}
        {devMode && (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="vision-glass-modal mt-4 rounded-[26px] border border-amber-300/40 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-amber-300" />
                <span className="font-display text-sm font-bold text-amber-200">
                  Dev Round Editor • Round {roundIndex + 1}/{totalRounds}
                </span>
                <div className="ml-2 flex items-center gap-1">
                  <button
                    type="button"
                    disabled={roundIndex <= 0}
                    onClick={() => onDevJumpRound(roundIndex - 1)}
                    className="vision-pill rounded-full p-1 text-white/80 hover:text-white disabled:opacity-35"
                    aria-label="Previous round"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={roundIndex + 1 >= totalRounds}
                    onClick={() => onDevJumpRound(roundIndex + 1)}
                    className="vision-pill rounded-full p-1 text-white/80 hover:text-white disabled:opacity-35"
                    aria-label="Next round"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Flip isSynthetic */}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSelectBlip();
                    onUpdateRound(roundItem.id, {
                      isSynthetic: !roundItem.isSynthetic,
                    });
                  }}
                  className={`rounded-full border px-3.5 py-1.5 font-mono text-xs font-bold active:scale-95 transition-all duration-200 ${
                    roundItem.isSynthetic
                      ? 'border-rose-400/70 bg-rose-500/20 text-rose-200'
                      : 'border-cyan-400/70 bg-cyan-400/20 text-cyan-200'
                  }`}
                >
                  {roundItem.isSynthetic
                    ? 'isSynthetic: true (AI)'
                    : 'isSynthetic: false (REAL)'}
                </button>

                <button
                  type="button"
                  onClick={handleCopyAll}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 font-display text-xs font-bold tracking-wider active:scale-95 transition-all duration-200 ${
                    copiedRoundsFile
                      ? 'border-emerald-300/70 bg-emerald-400/20 text-emerald-200'
                      : 'border-amber-300/70 bg-amber-400/20 text-amber-100 hover:bg-amber-400/30'
                  }`}
                >
                  {copiedRoundsFile ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {copiedRoundsFile
                      ? 'COPIED roundsData.js!'
                      : 'COPY roundsData.js'}
                  </span>
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-4">
                <label className="font-mono text-[10px] uppercase tracking-wider text-white/55">
                  Round Title
                </label>
                <input
                  type="text"
                  value={roundItem.title}
                  onChange={(e) =>
                    onUpdateRound(roundItem.id, { title: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-sm font-medium text-white focus:border-amber-300/60 focus:outline-none"
                />
              </div>

              <div className="md:col-span-8">
                <label className="font-mono text-[10px] uppercase tracking-wider text-white/55">
                  Reveal Explanation
                </label>
                <input
                  type="text"
                  value={roundItem.explanation}
                  onChange={(e) =>
                    onUpdateRound(roundItem.id, { explanation: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-sm text-white focus:border-amber-300/60 focus:outline-none"
                />
              </div>
            </div>

            {/* Active Beacons Chips */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-white/55">
                Beacons ({roundItem.beacons.length}):
              </span>
              {roundItem.beacons.map((b, idx) => (
                <div
                  key={`${b.x}-${b.y}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] py-1 pr-2 pl-3 font-mono text-[11px] text-white"
                >
                  <span className="text-amber-300">#{idx + 1}</span>
                  <input
                    type="text"
                    value={b.label}
                    onChange={(e) => {
                      const nextBeacons = roundItem.beacons.map((item, i) =>
                        i === idx ? { ...item, label: e.target.value } : item
                      );
                      onUpdateRound(roundItem.id, { beacons: nextBeacons });
                    }}
                    className="w-24 bg-transparent text-xs font-medium text-white focus:outline-none"
                  />
                  <span className="text-white/50">
                    ({b.x}, {b.y})
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveDevBeacon(roundItem.id, idx)}
                    className="rounded-full p-0.5 text-white/50 hover:text-rose-300"
                    aria-label="Remove beacon"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
              {roundItem.beacons.length === 0 && (
                <span className="font-mono text-[11px] text-white/45">
                  Click anywhere on the image above to add a beacon.
                </span>
              )}
            </div>
          </motion.section>
        )}

        {phase === 'reveal' ? (
          <ForensicRevealPanel
            roundItem={roundItem}
            roundNumber={roundIndex + 1}
            mode={mode}
            players={players}
            squadScore={squadScore}
            squadStreak={squadStreak}
            roundResults={roundResults}
            activeBeaconIndex={activeBeaconIndex}
            onSelectBeacon={setActiveBeaconIndex}
            onNextRound={onNextRound}
            isFinalRound={roundIndex + 1 >= totalRounds}
          />
        ) : (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="vision-glass mt-3 rounded-[24px] p-3.5 sm:mt-4 sm:rounded-[28px] sm:p-5"
          >
            <div className="flex flex-col justify-between gap-3 sm:gap-4 lg:flex-row lg:items-center">
              {/* Active Player Turn */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <span
                    className="h-4 w-4 rounded-full"
                    style={{
                      backgroundColor: activePlayer.color,
                      boxShadow: `0 0 16px ${activePlayer.color}`,
                    }}
                  />
                  <div>
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55">
                      {mode === 'coop'
                        ? 'Active Team'
                        : `Player Turn (${turnIndex + 1}/${players.length})`}
                    </div>
                    <div className="font-display text-lg font-bold text-white">
                      {activePlayer.name}
                    </div>
                  </div>
                  {mode === 'versus' && (
                    <span className="vision-pill ml-1 rounded-full px-3 py-1 font-mono text-xs font-semibold text-white">
                      {activePlayer.score.toLocaleString()} PTS
                    </span>
                  )}
                </div>

                {mode === 'versus' && players.length > 1 && (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {players.map((p, idx) => {
                        const lockedIn = idx < turnIndex;
                        const current = idx === turnIndex;
                        return (
                          <span
                            key={p.id}
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] transition-all ${
                              current
                                ? 'border border-cyan-300/70 bg-cyan-400/20 text-cyan-200'
                                : lockedIn
                                  ? 'border border-emerald-300/45 bg-emerald-400/15 text-emerald-200'
                                  : 'bg-white/[0.06] text-white/50'
                            }`}
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: p.color }}
                            />
                            <span>{p.name}</span>
                            {lockedIn && (
                              <span className="inline-flex items-center gap-1 font-bold tracking-wider text-emerald-300">
                                <Lock className="h-2.5 w-2.5" />
                                LOCKED IN
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>

                    {turnIndex > 0 && (
                      <div className="inline-flex items-center gap-1.5 font-mono text-[10px] text-white/55">
                        <Shield className="h-3 w-3 text-emerald-300" />
                        <span>
                          Anti-Peek Shield active • Votes stay hidden until
                          Reveal
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Tactile Lock-In Verdict Buttons */}
              <div className="grid grid-cols-2 gap-2.5 sm:min-w-[330px] sm:gap-3">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playLockInThud();
                    onLockInVerdict('authentic');
                  }}
                  onMouseEnter={() => soundEngine.playHoverTick()}
                  className="liquid-shine-btn relative flex items-center justify-center gap-1.5 overflow-hidden rounded-full border-t border-l border-cyan-200/60 bg-gradient-to-r from-cyan-400/25 to-sky-500/20 px-3 py-3.5 font-display text-xs font-bold tracking-wider text-cyan-200 shadow-[0_10px_28px_rgba(14,165,233,0.25)] hover:bg-cyan-400/30 active:scale-95 transition-all duration-200 sm:gap-2 sm:px-5 sm:text-sm"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>REAL PHOTO</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playLockInThud();
                    onLockInVerdict('synthetic');
                  }}
                  onMouseEnter={() => soundEngine.playHoverTick()}
                  className="liquid-shine-btn relative flex items-center justify-center gap-1.5 overflow-hidden rounded-full border-t border-l border-rose-200/60 bg-gradient-to-r from-rose-500/25 to-pink-500/20 px-3 py-3.5 font-display text-xs font-bold tracking-wider text-rose-200 shadow-[0_10px_28px_rgba(244,63,94,0.25)] hover:bg-rose-500/30 active:scale-95 transition-all duration-200 sm:gap-2 sm:px-5 sm:text-sm"
                >
                  <Cpu className="h-4 w-4 shrink-0" />
                  <span>SYNTHETIC AI</span>
                </button>
              </div>
            </div>
          </motion.section>
        )}
      </main>
    </div>
  );
}
