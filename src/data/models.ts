import type { Stroke } from '@/lib/stroke';
import type { DifficultyId, RoundScore } from '@/games/_engine/types';

/**
 * Persistence-ready records. Every game produces a complete GameResult and writes it through
 * the HistoryRepository, so the record IS the wire format — switching from local storage to a
 * server is one adapter, no transform (see docs/02 + docs/06).
 */

/** Practice = the difficulty modes; daily = the one-attempt seeded challenge (docs/06). */
export type GameMode = 'practice' | 'daily';

export interface RoundResult {
  index: number;
  prompt: string;
  /** The round's target spec (typed per game). Kept for history + re-scoring + the locked daily view. */
  spec: unknown;
  /** Raw input — enables replays, "ghost of your best", re-scoring, and the daily's read-only reveal. */
  stroke: Stroke;
  score: RoundScore;
}

export interface GameResult {
  schemaVersion: 2;
  id: string;
  gameId: string;
  difficulty: DifficultyId;
  /** How this run was played. Daily runs are one-and-locked per (gameId, dayKey). */
  mode: GameMode;
  /** 'YYYY-MM-DD' — set for daily runs; the key the daily lock + streak count on. */
  dayKey?: string;
  /** Set for daily/seeded runs → reproducible. */
  seed?: number;
  /** Stable per-install id. Lets a later server de-dupe records uploaded from a device. */
  clientId: string;
  /** True until a server has accepted this record. Drives the sync-on-login replay. */
  pendingSync?: boolean;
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

/**
 * Bring an older stored record up to the current schema. v1 records predate daily mode, so they
 * were all practice; backfill the fields daily added and stamp the install's clientId. Additive
 * only — no field is dropped.
 */
export function migrateResult(raw: unknown, clientId: string): GameResult {
  const r = raw as Partial<GameResult> & { schemaVersion?: number };
  if (r && r.schemaVersion === 2 && r.clientId) return r as GameResult;
  return {
    ...(r as GameResult),
    schemaVersion: 2,
    mode: (r.mode as GameMode) ?? 'practice',
    clientId: r.clientId ?? clientId,
  };
}
