import type { BaseRound, DifficultyId, RoundScore, Size } from '@/games/_engine/types';
import { composeScore, linearFalloff, metric } from '@/games/_engine/scoring';
import { toVecs, type Stroke } from '@/lib/stroke';
import { fitLine, straightness, areaSplitByLine } from '@/lib/geometry';
import {
  regularShapes,
  familiarShapes,
  generateRandomShape,
  scaleShape,
  type ShapePolygon,
} from '@/lib/shapes';
import { pickNoRepeat } from '@/games/_engine/select';

export interface DivideRound extends BaseRound {
  shape: ShapePolygon;
  tolBalance: number;
  tolStraight: number;
}

interface DivideConfig {
  pool: 'regular' | 'familiar' | 'random';
  tolBalance: number;
  tolStraight: number;
}

// Linear falloff tolerances (imbalance / straightness error at which a metric hits 0).
// imbalance = |A_left − A_right| / total, so 46/54 = 0.08. With medium tolBalance 0.32 that
// scores ~75 (a decent cut, no longer punished), while a perfect 50/50 needs near-zero
// imbalance to reach 100. Gradation stays even between good and mediocre cuts.
export const divideConfig: Record<DifficultyId, DivideConfig> = {
  easy: { pool: 'regular', tolBalance: 0.4, tolStraight: 0.7 },
  medium: { pool: 'familiar', tolBalance: 0.32, tolStraight: 0.55 },
  hard: { pool: 'random', tolBalance: 0.24, tolStraight: 0.45 },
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
      tolStraight: cfg.tolStraight,
    };
  });
}

export function scoreDivide(stroke: Stroke, round: DivideRound, size: Size): RoundScore {
  const poly = scaleShape(round.shape.points, size.width);
  const vecs = toVecs(stroke);
  const line = fitLine(vecs);
  const split = areaSplitByLine(poly, line);

  const balanceScore = linearFalloff(split.imbalance, round.tolBalance);
  const straight = straightness(vecs);
  const straightScore = linearFalloff(1 - straight, round.tolStraight);

  const total = split.total || 1;
  return composeScore(
    [
      metric('balance', 'Balance', balanceScore, 0.85),
      metric('straightness', 'Straight cut', straightScore, 0.15),
    ],
    {
      imbalance: split.imbalance,
      positivePct: (split.positive / total) * 100,
      negativePct: (split.negative / total) * 100,
    },
  );
}
