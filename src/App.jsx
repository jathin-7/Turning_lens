import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import AmbientBackdrop from './components/AmbientBackdrop';
import IntroSequence from './components/IntroSequence';
import HeroLandingView from './components/HeroLandingView';
import SetupModal from './components/SetupModal';
import RulesBriefingModal from './components/RulesBriefingModal';
import LeaderboardDrawer from './components/LeaderboardDrawer';
import ForensicArenaView from './components/ForensicArenaView';
import MissionDebriefModal from './components/MissionDebriefModal';
import { roundsData as initialRoundsData } from './data/roundsData';
import {
  fetchLeaderboard,
  loadLocalLeaderboard,
  submitLeaderboardEntry,
  subscribeLeaderboard,
} from './utils/leaderboardService';
import soundEngine from './utils/soundEngine';

const BASE_CORRECT_POINTS = 100;
const STREAK_BONUS_STEP = 25;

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
  const [devMode, setDevMode] = useState(() => {
    if (!isDevBuild || typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('dev') === 'true';
  });

  const [screen, setScreen] = useState('hero'); // 'hero' | 'arena' | 'debrief'
  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (
      isDevBuild &&
      new URLSearchParams(window.location.search).get('dev') === 'true'
    ) {
      return false;
    }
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
  const [leaderboardEntries, setLeaderboardEntries] = useState(
    loadLocalLeaderboard
  );
  const [leaderboardSource, setLeaderboardSource] = useState('local');
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  // Active Match State
  const [mode, setMode] = useState('versus'); // 'versus' | 'coop'
  const [totalRounds, setTotalRounds] = useState(initialRoundsData.length);
  const [players, setPlayers] = useState([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [turnIndex, setTurnIndex] = useState(0);
  const [phase, setPhase] = useState('inspect'); // 'inspect' | 'reveal'
  const [pendingSubmissions, setPendingSubmissions] = useState([]);
  const [roundResults, setRoundResults] = useState([]);
  const [squadScore, setSquadScore] = useState(0);
  const [squadStreak, setSquadStreak] = useState(0);
  const [savedThisMatch, setSavedThisMatch] = useState(false);

  const currentRound = rounds[roundIndex % rounds.length] || rounds[0];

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
    const unsubscribe = subscribeLeaderboard(() => {
      refreshLeaderboard();
    });
    return () => unsubscribe();
  }, [refreshLeaderboard]);

  useEffect(() => {
    if (leaderboardOpen) {
      refreshLeaderboard();
    }
  }, [leaderboardOpen, refreshLeaderboard]);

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
    setMode(pendingConfig.mode);
    setTotalRounds(Math.min(pendingConfig.totalRounds, rounds.length));
    setPlayers(pendingConfig.players);
    setRoundIndex(0);
    setTurnIndex(0);
    setPhase('inspect');
    setPendingSubmissions([]);
    setRoundResults([]);
    setSquadScore(0);
    setSquadStreak(0);
    setSavedThisMatch(false);
    setRulesOpen(false);
    setPendingConfig(null);
    setScreen('arena');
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

      if (mode === 'coop') {
        const leadResult = evaluated[0];
        const nextStreak = leadResult?.isCorrect ? squadStreak + 1 : 0;
        const streakBonus =
          leadResult?.isCorrect && nextStreak > 1
            ? (nextStreak - 1) * STREAK_BONUS_STEP
            : 0;
        const finalDelta = (leadResult?.delta || 0) + streakBonus;

        evaluated[0] = { ...leadResult, delta: finalDelta };
        setSquadStreak(nextStreak);
        setSquadScore((prev) => prev + finalDelta);
      }

      setPlayers((prevPlayers) =>
        prevPlayers.map((p) => {
          const match = evaluated.find((e) => e.playerId === p.id);
          if (!match) return p;
          return {
            ...p,
            score: Math.max(0, p.score + match.delta),
            streak: match.isCorrect ? p.streak + 1 : 0,
            correctCount: p.correctCount + (match.isCorrect ? 1 : 0),
            totalAnswered: p.totalAnswered + 1,
          };
        })
      );

      setRoundResults(evaluated);
      setPhase('reveal');

      const anySuccess = evaluated.some((e) => e.isCorrect);
      soundEngine.playRevealChord(anySuccess);
    },
    [currentRound.isSynthetic, mode, squadStreak]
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

      if (mode === 'coop' || turnIndex + 1 >= players.length) {
        setPendingSubmissions([]);
        finalizeRoundReveal(nextSubmissions);
      } else {
        setPendingSubmissions(nextSubmissions);
        setTurnIndex((prev) => prev + 1);
      }
    },
    [
      phase,
      players,
      turnIndex,
      pendingSubmissions,
      mode,
      finalizeRoundReveal,
    ]
  );

  const handleLockInVerdict = (verdict) => {
    submitTurn(verdict);
  };

  const handleTimeoutTurn = useCallback(() => {
    soundEngine.playLockInThud();
    submitTurn('timeout');
  }, [submitTurn]);

  const persistMatchToLeaderboard = useCallback(async () => {
    if (savedThisMatch || players.length === 0) return;
    setSavedThisMatch(true);
    const sorted = [...players].sort((a, b) => b.score - a.score);
    const topPlayer = sorted[0];
    const totalAnswered = players.reduce((acc, p) => acc + p.totalAnswered, 0);
    const totalCorrect = players.reduce((acc, p) => acc + p.correctCount, 0);
    const accuracy =
      totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

    const payload = {
      callsign:
        mode === 'coop'
          ? players[0]?.name || 'CLUB SQUAD'
          : topPlayer?.name || 'DETECTIVE',
      mode: mode === 'coop' ? 'Squad Co-Op' : `Versus (${players.length}P)`,
      score: mode === 'coop' ? squadScore : topPlayer?.score || 0,
      accuracy,
      streak: Math.max(
        mode === 'coop' ? squadStreak : 0,
        ...players.map((p) => p.streak),
        1
      ),
      tierCleared: currentRound?.tier || 'Tier 1: Obvious Glitches',
    };

    const { entries, source } = await submitLeaderboardEntry(payload);
    setLeaderboardEntries(entries);
    setLeaderboardSource(source);
  }, [
    savedThisMatch,
    players,
    mode,
    squadScore,
    squadStreak,
    currentRound?.tier,
  ]);

  const handleNextRound = () => {
    if (roundIndex + 1 >= totalRounds) {
      persistMatchToLeaderboard();
      setScreen('debrief');
      return;
    }
    const nextRound = roundIndex + 1;
    setRoundIndex(nextRound);
    setTurnIndex(mode === 'coop' ? nextRound % players.length : 0);
    setPhase('inspect');
    setPendingSubmissions([]);
    setRoundResults([]);
  };

  // Dev Editor handlers
  const handleUpdateRound = (roundId, patch) => {
    setRounds((prev) =>
      prev.map((r) => (r.id === roundId ? { ...r, ...patch } : r))
    );
  };

  const handleAddDevBeacon = (roundId, { x, y }) => {
    setRounds((prev) =>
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
      })
    );
  };

  const handleRemoveDevBeacon = (roundId, beaconIdx) => {
    setRounds((prev) =>
      prev.map((r) => {
        if (r.id !== roundId) return r;
        return {
          ...r,
          beacons: r.beacons.filter((_, idx) => idx !== beaconIdx),
        };
      })
    );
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
          totalRoundsPlayed={totalRounds}
          isSavedToLeaderboard={savedThisMatch}
          leaderboardSource={leaderboardSource}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onReplay={() => {
            setScreen('hero');
            setSetupOpen(true);
          }}
          onExitHome={() => setScreen('hero')}
        />
      )}

      <SetupModal
        isOpen={setupOpen}
        onClose={() => setSetupOpen(false)}
        onLaunch={handleProceedToRules}
        maxRounds={rounds.length}
      />

      <RulesBriefingModal
        isOpen={rulesOpen}
        config={pendingConfig}
        onBack={() => {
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
    </div>
  );
}
