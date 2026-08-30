import type { ComponentType } from 'react';
import type { Stroke } from '@/lib/stroke';

export type DifficultyId = 'easy' | 'medium' | 'hard';
export type Band = 'great' | 'good' | 'off';

/**
 * How a round is captured. `stroke` (default) is the one-finger drag every drawing game uses;
 * `tap` accepts a single tap (or a tiny stroke) — for games where the answer is a point, like
 * marking a centre. Scoring still receives a `Stroke`; a tap is a one-point stroke.
 */
export type InputMode = 'stroke' | 'tap';

export interface Size {
  width: number;
  height: number;
}

/** One weighted sub-score shown in the reveal breakdown. */
export interface ScoreMetric {
  key: string;
  label: string;
  value: number; // 0–100
  weight: number; // 0–1, weights across a score sum to 1
}

/** The complete result of scoring one round — total plus the transparent breakdown. */
export interface RoundScore {
  total: number; // 0–100 composite
  band: Band;
  metrics: ScoreMetric[];
  /** Raw measured values for the reveal visuals (e.g. angleErrorDeg, splitPct). */
  detail: Record<string, number>;
}

/** Base round shape. Games extend this with their target spec. */
export interface BaseRound {
  index: number;
  prompt: string;
}

/**
 * Result of an optional pre-scoring check. When a game supplies `validate`, an invalid
 * stroke does NOT consume the round — the shell shows `hint` and lets the player redraw.
 */
export type ValidationResult = { ok: true } | { ok: false; hint: string };

/**
 * Opt-in daily capability. A game that supplies `daily` can be played as the one-attempt,
 * seeded Daily challenge (docs/06); a game that omits it is practice-only and never shows a
 * Daily button. A daily is just a seeded session of `rounds` rounds (usually one), reusing the
 * game's own score/Reference/Reveal/validate untouched.
 */
export interface DailySpec<TRound extends BaseRound = BaseRound> {
  /** How many rounds today's daily has. Almost always 1 (round-less). */
  rounds: number;
  /** The fixed difficulty the daily runs at — dailies aren't difficulty-pickable. */
  difficulty: DifficultyId;
  /** Deterministic from the day seed — the same seed yields the same puzzle for everyone. */
  build(daySeed: number): TRound[];
}

/**
 * The contract every game implements. GameShell drives the loop; a game supplies only
 * these. Geometry is normalized to [0,1] inside rounds and scaled to `size` at render;
 * `score` receives `size` so pixel-space maths (e.g. area split) lines up with the stroke.
 */
export interface GameDefinition<TRound extends BaseRound = BaseRound> {
  id: string;
  title: string;
  category: 'geometry';
  tagline: string;
  difficulties: DifficultyId[];
  roundCount: number;

  /** How the round is captured. Defaults to 'stroke' when omitted. */
  input?: InputMode;

  /** Present ⇒ this game can be played as the Daily. Absent ⇒ practice-only (docs/06). */
  daily?: DailySpec<TRound>;

  /** Vector art for the menu tile. */
  Tile: ComponentType<{ size?: number }>;

  createRounds(difficulty: DifficultyId, seed?: number): TRound[];

  /** The prompt line shown above the canvas. */
  Prompt: ComponentType<{ round: TRound }>;
  /** The reference line/shape drawn on the canvas before the player draws. */
  Reference: ComponentType<{ round: TRound; size: Size }>;
  /**
   * Optional pre-scoring validity check. Returns `{ ok: false, hint }` to reject a stroke
   * (e.g. a divide cut that doesn't pass all the way through the shape); the round is not
   * consumed and the hint is shown. Omit for games where any stroke is scorable.
   */
  validate?(stroke: Stroke, round: TRound, size: Size): ValidationResult;
  /** Pure scoring — no React/Skia/timers. */
  score(stroke: Stroke, round: TRound, size: Size): RoundScore;
  /** The animated "show the maths" overlay after the stroke ends. */
  Reveal: ComponentType<{ stroke: Stroke; round: TRound; score: RoundScore; size: Size }>;
}
