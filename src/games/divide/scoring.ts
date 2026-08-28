import type { BaseRound, DifficultyId, RoundScore, Size } from '@/games/_engine/types';
import { composeScore, gaussianFalloff, metric } from '@/games/_engine/scoring';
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
  sigmaBalance: number;
  sigmaStraight: number;
}

interface DivideConfig {
  pool: 'regular' | 'familiar' | 'random';
  sigmaBalance: number;
  sigmaStraight: number;
}

export const divideConfig: Record<DifficultyId, DivideConfig> = {
  easy: { pool: 'regular', sigmaBalance: 0.14, sigmaStraight: 0.3 },
  medium: { pool: 'familiar', sigmaBalance: 0.1, sigmaStraight: 0.24 },
  hard: { pool: 'random', sigmaBalance: 0.07, sigmaStraight: 0.2 },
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
      sigmaBalance: cfg.sigmaBalance,
      sigmaStraight: cfg.sigmaStraight,
    };
  });
}

export function scoreDivide(stroke: Stroke, round: DivideRound, size: Size): RoundScore {
  const poly = scaleShape(round.shape.points, size.width);
  const vecs = toVecs(stroke);
  const line = fitLine(vecs);
  const split = areaSplitByLine(poly, line);

  const balanceScore = gaussianFalloff(split.imbalance, round.sigmaBalance);
  const straight = straightness(vecs);
  const straightScore = gaussianFalloff(1 - straight, round.sigmaStraight);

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
