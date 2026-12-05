import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { GLOBAL_LEADERBOARD } from '../data/mockLeaderboard';

export const LEADERBOARD_STORAGE_KEY = 'turing_lens_leaderboard';

function sortEntries(list) {
  return [...list].sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 50);
}

export function loadLocalLeaderboard() {
  try {
    const raw = localStorage.getItem(LEADERBOARD_STORAGE_KEY);
    if (!raw) return GLOBAL_LEADERBOARD;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return sortEntries(parsed);
    }
  } catch {
    // Ignore storage error
  }
  return GLOBAL_LEADERBOARD;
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
    streak: Number(row.streak) || 1,
    tierCleared: row.tier_cleared || 'Tier 1: Obvious Glitches',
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
      .select('id, callsign, mode, score, accuracy, streak, tier_cleared, verified, created_at')
      .order('score', { ascending: false })
      .order('created_at', { ascending: true })
      .limit(50);

    if (error || !Array.isArray(data)) {
      return { entries: localFallback, source: 'local' };
    }

    const mapped = data.map(mapRowFromDb);
    return {
      entries: mapped,
      source: 'supabase',
    };
  } catch {
    return { entries: localFallback, source: 'local' };
  }
}

export async function submitLeaderboardEntry(entry) {
  const localEntry = {
    id: `lb-local-${Date.now()}`,
    callsign: entry.callsign,
    mode: entry.mode || 'Squad Co-Op',
    score: entry.score,
    accuracy: entry.accuracy,
    streak: entry.streak,
    tierCleared: entry.tierCleared,
    verified: true,
  };

  // Always update local cache immediately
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
        accuracy: Math.max(0, Math.min(100, Math.round(Number(entry.accuracy) || 0))),
        streak: Math.max(0, Math.round(Number(entry.streak) || 0)),
        tier_cleared: entry.tierCleared || 'Tier 1: Obvious Glitches',
        verified: true,
      })
      .select('id, callsign, mode, score, accuracy, streak, tier_cleared, verified, created_at')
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

export function subscribeLeaderboard(onRefresh) {
  if (!isSupabaseConfigured || !supabase) return () => {};

  const channel = supabase
    .channel('public-leaderboard-live')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'leaderboard' },
      () => {
        onRefresh();
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
