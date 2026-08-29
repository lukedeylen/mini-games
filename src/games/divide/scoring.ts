import type { BaseRound, DifficultyId, RoundScore, Size, ValidationResult } from '@/games/_engine/types';
import { composeScore, linearFalloff, metric } from '@/games/_engine/scoring';
import { toVecs, type Stroke } from '@/lib/stroke';
import { resampleOpen, splitPolygonByPolyline, pointInPolygon } from '@/lib/geometry';
import {
  regularShapes,
  familiarShapes,
  generateRandomShape,
  scaleShape,
  type ShapePolygon,
} from '@/lib/shapes';
import { pickNoRepeat } from '@/games/_engine/select';

// ─────────────────────────────────────────────────────────────────────────────
// Tunable knobs. These are the only levers you should need if the game "feels off".
// Each is a single line; nothing else has to change.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * How many nodes the drawn cut is simplified to before it splits the shape. This is the
 * fidelity of a curved cut: higher = follows your squiggle more closely, lower = chunkier.
 * The cut is never a real curve — these straight segments just approximate one. 20 is a good
 * default; bump toward 100 for finer curves, keep it ≥ ~4 or curves look faceted, and avoid
 * going near the raw sample count (~80+) or finger jitter starts to count as "curve".
 * ONE LINE controls it — change the number, nothing else.
 */
export const CUT_MAX_NODES = 20;

// The score IS the balance of the split — how close the two areas are to 50/50. There is no
// second metric: a cut that halves the shape scores well however it was drawn (straight,
// angled, curved, or even messy). Per-difficulty forgiveness lives in `tolBalance` below.

export interface DivideRound extends BaseRound {
  shape: ShapePolygon;
  tolBalance: number;
}

interface DivideConfig {
  pool: 'regular' | 'familiar' | 'random';
  tolBalance: number;
}

// Linear falloff tolerance: imbalance = |A − B| / total, so 46/54 = 0.08. With medium
// tolBalance 0.32 that scores ~75 (a decent cut, no longer punished), while a perfect 50/50
// needs near-zero imbalance to reach 100. Gradation stays even between good and mediocre cuts.
export const divideConfig: Record<DifficultyId, DivideConfig> = {
  easy: { pool: 'regular', tolBalance: 0.4 },
  medium: { pool: 'familiar', tolBalance: 0.32 },
  hard: { pool: 'random', tolBalance: 0.24 },
};

export function createDivideRounds(difficulty: DifficultyId, seed?: number): DivideRound[] {
  const cfg = divideConfig[difficulty];

  // Build the 5 shapes with no same shape twice in a row.
  let shapes: ShapePolygon[];
  if (cfg.pool === 'regular') shapes = pickNoRepeat(regularShapes, 5, (s) => s.id);
  else if (cfg.pool === 'familiar') shapes = pickNoRepeat(familiarShapes, 5, (s) => s.id);
  else shapes = Array.from({ length: 5 }, (_, i) => generateRandomShape(seed !== undefined ? seed + i : Math.floor(Math.random() * 1e9)));

  return Array.from({ length: 5 }, (_, index) => {
    const shape = shapes[index];
    return {
      index,
      shape,
      prompt: 'Cut this shape into two equal halves',
      tolBalance: cfg.tolBalance,
    };
  });
}

/** The drawn stroke reduced to the ≤ CUT_MAX_NODES-node cut path used for splitting. */
function cutPath(stroke: Stroke): ReturnType<typeof toVecs> {
  return resampleOpen(toVecs(stroke), CUT_MAX_NODES);
}

/**
 * A cut is valid only if it passes ALL the way through the shape: both ends land outside the
 * outline AND the path crosses the outline exactly twice (one clean entry + exit). A cut that
 * stops inside, misses the shape, or carves off 3+ pieces is rejected so the player redraws.
 */
export function validateDivide(stroke: Stroke, round: DivideRound, size: Size): ValidationResult {
  const poly = scaleShape(round.shape.points, size.width);
  const path = cutPath(stroke);
  if (path.length < 2) return { ok: false, hint: 'Draw a line across the shape' };

  const startsOut = !pointInPolygon(path[0], poly);
  const endsOut = !pointInPolygon(path[path.length - 1], poly);
  if (!startsOut || !endsOut) {
    return { ok: false, hint: 'Draw all the way through — start and finish outside the shape' };
  }
  if (!splitPolygonByPolyline(poly, path)) {
    return { ok: false, hint: 'Make one clean cut through the shape' };
  }
  return { ok: true };
}

export function scoreDivide(stroke: Stroke, round: DivideRound, size: Size): RoundScore {
  const poly = scaleShape(round.shape.points, size.width);
  const path = cutPath(stroke);
  const split = splitPolygonByPolyline(poly, path);

  // Defensive: scoring is gated by validateDivide, but if called on an unsplittable cut,
  // score it as a total miss rather than throwing.
  if (!split) {
    return composeScore([metric('balance', 'Balance', 0, 1)], {
      imbalance: 1,
      positivePct: 0,
      negativePct: 0,
    });
  }

  const balanceScore = linearFalloff(split.imbalance, round.tolBalance);
  const total = split.total || 1;
  return composeScore([metric('balance', 'Balance', balanceScore, 1)], {
    imbalance: split.imbalance,
    positivePct: (split.areaA / total) * 100,
    negativePct: (split.areaB / total) * 100,
  });
}
