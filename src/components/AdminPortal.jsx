import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ShieldAlert,
  Users,
  CheckCircle2,
  Trophy,
  Clock,
  RefreshCw,
  Power,
  RotateCcw,
  Trash2,
  Lock,
  Unlock,
  Aperture,
  Radio,
  Sparkles,
} from 'lucide-react';
import AmbientBackdrop from './AmbientBackdrop';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import {
  clearAllActiveSessions,
  clearAllLeaderboard,
  fetchActiveSessions,
  fetchGameControl,
  formatClockTime,
  formatDuration,
  resetTeamForReplay,
  setGlobalGameEnded,
  subscribeActiveSessions,
} from '../utils/leaderboardService';
import soundEngine from '../utils/soundEngine';

const ADMIN_PIN = import.meta.env.VITE_ADMIN_PIN || 'turing2026';

export default function AdminPortal({
  isOpen,
  onClose,
  leaderboardEntries,
  onRefreshLeaderboard,
  globalControl,
  onControlUpdated,
}) {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const [sessions, setSessions] = useState([]);
  const [sessionSource, setSessionSource] = useState('local');
  const [loading, setLoading] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmReplayId, setConfirmReplayId] = useState(null);
  const [resettingId, setResettingId] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadAll = async () => {
    setLoading(true);
    const [{ sessions: sess, source }, ctrl] = await Promise.all([
      fetchActiveSessions(),
      fetchGameControl(),
    ]);
    setSessions(sess);
    setSessionSource(source);
    onControlUpdated(ctrl);
    onRefreshLeaderboard();
    setLoading(false);
  };

  useEffect(() => {
    if (!isOpen) return undefined;
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !unlocked) return undefined;
    loadAll();
    const unsub = subscribeActiveSessions(() => {
      fetchActiveSessions().then(({ sessions: s, source }) => {
        setSessions(s);
        setSessionSource(source);
      });
    });

    const poll = setInterval(() => {
      fetchActiveSessions().then(({ sessions: s, source }) => {
        setSessions(s);
        setSessionSource(source);
      });
    }, 5000);

    return () => {
      unsub();
      clearInterval(poll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, unlocked]);

  const handleUnlock = (e) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      soundEngine.playRevealChord(true);
      setUnlocked(true);
      setPinError(false);
      setPinInput('');
    } else {
      soundEngine.playTimerPulse(true);
      setPinError(true);
    }
  };

  const handleGlobalEnd = async () => {
    if (!confirmEnd) {
      soundEngine.playSelectBlip(1);
      setConfirmEnd(true);
      return;
    }
    soundEngine.playLockInThud();
    setConfirmEnd(false);
    const next = await setGlobalGameEnded(true);
    onControlUpdated(next);
    loadAll();
  };

  const handleResetEvent = async () => {
    soundEngine.playSelectBlip(2);
    setConfirmEnd(false);
    const next = await setGlobalGameEnded(false);
    onControlUpdated(next);
    loadAll();
  };

  const handleClearData = async () => {
    if (!confirmClear) {
      soundEngine.playSelectBlip(-1);
      setConfirmClear(true);
      return;
    }
    soundEngine.playLockInThud();
    setConfirmClear(false);
    await Promise.all([clearAllActiveSessions(), clearAllLeaderboard()]);
    loadAll();
  };

  const handleGrantReplay = async (session) => {
    if (confirmReplayId !== session.id) {
      soundEngine.playSelectBlip(1);
      setConfirmReplayId(session.id);
      return;
    }
    soundEngine.playLockInThud();
    setConfirmReplayId(null);
    setResettingId(session.id);
    await resetTeamForReplay(session);
    setResettingId(null);
    loadAll();
  };

  const computeLiveElapsed = (sess) => {
    if (sess.status !== 'playing' || !sess.startedAt) {
      return sess.elapsedSeconds || 0;
    }
    const delta = Math.max(
      0,
      Math.floor((nowMs - new Date(sess.startedAt).getTime()) / 1000)
    );
    return Math.max(sess.elapsedSeconds || 0, delta);
  };

  const sessionNameSet = new Set(
    sessions.map((s) => String(s.teamName || '').trim().toLowerCase())
  );
  const leaderboardOnlyRows = leaderboardEntries
    .filter(
      (l) => !sessionNameSet.has(String(l.callsign || '').trim().toLowerCase())
    )
    .map((l) => ({
      id: `lb-only-${l.id}`,
      teamName: l.callsign,
      currentRound: 20,
      totalRounds: 20,
      score: l.score || 0,
      correctCount: Math.round(((l.accuracy || 0) / 100) * 20),
      streak: l.streak || 0,
      status: 'finished',
      elapsedSeconds: l.elapsedSeconds || 0,
      startedAt: l.createdAt,
    }));
  const allStandings = [...sessions, ...leaderboardOnlyRows].sort((a, b) => {
    const scoreDiff = (b.score || 0) - (a.score || 0);
    if (scoreDiff !== 0) return scoreDiff;
    return (a.elapsedSeconds || 0) - (b.elapsedSeconds || 0);
  });

  const playingCount = allStandings.filter((s) => s.status === 'playing').length;
  const finishedCount = allStandings.filter((s) => s.status === 'finished').length;
  const topScore = Math.max(
    0,
    ...allStandings.map((s) => s.score || 0)
  );
  const topThree = allStandings.slice(0, 3);
  const liveClock = new Date(nowMs).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#0B0914] text-slate-100"
        >
          {/* Living Aurora Stage Backdrop */}
          <AmbientBackdrop />

          {!unlocked ? (
            /* ============================================================= */
            /* FULL-SCREEN PASSCODE GATE                                     */
            /* ============================================================= */
            <div className="relative z-10 flex h-full w-full flex-col items-center justify-center p-6">
              <button
                type="button"
                onClick={onClose}
                className="vision-pill absolute top-6 right-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white/80 hover:text-white active:scale-95 transition-all"
              >
                <X className="h-4 w-4" />
                Exit
              </button>

              <motion.form
                onSubmit={handleUnlock}
                initial={{ opacity: 0, scale: 0.94, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="vision-glass-modal flex w-full max-w-md flex-col items-center rounded-[36px] p-8 text-center sm:p-10"
              >
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl border border-amber-300/45 bg-amber-400/15 text-amber-300 shadow-[0_0_32px_rgba(245,158,11,0.3)]">
                  <Lock className="h-8 w-8" />
                </div>

                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.26em] text-amber-300">
                  Stage Broadcast Portal
                </div>
                <h2 className="font-display mt-1.5 text-3xl font-bold text-white">
                  Host Passcode
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-white/60">
                  Enter organizer passcode to project live team standings and
                  control the global match.
                </p>

                <div className="mt-6 flex w-full flex-col gap-3">
                  <input
                    type="password"
                    autoFocus
                    value={pinInput}
                    onChange={(e) => {
                      setPinInput(e.target.value);
                      setPinError(false);
                    }}
                    placeholder="Enter admin passcode..."
                    className={`w-full rounded-2xl border bg-white/[0.06] px-4 py-3.5 text-center text-base font-medium text-white placeholder-white/40 focus:outline-none ${
                      pinError
                        ? 'border-red-400/80 ring-2 ring-red-500/35'
                        : 'border-white/20 focus:border-amber-300/70'
                    }`}
                  />
                  {pinError && (
                    <span className="text-xs font-medium text-red-400">
                      Incorrect passcode.
                    </span>
                  )}
                  <button
                    type="submit"
                    className="liquid-shine-btn relative mt-1 inline-flex items-center justify-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-amber-300 via-amber-400 to-rose-400 px-6 py-3.5 font-display text-sm font-bold tracking-wider text-slate-950 shadow-[0_12px_32px_rgba(245,158,11,0.35)] active:scale-95 transition-all"
                  >
                    <Unlock className="h-4 w-4" />
                    ENTER STAGE DASHBOARD
                  </button>
                </div>
              </motion.form>
            </div>
          ) : (
            /* ============================================================= */
            /* FULL-SCREEN PROJECTOR BROADCAST DASHBOARD                     */
            /* ============================================================= */
            <div className="relative z-10 mx-auto flex h-full w-full max-w-[1600px] flex-col gap-4 overflow-y-auto px-3.5 py-4 sm:gap-5 sm:px-8 lg:px-10 lg:py-6">
              {/* TOP STAGE HEADER */}
              <header className="vision-glass flex flex-wrap items-center justify-between gap-3 rounded-[26px] px-4 py-3 sm:gap-4 sm:rounded-full sm:px-6">
                <div className="flex flex-wrap items-center gap-3.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 via-violet-500 to-rose-500 shadow-[0_0_22px_rgba(14,165,233,0.6)]">
                    <Aperture className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h1 className="font-display text-lg font-bold tracking-wider text-white sm:text-xl">
                        TURING LENS // LIVE STAGE MONITOR
                      </h1>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                          sessionSource === 'supabase'
                            ? 'border-emerald-400/55 bg-emerald-500/15 text-emerald-300'
                            : 'border-white/20 bg-white/10 text-white/65'
                        }`}
                      >
                        <Radio className="h-3 w-3" />
                        {sessionSource === 'supabase'
                          ? 'LIVE CLOUD SYNC'
                          : 'LOCAL MODE'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Controls & Stage Clock */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="vision-pill hidden items-center gap-2 rounded-full px-4 py-2 font-mono text-xs font-bold text-cyan-200 md:inline-flex">
                    <Clock className="h-3.5 w-3.5 text-cyan-300" />
                    <span>{liveClock}</span>
                  </div>

                  {!globalControl?.isEnded ? (
                    <button
                      type="button"
                      onClick={handleGlobalEnd}
                      className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 font-display text-xs font-bold tracking-wider active:scale-95 transition-all ${
                        confirmEnd
                          ? 'border-red-300 bg-red-500 text-white shadow-[0_0_32px_rgba(239,68,68,0.8)]'
                          : 'border-rose-400/70 bg-rose-500/20 text-rose-200 hover:bg-rose-500/35'
                      }`}
                    >
                      <Power className="h-4 w-4" />
                      {confirmEnd
                        ? 'CONFIRM: END FOR EVERYONE'
                        : 'END GAME FOR EVERYONE'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResetEvent}
                      className="inline-flex items-center gap-2 rounded-full border border-emerald-400/70 bg-emerald-500/20 px-5 py-2.5 font-display text-xs font-bold tracking-wider text-emerald-200 hover:bg-emerald-500/35 active:scale-95 transition-all"
                    >
                      <RotateCcw className="h-4 w-4" />
                      START NEW EVENT
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleClearData}
                    className={`vision-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2.5 font-mono text-xs font-semibold active:scale-95 transition-all ${
                      confirmClear
                        ? 'border-amber-300 bg-amber-400/25 text-amber-100'
                        : 'text-white/75 hover:text-rose-300'
                    }`}
                    title="Clear active teams and leaderboard"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">
                      {confirmClear ? 'Confirm Clear?' : 'Reset Board'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={loadAll}
                    className="vision-pill flex h-10 w-10 items-center justify-center rounded-full text-white/80 hover:text-cyan-300 active:scale-95 transition-all"
                    aria-label="Refresh dashboard"
                    title="Refresh live data"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${loading ? 'animate-spin text-cyan-300' : ''}`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="vision-pill flex h-10 w-10 items-center justify-center rounded-full text-white/80 hover:text-white active:scale-95 transition-all"
                    aria-label="Exit Stage Monitor"
                    title="Exit Stage Monitor"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </header>

              {sessionSource !== 'supabase' && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300/45 bg-amber-400/12 px-5 py-3 text-xs text-amber-100">
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-amber-300" />
                    <span>
                      {isSupabaseConfigured
                        ? 'Supabase keys detected, but tables (leaderboard, active_sessions, game_control) are missing. Run supabase_setup.sql in Supabase SQL Editor for live cross-device sync.'
                        : 'Running in Local Mode (single browser only). Add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY and run supabase_setup.sql for cross-device sync.'}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    LOCAL FALLBACK ACTIVE
                  </span>
                </div>
              )}

              {/* PROJECTOR KPI STRIP */}
              <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="vision-glass rounded-[28px] p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-200/80">
                      Playing Now
                    </span>
                    <Users className="h-5 w-5 text-cyan-300" />
                  </div>
                  <div className="font-display mt-2 text-4xl font-bold tabular-nums text-white sm:text-5xl">
                    {playingCount}
                  </div>
                  <div className="mt-1 text-xs text-white/55">
                    Active squads in arena
                  </div>
                </div>

                <div className="vision-glass rounded-[28px] p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold uppercase tracking-widest text-emerald-200/80">
                      Submitted
                    </span>
                    <CheckCircle2 className="h-5 w-5 text-emerald-300" />
                  </div>
                  <div className="font-display mt-2 text-4xl font-bold tabular-nums text-white sm:text-5xl">
                    {Math.max(finishedCount, leaderboardEntries.length)}
                  </div>
                  <div className="mt-1 text-xs text-white/55">
                    Completed / finalized teams
                  </div>
                </div>

                <div className="vision-glass rounded-[28px] p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold uppercase tracking-widest text-amber-200/80">
                      Leading Score
                    </span>
                    <Trophy className="h-5 w-5 text-amber-300" />
                  </div>
                  <div className="font-display mt-2 text-4xl font-bold tabular-nums text-amber-300 sm:text-5xl">
                    {topScore.toLocaleString()}
                  </div>
                  <div className="mt-1 text-xs text-white/55">
                    Max possible: 6,750 PTS
                  </div>
                </div>

                <div
                  className={`vision-glass rounded-[28px] p-5 ${
                    globalControl?.isEnded
                      ? 'bg-gradient-to-br from-rose-500/20 via-white/[0.04] to-transparent'
                      : 'bg-gradient-to-br from-emerald-500/15 via-white/[0.04] to-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold uppercase tracking-widest text-white/75">
                      Match Status
                    </span>
                    <ShieldAlert
                      className={`h-5 w-5 ${
                        globalControl?.isEnded
                          ? 'text-rose-400'
                          : 'text-emerald-300'
                      }`}
                    />
                  </div>
                  <div
                    className={`font-display mt-2 text-2xl font-bold sm:text-3xl ${
                      globalControl?.isEnded
                        ? 'text-rose-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    {globalControl?.isEnded ? 'ENDED BY HOST' : 'LIVE ACTIVE'}
                  </div>
                  <div className="mt-2 text-xs text-white/60">
                    {globalControl?.isEnded
                      ? `Stopped at ${formatClockTime(globalControl?.endedAt)}`
                      : 'All teams receiving unique shuffled decks'}
                  </div>
                </div>
              </section>

              {/* TOP 3 PODIUM SPOTLIGHT (When Teams Are Active/Submitted) */}
              {topThree.length > 0 && (
                <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {topThree.map((team, idx) => {
                    const podiumColors = [
                      'border-amber-300/55 bg-gradient-to-br from-amber-400/20 via-white/[0.05] to-transparent',
                      'border-cyan-300/45 bg-gradient-to-br from-cyan-400/15 via-white/[0.04] to-transparent',
                      'border-rose-300/40 bg-gradient-to-br from-rose-400/15 via-white/[0.04] to-transparent',
                    ];
                    const badgeColors = [
                      'bg-amber-300 text-slate-950 shadow-[0_0_24px_rgba(252,211,77,0.7)]',
                      'bg-cyan-300 text-slate-950 shadow-[0_0_20px_rgba(103,232,249,0.55)]',
                      'bg-rose-300 text-slate-950 shadow-[0_0_20px_rgba(253,164,175,0.55)]',
                    ];
                    const isPlaying = team.status === 'playing';
                    return (
                      <div
                        key={team.id}
                        className={`vision-glass rounded-[28px] border p-5 ${podiumColors[idx]}`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-base font-bold ${badgeColors[idx]}`}
                            >
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="font-display truncate text-xl font-bold text-white">
                                {team.teamName}
                              </div>
                              <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-white/65">
                                <span>
                                  R{team.currentRound}/{team.totalRounds}
                                </span>
                                <span>•</span>
                                <span className="text-emerald-300">
                                  {team.correctCount} right
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="font-display text-2xl font-bold tabular-nums text-white">
                              {team.score.toLocaleString()}
                            </div>
                            <div className="font-mono text-[10px] text-cyan-200">
                              {formatDuration(computeLiveElapsed(team))}
                              {isPlaying ? ' • LIVE' : ''}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </section>
              )}

              {/* FULL-SCREEN LIVE TEAMS STANDINGS BOARD */}
              <section className="vision-glass flex min-h-0 flex-1 flex-col overflow-hidden rounded-[30px] p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-cyan-300" />
                    <h2 className="font-display text-lg font-bold tracking-wide text-white">
                      Live Team Standings ({allStandings.length})
                    </h2>
                  </div>
                  <span className="font-mono text-xs text-white/55">
                    Ranked by Total Points • Real-Time Updates
                  </span>
                </div>

                {allStandings.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center rounded-3xl border border-white/10 bg-white/[0.02] p-10 text-center">
                    <Trophy className="mb-3 h-10 w-10 text-amber-300/60" />
                    <div className="font-display text-xl font-bold text-white">
                      Waiting for Teams to Join
                    </div>
                    <p className="mt-1.5 max-w-md text-sm text-white/55">
                      As soon as teams sign in and start Round 1, their
                      progress, points, correct count, and live timer appear
                      here on the projector.
                    </p>
                  </div>
                ) : (
                  <div className="flex-1 overflow-auto rounded-2xl border border-white/10 bg-black/20">
                    <table className="w-full min-w-[680px] text-left">
                      <thead className="sticky top-0 z-10 border-b border-white/15 bg-[#120E24]/95 font-mono text-xs uppercase tracking-wider text-white/65 backdrop-blur-xl">
                        <tr>
                          <th className="px-5 py-3.5">Rank</th>
                          <th className="px-5 py-3.5">Team Name</th>
                          <th className="px-5 py-3.5">Status</th>
                          <th className="px-5 py-3.5">Progress</th>
                          <th className="px-5 py-3.5">Got Right</th>
                          <th className="px-5 py-3.5">Points</th>
                          <th className="px-5 py-3.5">Time</th>
                          <th className="px-5 py-3.5">Started</th>
                          <th className="px-5 py-3.5 text-right">Host Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.07] text-sm">
                        {allStandings.map((s, idx) => {
                          const isPlaying = s.status === 'playing';
                          const isLobby = s.status === 'lobby';
                          const isConfirmingReplay = confirmReplayId === s.id;
                          const isResetting = resettingId === s.id;
                          const pct = Math.min(
                            100,
                            Math.round(
                              (s.currentRound / Math.max(1, s.totalRounds)) * 100
                            )
                          );
                          return (
                            <tr
                              key={s.id}
                              className="hover:bg-white/[0.04] transition-colors"
                            >
                              <td className="px-5 py-3.5 font-display text-base font-bold text-white/75">
                                #{idx + 1}
                              </td>
                              <td className="px-5 py-3.5 font-display text-lg font-bold text-white">
                                {s.teamName}
                              </td>
                              <td className="px-5 py-3.5">
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-bold ${
                                    isPlaying
                                      ? 'border border-cyan-300/50 bg-cyan-400/15 text-cyan-200'
                                      : isLobby
                                        ? 'border border-amber-300/50 bg-amber-400/15 text-amber-200'
                                        : 'border border-emerald-300/50 bg-emerald-500/15 text-emerald-200'
                                  }`}
                                >
                                  {isPlaying && (
                                    <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-300" />
                                  )}
                                  {isPlaying
                                    ? 'PLAYING'
                                    : isLobby
                                      ? 'SIGNED IN'
                                      : 'FINISHED'}
                                </span>
                              </td>
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                  <span className="font-mono text-xs font-semibold text-white/85">
                                    {s.currentRound}/{s.totalRounds}
                                  </span>
                                  <div className="hidden h-2 w-28 overflow-hidden rounded-full bg-white/10 sm:block">
                                    <div
                                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-violet-400 to-rose-400 transition-all duration-300"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                              </td>
                              <td className="px-5 py-3.5 font-mono text-base font-bold text-emerald-300">
                                {s.correctCount}
                              </td>
                              <td className="px-5 py-3.5 font-display text-xl font-bold tabular-nums text-amber-300">
                                {s.score.toLocaleString()}
                              </td>
                              <td className="px-5 py-3.5 font-mono text-sm font-semibold text-cyan-200">
                                <span className="inline-flex items-center gap-1.5">
                                  <Clock className="h-3.5 w-3.5 text-cyan-300" />
                                  {formatDuration(computeLiveElapsed(s))}
                                </span>
                              </td>
                              <td className="px-5 py-3.5 font-mono text-xs text-white/55">
                                {formatClockTime(s.startedAt)}
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                <button
                                  type="button"
                                  disabled={isResetting}
                                  onClick={() => handleGrantReplay(s)}
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[11px] font-bold active:scale-95 transition-all disabled:opacity-50 ${
                                    isConfirmingReplay
                                      ? 'border-amber-300 bg-amber-400 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.55)]'
                                      : 'border-white/20 bg-white/[0.06] text-white/80 hover:border-amber-300/60 hover:text-amber-200'
                                  }`}
                                  title="Delete previous score/session and allow this team to sign in and play again"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  <span>
                                    {isResetting
                                      ? 'Resetting...'
                                      : isConfirmingReplay
                                        ? 'Delete & Unlock?'
                                        : 'Give Replay'}
                                  </span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
