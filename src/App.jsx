import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import AmbientBackdrop from './components/AmbientBackdrop';
import IntroSequence from './components/IntroSequence';
import HeroLandingView from './components/HeroLandingView';
import SetupModal from './components/SetupModal';
import RulesBriefingModal from './components/RulesBriefingModal';
import LeaderboardDrawer from './components/LeaderboardDrawer';
import AdminPortal from './components/AdminPortal';
import ForensicArenaView from './components/ForensicArenaView';
import MissionDebriefModal from './components/MissionDebriefModal';
import {
  roundsData as initialRoundsData,
  TIER_CONFIG,
} from './data/roundsData';
import {
  fetchGameControl,
  fetchLeaderboard,
  loadLocalLeaderboard,
  releaseLobbySession,
  submitLeaderboardEntry,
  subscribeGameControl,
  subscribeLeaderboard,
  upsertActiveSession,
} from './utils/leaderboardService';
import { preloadImageBatch } from './utils/imagePreloader';
import soundEngine from './utils/soundEngine';

const BASE_CORRECT_POINTS = 100;
const STREAK_BONUS_STEP = 25;
const MATCH_ROUND_LIMIT = 20;

const TIER_TIME_LIMITS = {
  1: 25,
  2: 21,
  3: 18,
  4: 15,
  5: 12,
};

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Builds a unique 20-round shuffled deck per team:
 * - Guarantees ALL hard/confusing (`isHard: true`) images are always included.
 * - Randomly samples the remaining slots from the standard image pool.
 * - Places hard/confusing images across Rounds 7–20 under tighter timers.
 */
function buildShuffledDeckForMatch(sourceRounds, targetCount = MATCH_ROUND_LIMIT) {
  const count = Math.min(targetCount, sourceRounds.length);
  const hardPool = shuffleInPlace(sourceRounds.filter((r) => r.isHard));
  const standardPool = shuffleInPlace(sourceRounds.filter((r) => !r.isHard));

  const mustIncludeHard = hardPool.slice(0, count);
  const remainingNeeded = Math.max(0, count - mustIncludeHard.length);
  const pickedStandard = standardPool.slice(0, remainingNeeded);

  // Warmup slots (first ~6 rounds) from standard pool, rest mixed with ALL hard images
  const warmupCount = Math.min(6, Math.max(0, pickedStandard.length - 2));
  const warmupSlice = pickedStandard.slice(0, warmupCount);
  const gauntletSlice = shuffleInPlace([
    ...pickedStandard.slice(warmupCount),
    ...mustIncludeHard,
  ]);

  const ordered = [...warmupSlice, ...gauntletSlice].slice(0, count);

  return ordered.map((item, idx) => {
    const tierNum = Math.min(5, Math.floor((idx * 5) / Math.max(1, count)) + 1);
    return {
      ...item,
      tier: TIER_CONFIG[tierNum]?.label || item.tier,
      timeLimit: TIER_TIME_LIMITS[tierNum] || item.timeLimit || 20,
    };
  });
}

function createSessionUuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function serializeRoundsDataModule(rounds) {
  const entries = rounds
    .map((r) => {
      const beaconsStr = r.beacons
        .map((b) => `{ x: ${b.x}, y: ${b.y}, label: ${JSON.stringify(b.label)} }`)
        .join(', ');
      return `  {
    id: ${r.id},
    tier: ${JSON.stringify(r.tier)},
    imageUrl: ${JSON.stringify(r.imageUrl)},
    isSynthetic: ${r.isSynthetic},
    isHard: ${Boolean(r.isHard)},
    timeLimit: ${r.timeLimit},
    title: ${JSON.stringify(r.title)},
    explanation: ${JSON.stringify(r.explanation)},
    beacons: [${beaconsStr}],
  }`;
    })
    .join(',\n');

  return `export const TIER_CONFIG = {
  1: { label: 'Tier 1: Obvious Glitches', accent: '#0EA5E9' },
  2: { label: 'Tier 2: Lighting & Texture Flaws', accent: '#38BDF8' },
  3: { label: 'Tier 3: Background & Reflection Traps', accent: '#A855F7' },
  4: { label: 'Tier 4: Hyper-Real Synthetic', accent: '#F59E0B' },
  5: { label: 'Tier 5: Turing Nightmare', accent: '#F43F5E' },
};

export const roundsData = [
${entries}
];

export default roundsData;
`;
}

