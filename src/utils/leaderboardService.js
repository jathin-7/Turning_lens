import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

export const LEADERBOARD_STORAGE_KEY = 'turing_lens_leaderboard';
export const SESSIONS_STORAGE_KEY = 'turing_lens_active_sessions';
export const CONTROL_STORAGE_KEY = 'turing_lens_game_control';

/**
 * Generates a deterministic UUID from a CSV Team ID (e.g. "T001") so
 * Postgres primary-key uniqueness on `active_sessions.id` atomically prevents
 * two devices from claiming the same team at once.
 */
export function teamIdToSessionUuid(teamId = '') {
  const clean = String(teamId || '').trim().toUpperCase();
  const digits = clean.replace(/[^0-9]/g, '');
  if (digits) {
    return `00000000-0000-4000-8000-${digits.padStart(12, '0').slice(-12)}`;
  }
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return `00000000-0000-4000-8000-${hash.toString(16).padStart(12, '0').slice(-12)}`;
}

const LEGACY_MOCK_IDS = new Set([
  'lb-1',
  'lb-2',
  'lb-3',
  'lb-4',
  'lb-5',
  'lb-6',
  'lb-7',
]);

function sortEntries(list) {
  return [...list]
    .sort((a, b) => {
      const scoreDiff = (b.score || 0) - (a.score || 0);
      if (scoreDiff !== 0) return scoreDiff;
      return (a.elapsedSeconds || 0) - (b.elapsedSeconds || 0);
    })
    .slice(0, 100);
}

