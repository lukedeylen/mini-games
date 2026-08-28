import type { Stroke } from '@/lib/stroke';
import type { DifficultyId, RoundScore } from '@/games/_engine/types';

/**
 * Persistence-ready records. Nothing is saved in Phase 1, but every game produces a
 * complete GameResult and writes it through the HistoryRepository, so switching on
 * storage/accounts later is a one-adapter change (see docs/02-TECH-ARCHITECTURE.md).
 */

export interface RoundResult {
  index: number;
  prompt: string;
  /** The round's target spec (typed per game). Kept for history + re-scoring. */
  spec: unknown;
  /** Raw input — enables replays, "ghost of your best", and re-scoring after tuning. */
  stroke: Stroke;
  score: RoundScore;
}

export interface GameResult {
  schemaVersion: 1;
  id: string;
  gameId: string;
  difficulty: DifficultyId;
  /** Set for daily/seeded rounds → reproducible. */
  seed?: number;
  startedAt: string; // ISO
  finishedAt: string; // ISO
  rounds: RoundResult[];
  total: number; // aggregate of round totals (see aggregate())
}

/** Aggregate strategy for the game total. Average reads cleanly as "you drew at 87%". */
export function aggregate(roundTotals: number[]): number {
  if (roundTotals.length === 0) return 0;
  return Math.round(roundTotals.reduce((a, b) => a + b, 0) / roundTotals.length);
}

/** Lightweight uuid (good enough for local records; swap for a real one with the DB). */
export function makeId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
