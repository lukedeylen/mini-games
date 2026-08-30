import type { GameResult } from '@/data/models';
import { shiftDayKey } from './schedule';

/**
 * Streaks are DERIVED from the daily records, never stored as a separate counter — so local
 * and server always agree without syncing a number. The source of truth is simply the set of
 * day keys that have a completed daily. Pure + unit-tested.
 *
 * Scope is per game (pass `gameId`): you keep a game's streak by playing that game's daily.
 * Omit `gameId` for a global "played any daily" streak (a "days active" number for later).
 */

/** One-day grace: a streak stays alive the day after your last play, so a late night is safe. */
export const STREAK_GRACE_DAYS = 1;

export interface StreakSummary {
  /** Consecutive days ending at your latest daily, reported alive only within the grace window. */
  current: number;
  /** Longest consecutive run ever. */
  longest: number;
  lastPlayedDayKey?: string;
  playedToday: boolean;
}

/** Distinct day keys that have a completed daily, ascending. */
export function dailyDayKeys(results: GameResult[], gameId?: string): string[] {
  const keys = new Set<string>();
  for (const r of results) {
    if (r.mode !== 'daily' || !r.dayKey) continue;
    if (gameId && r.gameId !== gameId) continue;
    keys.add(r.dayKey);
  }
  return [...keys].sort();
}

/** Longest run of consecutive calendar days present in an ascending key list. */
function longestRun(ascKeys: string[]): number {
  let longest = 0;
  let run = 0;
  let prev: string | undefined;
  for (const k of ascKeys) {
    if (prev !== undefined && k === shiftDayKey(prev, 1)) run += 1;
    else run = 1;
    if (run > longest) longest = run;
    prev = k;
  }
  return longest;
}

export function computeStreak(results: GameResult[], today: string, gameId?: string): StreakSummary {
  const keys = dailyDayKeys(results, gameId);
  if (keys.length === 0) {
    return { current: 0, longest: 0, playedToday: false };
  }

  const set = new Set(keys);
  const latest = keys[keys.length - 1];

  // Run ending at the most recent played day, counting back with no gaps.
  let run = 1;
  let cursor = latest;
  while (set.has(shiftDayKey(cursor, -1))) {
    run += 1;
    cursor = shiftDayKey(cursor, -1);
  }

  // The run is the LIVE (current) streak only if the latest play is today, or within the grace
  // window before today. Older than that and the streak has lapsed.
  let alive = false;
  for (let g = 0; g <= STREAK_GRACE_DAYS; g++) {
    if (latest === shiftDayKey(today, -g)) {
      alive = true;
      break;
    }
  }

  return {
    current: alive ? run : 0,
    longest: longestRun(keys),
    lastPlayedDayKey: latest,
    playedToday: set.has(today),
  };
}