export default function App() {
  const isDevBuild = import.meta.env.DEV;
  const [rounds, setRounds] = useState(initialRoundsData);
  const [matchDeck, setMatchDeck] = useState(initialRoundsData);
  const [devMode, setDevMode] = useState(() => {
    if (!isDevBuild || typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('dev') === 'true';
  });

  const [screen, setScreen] = useState('hero'); // 'hero' | 'arena' | 'debrief'
  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') === 'true') return false;
    if (isDevBuild && params.get('dev') === 'true') return false;
    try {
      return sessionStorage.getItem('turing_lens_intro_seen') !== 'true';
    } catch {
      return true;
    }
  });
  const [introAutoStart, setIntroAutoStart] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [pendingConfig, setPendingConfig] = useState(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('admin') === 'true';
  });

  const [leaderboardEntries, setLeaderboardEntries] = useState(
    loadLocalLeaderboard
  );
  const [leaderboardSource, setLeaderboardSource] = useState('local');
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [globalControl, setGlobalControl] = useState({
    isEnded: false,
    endedAt: null,
  });
  const [isMuted, setIsMuted] = useState(false);

  // Active Match State
  const [mode, setMode] = useState('coop');
  const [totalRounds, setTotalRounds] = useState(
    Math.min(MATCH_ROUND_LIMIT, initialRoundsData.length)
  );
  const [players, setPlayers] = useState([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [turnIndex, setTurnIndex] = useState(0);
  const [phase, setPhase] = useState('inspect'); // 'inspect' | 'reveal'
  const [pendingSubmissions, setPendingSubmissions] = useState([]);
  const [roundResults, setRoundResults] = useState([]);
  const [squadScore, setSquadScore] = useState(0);
  const [squadStreak, setSquadStreak] = useState(0);
  const [savedThisMatch, setSavedThisMatch] = useState(false);
  const [endedByHost, setEndedByHost] = useState(false);
  const [matchElapsedSeconds, setMatchElapsedSeconds] = useState(0);

  const sessionIdRef = useRef(null);
  const sessionStartedAtRef = useRef(null);

  const activeDeck = matchDeck.length > 0 ? matchDeck : rounds;
  const currentRound =
    activeDeck[roundIndex % activeDeck.length] || activeDeck[0];

  // Global Ctrl+Shift+D shortcut to toggle Dev Mode in local dev builds only
  useEffect(() => {
    if (!isDevBuild) return undefined;
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setDevMode((prev) => {
          const next = !prev;
          soundEngine.playSelectBlip(next ? 2 : -1);
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDevBuild]);

  const refreshLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    const { entries, source } = await fetchLeaderboard();
    setLeaderboardEntries(entries);
    setLeaderboardSource(source);
    setLeaderboardLoading(false);
  }, []);

  useEffect(() => {
    refreshLeaderboard();
    fetchGameControl().then((ctrl) => setGlobalControl(ctrl));

    const unsubLb = subscribeLeaderboard(() => refreshLeaderboard());
    const unsubCtrl = subscribeGameControl((ctrl) => setGlobalControl(ctrl));
    const ctrlPoll = setInterval(() => {
      fetchGameControl().then((ctrl) => setGlobalControl(ctrl));
    }, 5000);

    return () => {
      unsubLb();
      unsubCtrl();
      clearInterval(ctrlPoll);
    };
  }, [refreshLeaderboard]);

  useEffect(() => {
    if (leaderboardOpen) {
      refreshLeaderboard();
    }
  }, [leaderboardOpen, refreshLeaderboard]);

  // Warm up browser cache + decoded bitmaps while teams register or read rules
  useEffect(() => {
    if (!setupOpen && !rulesOpen && showIntro) return;
    if (adminOpen) return;
    preloadImageBatch(
      rounds.map((r) => r.imageUrl),
      4
    );
  }, [setupOpen, rulesOpen, showIntro, adminOpen, rounds]);

  // Priority-preload upcoming match rounds whenever round advances
  useEffect(() => {
    if (screen !== 'arena' || activeDeck.length === 0) return;
    const upcoming = activeDeck
      .slice(roundIndex, roundIndex + 5)
      .map((r) => r.imageUrl);
    const rest = activeDeck.slice(roundIndex + 5).map((r) => r.imageUrl);
    preloadImageBatch(upcoming, 3).then(() => preloadImageBatch(rest, 3));
  }, [screen, activeDeck, roundIndex]);

  const getElapsedSecondsNow = useCallback(() => {
    if (!sessionStartedAtRef.current) return 0;
    return Math.max(
      0,
      Math.floor(
        (Date.now() - new Date(sessionStartedAtRef.current).getTime()) / 1000
      )
    );
  }, []);

  const persistMatchToLeaderboard = useCallback(
    async (overrides = {}) => {
      if (savedThisMatch || players.length === 0) return;
      setSavedThisMatch(true);

      const finalScore =
        overrides.score !== undefined ? overrides.score : squadScore;
      const finalPlayers = overrides.players || players;
      const finalElapsed =
        overrides.elapsedSeconds !== undefined
          ? overrides.elapsedSeconds
          : getElapsedSecondsNow();
      setMatchElapsedSeconds(finalElapsed);

      const totalAnswered = finalPlayers.reduce(
        (acc, p) => acc + p.totalAnswered,
        0
      );
      const totalCorrect = finalPlayers.reduce(
        (acc, p) => acc + p.correctCount,
        0
      );
      const accuracy =
        totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

      const teamName = finalPlayers[0]?.name || 'CLUB SQUAD';
      const payload = {
        callsign: teamName,
        mode: 'Squad Co-Op',
        score: finalScore,
        accuracy,
        streak: Math.max(squadStreak, ...finalPlayers.map((p) => p.streak), 0),
        tierCleared: currentRound?.tier || 'Tier 1: Obvious Glitches',
        elapsedSeconds: finalElapsed,
      };

      if (sessionIdRef.current) {
        upsertActiveSession({
          id: sessionIdRef.current,
          teamName,
          currentRound: Math.min(totalRounds, roundIndex + 1),
          totalRounds,
          score: finalScore,
          correctCount: totalCorrect,
          streak: Math.max(squadStreak, 0),
          status: 'finished',
          elapsedSeconds: finalElapsed,
          startedAt: sessionStartedAtRef.current,
        });
      }

      const { entries, source } = await submitLeaderboardEntry(payload);
      setLeaderboardEntries(entries);
      setLeaderboardSource(source);
    },
    [
      savedThisMatch,
      players,
      squadScore,
      squadStreak,
      currentRound?.tier,
      totalRounds,
      roundIndex,
      getElapsedSecondsNow,
    ]
  );

  // If the Host ends the game globally, immediately stop & auto-submit active teams
  useEffect(() => {
    if (!globalControl?.isEnded) return;
    if (rulesOpen) {
      releaseLobbySession(pendingConfig?.sessionId);
      setRulesOpen(false);
      setPendingConfig(null);
    }
    if (setupOpen) {
      setSetupOpen(false);
    }
    if (screen === 'arena') {
      const elapsed = getElapsedSecondsNow();
      setEndedByHost(true);
      soundEngine.playLockInThud();
      persistMatchToLeaderboard({ elapsedSeconds: elapsed });
      setScreen('debrief');
    }
  }, [
    globalControl?.isEnded,
    screen,
    rulesOpen,
    setupOpen,
    getElapsedSecondsNow,
    persistMatchToLeaderboard,
  ]);

  const handleToggleMute = () => {
    const next = !isMuted;
    soundEngine.setMuted(next);
    setIsMuted(next);
    if (!next) {
      soundEngine.unlock();
      soundEngine.playSelectBlip(1);
    }
  };

  const handleProceedToRules = (config) => {
    setPendingConfig(config);
    setSetupOpen(false);
    setRulesOpen(true);
  };

  const handleConfirmStartMatch = () => {
    if (!pendingConfig) return;
    if (globalControl?.isEnded) {
      setRulesOpen(false);
      return;
    }

    const shuffled = buildShuffledDeckForMatch(rounds, MATCH_ROUND_LIMIT);
    const sid = pendingConfig.sessionId || createSessionUuid();
    const startedIso = new Date().toISOString();

    sessionIdRef.current = sid;
    sessionStartedAtRef.current = startedIso;

    setMatchDeck(shuffled);
    setMode(pendingConfig.mode);
    setTotalRounds(shuffled.length);
    setPlayers(pendingConfig.players);
    setRoundIndex(0);
    setTurnIndex(0);
    setPhase('inspect');
    setPendingSubmissions([]);
    setRoundResults([]);
    setSquadScore(0);
    setSquadStreak(0);
    setSavedThisMatch(false);
    setEndedByHost(false);
    setMatchElapsedSeconds(0);
    setRulesOpen(false);
    setPendingConfig(null);
    setScreen('arena');

    upsertActiveSession({
      id: sid,
      teamName: pendingConfig.players[0]?.name || 'CLUB SQUAD',
      currentRound: 1,
      totalRounds: shuffled.length,
      score: 0,
      correctCount: 0,
      streak: 0,
      status: 'playing',
      elapsedSeconds: 0,
      startedAt: startedIso,
    });
  };

  const finalizeRoundReveal = useCallback(
    (submissions) => {
      const truth = currentRound.isSynthetic ? 'synthetic' : 'authentic';

      const evaluated = submissions.map((sub) => {
        const isCorrect = sub.choice === truth;
        const delta = isCorrect ? BASE_CORRECT_POINTS : 0;
        return {
          ...sub,
          isCorrect,
          delta,
        };
      });

      const leadResult = evaluated[0];
      const nextStreak = leadResult?.isCorrect ? squadStreak + 1 : 0;
      const streakBonus =
        leadResult?.isCorrect && nextStreak > 1
          ? (nextStreak - 1) * STREAK_BONUS_STEP
          : 0;
      const finalDelta = (leadResult?.delta || 0) + streakBonus;

      evaluated[0] = { ...leadResult, delta: finalDelta };
      const nextSquadScore = squadScore + finalDelta;
      setSquadStreak(nextStreak);
      setSquadScore(nextSquadScore);

      const updatedPlayers = players.map((p) => {
        const match = evaluated.find((e) => e.playerId === p.id);
        if (!match) return p;
        return {
          ...p,
          score: Math.max(0, p.score + match.delta),
          streak: match.isCorrect ? p.streak + 1 : 0,
          correctCount: p.correctCount + (match.isCorrect ? 1 : 0),
          totalAnswered: p.totalAnswered + 1,
        };
      });
      setPlayers(updatedPlayers);

      if (sessionIdRef.current) {
        const teamPlayer = updatedPlayers[0];
        upsertActiveSession({
          id: sessionIdRef.current,
          teamName: teamPlayer?.name || 'CLUB SQUAD',
          currentRound: roundIndex + 1,
          totalRounds,
          score: nextSquadScore,
          correctCount: teamPlayer?.correctCount || 0,
          streak: nextStreak,
          status: 'playing',
          elapsedSeconds: getElapsedSecondsNow(),
          startedAt: sessionStartedAtRef.current,
        });
      }

      setRoundResults(evaluated);
      setPhase('reveal');

      const anySuccess = evaluated.some((e) => e.isCorrect);
      soundEngine.playRevealChord(anySuccess);
    },
    [
      currentRound.isSynthetic,
      squadStreak,
      squadScore,
      players,
      roundIndex,
      totalRounds,
      getElapsedSecondsNow,
    ]
  );

  const submitTurn = useCallback(
    (choice) => {
      if (phase !== 'inspect') return;
      const activePlayer = players[turnIndex];
      if (!activePlayer) return;

      const entry = {
        playerId: activePlayer.id,
        playerName: activePlayer.name,
        choice,
      };

      const nextSubmissions = [...pendingSubmissions, entry];
      setPendingSubmissions([]);
      finalizeRoundReveal(nextSubmissions);
    },
    [phase, players, turnIndex, pendingSubmissions, finalizeRoundReveal]
  );

  const handleLockInVerdict = (verdict) => {
    submitTurn(verdict);
  };

  const handleTimeoutTurn = useCallback(() => {
    soundEngine.playLockInThud();
    submitTurn('timeout');
  }, [submitTurn]);

  const handleNextRound = () => {
    if (roundIndex + 1 >= totalRounds) {
      persistMatchToLeaderboard();
      setScreen('debrief');
      return;
    }
    const nextRound = roundIndex + 1;
    setRoundIndex(nextRound);
    setTurnIndex(0);
    setPhase('inspect');
    setPendingSubmissions([]);
    setRoundResults([]);

    if (sessionIdRef.current) {
      const teamPlayer = players[0];
      upsertActiveSession({
        id: sessionIdRef.current,
        teamName: teamPlayer?.name || 'CLUB SQUAD',
        currentRound: nextRound + 1,
        totalRounds,
        score: squadScore,
        correctCount: teamPlayer?.correctCount || 0,
        streak: squadStreak,
        status: 'playing',
        elapsedSeconds: getElapsedSecondsNow(),
        startedAt: sessionStartedAtRef.current,
      });
    }
  };

  // Dev Editor handlers (local dev builds only)
  const handleUpdateRound = (roundId, patch) => {
    setRounds((prev) =>
      prev.map((r) => (r.id === roundId ? { ...r, ...patch } : r))
    );
    setMatchDeck((prev) =>
      prev.map((r) => (r.id === roundId ? { ...r, ...patch } : r))
    );
  };

  const handleAddDevBeacon = (roundId, { x, y }) => {
    const updater = (prev) =>
      prev.map((r) => {
        if (r.id !== roundId) return r;
        const isStarter =
          r.beacons.length === 1 &&
          r.beacons[0].x === 50 &&
          r.beacons[0].y === 50 &&
          (r.beacons[0].label === 'Key Flaw' ||
            r.beacons[0].label === 'Real Detail');
        const newBeacon = {
          x,
          y,
          label: r.isSynthetic ? 'Flaw' : 'Detail',
        };
        return {
          ...r,
          beacons: isStarter ? [newBeacon] : [...r.beacons, newBeacon],
        };
      });
    setRounds(updater);
    setMatchDeck(updater);
  };

  const handleRemoveDevBeacon = (roundId, beaconIdx) => {
    const updater = (prev) =>
      prev.map((r) => {
        if (r.id !== roundId) return r;
        return {
          ...r,
          beacons: r.beacons.filter((_, idx) => idx !== beaconIdx),
        };
      });
    setRounds(updater);
    setMatchDeck(updater);
  };

  const handleDevJumpRound = (targetIdx) => {
    const clamped = Math.max(0, Math.min(totalRounds - 1, targetIdx));
    setRoundIndex(clamped);
    setTurnIndex(0);
    setPhase('inspect');
    setPendingSubmissions([]);
    setRoundResults([]);
  };

  const handleCopyRoundsData = async () => {
    const code = serializeRoundsDataModule(rounds);
    try {
      await navigator.clipboard.writeText(code);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <div className="relative min-h-screen bg-[#0B0914] text-slate-100">
      <AmbientBackdrop />

      {screen === 'hero' && (
        <HeroLandingView
          onOpenSetup={() => setSetupOpen(true)}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onOpenAdmin={() => setAdminOpen(true)}
          onReplayIntro={() => {
            setIntroAutoStart(true);
            setShowIntro(true);
          }}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
        />
      )}

      <AnimatePresence>
        {showIntro && (
          <IntroSequence
            key={introAutoStart ? 'intro-replay' : 'intro-initial'}
            autoStart={introAutoStart}
            onComplete={() => setShowIntro(false)}
          />
        )}
      </AnimatePresence>

      {(screen === 'arena' || screen === 'debrief') && (
        <ForensicArenaView
          roundItem={currentRound}
          roundIndex={roundIndex}
          totalRounds={totalRounds}
          mode={mode}
          players={players}
          squadScore={squadScore}
          squadStreak={squadStreak}
          turnIndex={turnIndex}
          phase={phase}
          onLockInVerdict={handleLockInVerdict}
          onTimeoutTurn={handleTimeoutTurn}
          roundResults={roundResults}
          onNextRound={handleNextRound}
          onAbortToHome={() => setScreen('hero')}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          devMode={devMode}
          canToggleDev={isDevBuild}
          onToggleDevMode={() => {
            if (isDevBuild) setDevMode((prev) => !prev);
          }}
          onUpdateRound={handleUpdateRound}
          onAddDevBeacon={handleAddDevBeacon}
          onRemoveDevBeacon={handleRemoveDevBeacon}
          onDevJumpRound={handleDevJumpRound}
          onCopyRoundsData={handleCopyRoundsData}
        />
      )}

      {screen === 'debrief' && (
        <MissionDebriefModal
          mode={mode}
          players={players}
          squadScore={squadScore}
          totalRoundsPlayed={endedByHost ? Math.min(totalRounds, roundIndex + (phase === 'reveal' ? 1 : 0)) : totalRounds}
          elapsedSeconds={matchElapsedSeconds}
          endedByHost={endedByHost}
          isSavedToLeaderboard={savedThisMatch}
          leaderboardSource={leaderboardSource}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onExitHome={() => setScreen('hero')}
        />
      )}

      <SetupModal
        isOpen={setupOpen}
        onClose={() => setSetupOpen(false)}
        onLaunch={handleProceedToRules}
        maxRounds={Math.min(MATCH_ROUND_LIMIT, rounds.length)}
        globalEnded={Boolean(globalControl?.isEnded)}
      />

      <RulesBriefingModal
        isOpen={rulesOpen}
        config={pendingConfig}
        onBack={() => {
          releaseLobbySession(pendingConfig?.sessionId);
          setPendingConfig(null);
          setRulesOpen(false);
          setSetupOpen(true);
        }}
        onConfirmStart={handleConfirmStartMatch}
      />

      <LeaderboardDrawer
        isOpen={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        entries={leaderboardEntries}
        source={leaderboardSource}
        isLoading={leaderboardLoading}
        onRefresh={refreshLeaderboard}
      />

      <AdminPortal
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
        leaderboardEntries={leaderboardEntries}
        onRefreshLeaderboard={refreshLeaderboard}
        globalControl={globalControl}
        onControlUpdated={setGlobalControl}
      />
    </div>
  );
}
