import type { BaseRound, DifficultyId, RoundScore, Size } from '@/games/_engine/types';
import { composeScore, gaussianFalloff, metric } from '@/games/_engine/scoring';
import { pickNoRepeat } from '@/games/_engine/select';
import { toVecs, closureRatio, type Stroke } from '@/lib/stroke';
import {
  fitCircle,
  radialCV,
  detectCorners,
  interiorAngles,
  sideLengths,
  coefficientOfVariation,
  resampleClosed,
  type Vec,
} from '@/lib/geometry';

export type ShapeKind = 'square' | 'circle' | 'triangle';

export interface ShapesRound extends BaseRound {
  kind: ShapeKind;
  sigmaAngleDeg: number;
  sigmaCV: number;
  sigmaClosure: number;
  sigmaRoundness: number;
  sigmaSmooth: number;
}

interface ShapesConfig {
  kinds: ShapeKind[];
  sigmaAngleDeg: number;
  sigmaCV: number;
  sigmaClosure: number;
  sigmaRoundness: number;
  sigmaSmooth: number;
}

export const shapesConfig: Record<DifficultyId, ShapesConfig> = {
  easy: { kinds: ['square', 'circle'], sigmaAngleDeg: 18, sigmaCV: 0.22, sigmaClosure: 0.18, sigmaRoundness: 0.14, sigmaSmooth: 0.5 },
  medium: { kinds: ['square', 'circle', 'triangle'], sigmaAngleDeg: 12, sigmaCV: 0.16, sigmaClosure: 0.14, sigmaRoundness: 0.1, sigmaSmooth: 0.4 },
  hard: { kinds: ['square', 'circle', 'triangle'], sigmaAngleDeg: 8, sigmaCV: 0.11, sigmaClosure: 0.1, sigmaRoundness: 0.07, sigmaSmooth: 0.3 },
};

const PROMPT: Record<ShapeKind, string> = {
  square: 'Draw a square',
  circle: 'Draw a circle',
  triangle: 'Draw an equilateral triangle',
};

export function createShapesRounds(difficulty: DifficultyId, seed?: number): ShapesRound[] {
  const cfg = shapesConfig[difficulty];
  const kinds = pickNoRepeat(cfg.kinds, 5, (k) => k); // no same shape twice in a row
  return Array.from({ length: 5 }, (_, index) => {
    const kind = kinds[index];
    return {
      index,
      kind,
      prompt: PROMPT[kind],
      sigmaAngleDeg: cfg.sigmaAngleDeg,
      sigmaCV: cfg.sigmaCV,
      sigmaClosure: cfg.sigmaClosure,
      sigmaRoundness: cfg.sigmaRoundness,
      sigmaSmooth: cfg.sigmaSmooth,
    };
  });
}

/** Coefficient of variation of the direction-change between consecutive resampled segments. */
function turningCV(vecs: Vec[]): number {
  const rs = resampleClosed(vecs, 64);
  const turns: number[] = [];
  for (let i = 0; i < rs.length; i++) {
    const a = rs[i];
    const b = rs[(i + 1) % rs.length];
    const c = rs[(i + 2) % rs.length];
    const d1 = Math.atan2(b.y - a.y, b.x - a.x);
    const d2 = Math.atan2(c.y - b.y, c.x - b.x);
    let d = Math.abs(d2 - d1) % (Math.PI * 2);
    if (d > Math.PI) d = Math.PI * 2 - d;
    turns.push(d);
  }
  return coefficientOfVariation(turns);
}

function scorePolygon(stroke: Stroke, round: ShapesRound, n: number, targetAngle: number): RoundScore {
  const vecs = toVecs(stroke);
  const corners = detectCorners(vecs, n);
  const angles = interiorAngles(corners);
  const sides = sideLengths(corners);

  const meanAngleErr = angles.reduce((a, x) => a + Math.abs(x - targetAngle), 0) / angles.length;
  const sideCV = coefficientOfVariation(sides);
  const closeErr = closureRatio(stroke);

  const anglesScore = gaussianFalloff(meanAngleErr, round.sigmaAngleDeg);
  const sidesScore = gaussianFalloff(sideCV, round.sigmaCV);
  const closureScore = gaussianFalloff(closeErr, round.sigmaClosure);

  return composeScore(
    [
      metric('angles', n === 4 ? 'Right angles' : 'Equal angles', anglesScore, 0.4),
      metric('sides', 'Equal sides', sidesScore, 0.35),
      metric('closure', 'Closure', closureScore, 0.25),
    ],
    { meanAngleErrorDeg: meanAngleErr, sideCV, closureRatio: closeErr },
  );
}

function scoreCircle(stroke: Stroke, round: ShapesRound): RoundScore {
  const vecs = toVecs(stroke);
  const { center } = fitCircle(vecs);
  const cv = radialCV(vecs, center);
  const closeErr = closureRatio(stroke);
  const smooth = turningCV(vecs);

  return composeScore(
    [
      metric('roundness', 'Roundness', gaussianFalloff(cv, round.sigmaRoundness), 0.6),
      metric('closure', 'Closure', gaussianFalloff(closeErr, round.sigmaClosure), 0.2),
      metric('smoothness', 'Smoothness', gaussianFalloff(smooth, round.sigmaSmooth), 0.2),
    ],
    { radialCV: cv, closureRatio: closeErr, smoothnessCV: smooth },
  );
}

export function scoreShapes(stroke: Stroke, round: ShapesRound, _size: Size): RoundScore {
  if (round.kind === 'circle') return scoreCircle(stroke, round);
  if (round.kind === 'triangle') return scorePolygon(stroke, round, 3, 60);
  return scorePolygon(stroke, round, 4, 90);
}