export function formatDuration(totalSeconds = 0) {
  const s = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export function formatClockTime(isoString) {
  if (!isoString) return '--:--';
  try {
    return new Date(isoString).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '--:--';
  }
}

export function loadLocalLeaderboard() {
  try {
    const raw = localStorage.getItem(LEADERBOARD_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const cleaned = parsed.filter((item) => !LEGACY_MOCK_IDS.has(item?.id));
      if (cleaned.length !== parsed.length) {
        saveLocalLeaderboard(cleaned);
      }
      return sortEntries(cleaned);
    }
  } catch {
    // Ignore storage error
  }
  return [];
}

export function saveLocalLeaderboard(entries) {
  try {
    localStorage.setItem(
      LEADERBOARD_STORAGE_KEY,
      JSON.stringify(sortEntries(entries))
    );
  } catch {
    // Ignore storage quota error
  }
}

function mapRowFromDb(row) {
  return {
    id: row.id,
    callsign: row.callsign,
    mode: row.mode || 'Squad Co-Op',
    score: Number(row.score) || 0,
    accuracy: Number(row.accuracy) || 0,
    streak: Number(row.streak) || 0,
    tierCleared: row.tier_cleared || 'Tier 1: Obvious Glitches',
    elapsedSeconds: Number(row.elapsed_seconds) || 0,
    verified: Boolean(row.verified),
    createdAt: row.created_at,
  };
}

export async function fetchLeaderboard() {
  const localFallback = loadLocalLeaderboard();
  if (!isSupabaseConfigured || !supabase) {
    return { entries: localFallback, source: 'local' };
  }

  try {
    const { data, error } = await supabase
      .from('leaderboard')
      .select(
        'id, callsign, mode, score, accuracy, streak, tier_cleared, elapsed_seconds, verified, created_at'
      )
      .order('score', { ascending: false })
      .order('elapsed_seconds', { ascending: true })
      .order('created_at', { ascending: true })
      .limit(100);

    if (error || !Array.isArray(data)) {
      return { entries: localFallback, source: 'local' };
    }

    return {
      entries: data.map(mapRowFromDb),
      source: 'supabase',
    };
  } catch {
    return { entries: localFallback, source: 'local' };
  }
}

export async function submitLeaderboardEntry(entry) {
  const nowIso = new Date().toISOString();
  const localEntry = {
    id: `lb-local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    callsign: entry.callsign,
    mode: entry.mode || 'Squad Co-Op',
    score: entry.score,
    accuracy: entry.accuracy,
    streak: entry.streak,
    tierCleared: entry.tierCleared,
    elapsedSeconds: Math.max(0, Math.round(Number(entry.elapsedSeconds) || 0)),
    verified: true,
    createdAt: nowIso,
  };

  const updatedLocal = sortEntries([localEntry, ...loadLocalLeaderboard()]);
  saveLocalLeaderboard(updatedLocal);

  if (!isSupabaseConfigured || !supabase) {
    return { entry: localEntry, entries: updatedLocal, source: 'local' };
  }

  try {
    const { data, error } = await supabase
      .from('leaderboard')
      .insert({
        callsign: String(entry.callsign || 'CLUB SQUAD').slice(0, 40),
        mode: entry.mode || 'Squad Co-Op',
        score: Math.max(0, Math.round(Number(entry.score) || 0)),
        accuracy: Math.max(
          0,
          Math.min(100, Math.round(Number(entry.accuracy) || 0))
        ),
        streak: Math.max(0, Math.round(Number(entry.streak) || 0)),
        tier_cleared: entry.tierCleared || 'Tier 1: Obvious Glitches',
        elapsed_seconds: Math.max(
          0,
          Math.round(Number(entry.elapsedSeconds) || 0)
        ),
        verified: true,
      })
      .select(
        'id, callsign, mode, score, accuracy, streak, tier_cleared, elapsed_seconds, verified, created_at'
      )
      .single();

    if (error || !data) {
      return { entry: localEntry, entries: updatedLocal, source: 'local' };
    }

    const inserted = mapRowFromDb(data);
    const { entries } = await fetchLeaderboard();
    return { entry: inserted, entries, source: 'supabase' };
  } catch {
    return { entry: localEntry, entries: updatedLocal, source: 'local' };
  }
}

export async function clearAllLeaderboard() {
  saveLocalLeaderboard([]);
  if (!isSupabaseConfigured || !supabase) return true;
  try {
    await supabase
      .from('leaderboard')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    return true;
  } catch {
    return false;
  }
}

export function subscribeLeaderboard(onRefresh) {
  if (!isSupabaseConfigured || !supabase) return () => {};

  const channel = supabase
    .channel('public-leaderboard-live')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'leaderboard' },
      () => onRefresh()
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

// ============================================================================
// ACTIVE TEAM SESSIONS (ADMIN PORTAL LIVE TRACKING)
// ============================================================================

function loadLocalSessions() {
  try {
    const raw = localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalSessions(list) {
  try {
    localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    // Ignore storage error
  }
}

function mapSessionFromDb(row) {
  return {
    id: row.id,
    teamName: row.team_name,
    currentRound: Number(row.current_round) || 1,
    totalRounds: Number(row.total_rounds) || 20,
    score: Number(row.score) || 0,
    correctCount: Number(row.correct_count) || 0,
    streak: Number(row.streak) || 0,
    status: row.status || 'playing',
    elapsedSeconds: Number(row.elapsed_seconds) || 0,
    startedAt: row.started_at,
    updatedAt: row.updated_at,
  };
}

export async function upsertActiveSession(session) {
  if (!session?.id) return;
  const nowIso = new Date().toISOString();

  // Mirror locally as well so localhost multi-tab works even offline
  const existing = loadLocalSessions();
  const nextLocal = {
    id: session.id,
    teamName: session.teamName,
    currentRound: session.currentRound,
    totalRounds: session.totalRounds,
    score: session.score,
    correctCount: session.correctCount,
    streak: session.streak,
    status: session.status,
    elapsedSeconds: session.elapsedSeconds,
    startedAt: session.startedAt || nowIso,
    updatedAt: nowIso,
  };
  const merged = [
    nextLocal,
    ...existing.filter((item) => item.id !== session.id),
  ];
  saveLocalSessions(merged);

  if (!isSupabaseConfigured || !supabase) return;

  try {
    await supabase.from('active_sessions').upsert(
      {
        id: session.id,
        team_name: String(session.teamName || 'Team').slice(0, 40),
        current_round: Math.max(1, Math.round(Number(session.currentRound) || 1)),
        total_rounds: Math.max(1, Math.round(Number(session.totalRounds) || 20)),
        score: Math.max(0, Math.round(Number(session.score) || 0)),
        correct_count: Math.max(0, Math.round(Number(session.correctCount) || 0)),
        streak: Math.max(0, Math.round(Number(session.streak) || 0)),
        status: session.status || 'playing',
        elapsed_seconds: Math.max(0, Math.round(Number(session.elapsedSeconds) || 0)),
        started_at: session.startedAt || nowIso,
        updated_at: nowIso,
      },
      { onConflict: 'id' }
    );
  } catch {
    // Silent fallback
  }
}

function sortSessions(list) {
  return [...list].sort((a, b) => {
    const scoreDiff = (b.score || 0) - (a.score || 0);
    if (scoreDiff !== 0) return scoreDiff;
    return (a.elapsedSeconds || 0) - (b.elapsedSeconds || 0);
  });
}

export async function fetchActiveSessions() {
  const local = sortSessions(loadLocalSessions());
  if (!isSupabaseConfigured || !supabase) {
    return { sessions: local, source: 'local' };
  }

  try {
    const { data, error } = await supabase
      .from('active_sessions')
      .select(
        'id, team_name, current_round, total_rounds, score, correct_count, streak, status, elapsed_seconds, started_at, updated_at'
      )
      .order('score', { ascending: false })
      .order('updated_at', { ascending: false })
      .limit(100);

    if (error || !Array.isArray(data)) {
      return { sessions: local, source: 'local' };
    }

    return { sessions: data.map(mapSessionFromDb), source: 'supabase' };
  } catch {
    return { sessions: local, source: 'local' };
  }
}

export async function claimTeamLoginSession(team, totalRounds = 20) {
  if (!team?.teamId || !team?.teamName) {
    return { ok: false, message: 'Invalid team details.' };
  }

  const sessionId = teamIdToSessionUuid(team.teamId);
  const nowIso = new Date().toISOString();
  const teamNameLower = team.teamName.trim().toLowerCase();

  // Check local state first
  const localLb = loadLocalLeaderboard();
  if (localLb.some((e) => String(e.callsign || '').trim().toLowerCase() === teamNameLower)) {
    return {
      ok: false,
      reason: 'already_played',
      message:
        'This team has already submitted a score. Ask the host in the Admin Portal if you need another chance.',
    };
  }

  const localSess = loadLocalSessions();
  if (
    localSess.some(
      (s) =>
        s.id === sessionId ||
        String(s.teamName || '').trim().toLowerCase() === teamNameLower
    )
  ) {
    return {
      ok: false,
      reason: 'already_active',
      message:
        'This team is already logged in on another device or has already played. Ask the host if you need a reset.',
    };
  }

  if (isSupabaseConfigured && supabase) {
    try {
      // 1. Ensure team has not already submitted to leaderboard
      const { data: lbRows, error: lbErr } = await supabase
        .from('leaderboard')
        .select('id, callsign')
        .ilike('callsign', team.teamName.trim())
        .limit(1);

      if (!lbErr && Array.isArray(lbRows) && lbRows.length > 0) {
        return {
          ok: false,
          reason: 'already_played',
          message:
            'This team has already played and submitted to the leaderboard. Ask the host if an error occurred and you need a replay.',
        };
      }

      // 2. Also ensure no legacy session exists under same team name
      const { data: nameRows, error: nameErr } = await supabase
        .from('active_sessions')
        .select('id, status')
        .ilike('team_name', team.teamName.trim())
        .limit(1);

      if (!nameErr && Array.isArray(nameRows) && nameRows.length > 0) {
        return {
          ok: false,
          reason: 'already_active',
          message:
            nameRows[0].status === 'finished'
              ? 'This team has already finished the match. Ask the host to reset your attempt if needed.'
              : 'This team is already logged in on another device. Only one login per team is allowed.',
        };
      }

      // 3. Atomic INSERT with deterministic primary key `sessionId`
      const { error: insertErr } = await supabase.from('active_sessions').insert({
        id: sessionId,
        team_name: String(team.teamName).slice(0, 40),
        current_round: 1,
        total_rounds: Math.max(1, Math.round(Number(totalRounds) || 20)),
        score: 0,
        correct_count: 0,
        streak: 0,
        status: 'lobby',
        elapsed_seconds: 0,
        started_at: nowIso,
        updated_at: nowIso,
      });

      if (insertErr) {
        return {
          ok: false,
          reason: 'already_active',
          message:
            'This team is already logged in or has already played. Only one active login per team is allowed.',
        };
      }
    } catch {
      // Allow local fallback only if Supabase request itself threw network error
    }
  }

  // Mirror lock locally as well
  saveLocalSessions([
    {
      id: sessionId,
      teamName: team.teamName,
      currentRound: 1,
      totalRounds,
      score: 0,
      correctCount: 0,
      streak: 0,
      status: 'lobby',
      elapsedSeconds: 0,
      startedAt: nowIso,
      updatedAt: nowIso,
    },
    ...localSess.filter((s) => s.id !== sessionId),
  ]);

  return { ok: true, sessionId };
}

export async function releaseLobbySession(sessionId) {
  if (!sessionId) return;
  const remaining = loadLocalSessions().filter(
    (s) => !(s.id === sessionId && s.status === 'lobby')
  );
  saveLocalSessions(remaining);

  if (!isSupabaseConfigured || !supabase) return;
  try {
    await supabase
      .from('active_sessions')
      .delete()
      .eq('id', sessionId)
      .eq('status', 'lobby');
  } catch {
    // Ignore cleanup error
  }
}

export async function resetTeamForReplay(session) {
  if (!session?.id && !session?.teamName) return false;
  const targetName = String(session.teamName || '').trim();
  const targetNameLower = targetName.toLowerCase();

  // Clear local mirrors
  saveLocalSessions(
    loadLocalSessions().filter(
      (s) =>
        s.id !== session.id &&
        String(s.teamName || '').trim().toLowerCase() !== targetNameLower
    )
  );
  saveLocalLeaderboard(
    loadLocalLeaderboard().filter(
      (e) => String(e.callsign || '').trim().toLowerCase() !== targetNameLower
    )
  );

  if (!isSupabaseConfigured || !supabase) return true;

  try {
    const ops = [];
    if (session.id && !String(session.id).startsWith('lb-only-')) {
      ops.push(supabase.from('active_sessions').delete().eq('id', session.id));
    }
    if (targetName) {
      ops.push(
        supabase.from('active_sessions').delete().ilike('team_name', targetName)
      );
      ops.push(
        supabase.from('leaderboard').delete().ilike('callsign', targetName)
      );
    }
    await Promise.all(ops);
    return true;
  } catch {
    return false;
  }
}

export async function clearAllActiveSessions() {
  saveLocalSessions([]);
  if (!isSupabaseConfigured || !supabase) return true;
  try {
    await supabase
      .from('active_sessions')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    return true;
  } catch {
    return false;
  }
}

export function subscribeActiveSessions(onRefresh) {
  if (!isSupabaseConfigured || !supabase) return () => {};

  const channel = supabase
    .channel('public-active-sessions-live')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'active_sessions' },
      () => onRefresh()
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

// ============================================================================
// GLOBAL HOST GAME CONTROL (END GAME FOR EVERYONE / RESET)
// ============================================================================

function loadLocalControl() {
  try {
    const raw = localStorage.getItem(CONTROL_STORAGE_KEY);
    if (!raw) return { isEnded: false, endedAt: null };
    return JSON.parse(raw);
  } catch {
    return { isEnded: false, endedAt: null };
  }
}

function saveLocalControl(ctrl) {
  try {
    localStorage.setItem(CONTROL_STORAGE_KEY, JSON.stringify(ctrl));
  } catch {
    // Ignore storage error
  }
}

export async function fetchGameControl() {
  const local = loadLocalControl();
  if (!isSupabaseConfigured || !supabase) {
    return { ...local, source: 'local' };
  }

  try {
    const { data, error } = await supabase
      .from('game_control')
      .select('id, is_ended, ended_at, updated_at')
      .eq('id', 1)
      .single();

    if (error || !data) {
      return { ...local, source: 'local' };
    }

    const mapped = {
      isEnded: Boolean(data.is_ended),
      endedAt: data.ended_at,
      source: 'supabase',
    };
    saveLocalControl({ isEnded: mapped.isEnded, endedAt: mapped.endedAt });
    return mapped;
  } catch {
    return { ...local, source: 'local' };
  }
}

export async function setGlobalGameEnded(isEnded) {
  const nowIso = new Date().toISOString();
  const nextCtrl = {
    isEnded: Boolean(isEnded),
    endedAt: isEnded ? nowIso : null,
  };
  saveLocalControl(nextCtrl);

  if (!isSupabaseConfigured || !supabase) {
    return { ...nextCtrl, source: 'local' };
  }

  try {
    const { data, error } = await supabase
      .from('game_control')
      .upsert(
        {
          id: 1,
          is_ended: Boolean(isEnded),
          ended_at: isEnded ? nowIso : null,
          updated_at: nowIso,
        },
        { onConflict: 'id' }
      )
      .select('id, is_ended, ended_at')
      .single();

    if (error || !data) {
      return { ...nextCtrl, source: 'local' };
    }
    return {
      isEnded: Boolean(data.is_ended),
      endedAt: data.ended_at,
      source: 'supabase',
    };
  } catch {
    return { ...nextCtrl, source: 'local' };
  }
}

export function subscribeGameControl(onControlChange) {
  const handleStorage = (e) => {
    if (e.key === CONTROL_STORAGE_KEY && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue);
        onControlChange({
          isEnded: Boolean(parsed.isEnded),
          endedAt: parsed.endedAt || null,
          source: 'local',
        });
      } catch {
        // Ignore parse error
      }
    }
  };
  window.addEventListener('storage', handleStorage);

  if (!isSupabaseConfigured || !supabase) {
    return () => window.removeEventListener('storage', handleStorage);
  }

  const channel = supabase
    .channel('public-game-control-live')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'game_control' },
      (payload) => {
        const row = payload.new;
        if (row) {
          onControlChange({
            isEnded: Boolean(row.is_ended),
            endedAt: row.ended_at || null,
            source: 'supabase',
          });
        }
      }
    )
    .subscribe();

  return () => {
    window.removeEventListener('storage', handleStorage);
    supabase.removeChannel(channel);
  };
}
