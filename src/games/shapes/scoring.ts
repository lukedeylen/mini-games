import type { BaseRound, DifficultyId, RoundScore, Size } from '@/games/_engine/types';
import { composeScore, linearFalloff, metric } from '@/games/_engine/scoring';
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
  pointToPolygonDist,
  type Vec,
} from '@/lib/geometry';

export type ShapeKind = 'square' | 'circle' | 'triangle' | 'pentagon' | 'hexagon';

/** Regular polygons: vertex count + interior angle (n−2)·180/n. Circle is scored separately. */
const POLY: Record<Exclude<ShapeKind, 'circle'>, { n: number; angle: number }> = {
  triangle: { n: 3, angle: 60 },
  square: { n: 4, angle: 90 },
  pentagon: { n: 5, angle: 108 },
  hexagon: { n: 6, angle: 120 },
};

export interface ShapesRound extends BaseRound {
  kind: ShapeKind;
  tolAngleDeg: number;
  tolCV: number;
  tolEdge: number;
  tolClosure: number;
  tolRoundness: number;
  tolSmooth: number;
}

interface ShapesConfig {
  kinds: ShapeKind[];
  tolAngleDeg: number;
  tolCV: number;
  tolEdge: number;
  tolClosure: number;
  tolRoundness: number;
  tolSmooth: number;
}

// Linear falloff tolerances (error at which a metric hits 0). Chosen so a clean shape
// scores in the 90s, a rough-but-recognisable one lands mid-range, and a flawless 100
// takes real precision.
export const shapesConfig: Record<DifficultyId, ShapesConfig> = {
  easy: { kinds: ['square', 'circle'], tolAngleDeg: 34, tolCV: 0.38, tolEdge: 0.15, tolClosure: 0.5, tolRoundness: 0.32, tolSmooth: 1.4 },
  medium: { kinds: ['square', 'circle', 'triangle'], tolAngleDeg: 24, tolCV: 0.28, tolEdge: 0.1, tolClosure: 0.38, tolRoundness: 0.24, tolSmooth: 1.1 },
  hard: { kinds: ['square', 'circle', 'triangle', 'pentagon', 'hexagon'], tolAngleDeg: 16, tolCV: 0.2, tolEdge: 0.07, tolClosure: 0.28, tolRoundness: 0.17, tolSmooth: 0.85 },
};

const PROMPT: Record<ShapeKind, string> = {
  square: 'Draw a square',
  circle: 'Draw a circle',
  triangle: 'Draw an equilateral triangle',
  pentagon: 'Draw a regular pentagon',
  hexagon: 'Draw a regular hexagon',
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
      tolAngleDeg: cfg.tolAngleDeg,
      tolCV: cfg.tolCV,
      tolEdge: cfg.tolEdge,
      tolClosure: cfg.tolClosure,
      tolRoundness: cfg.tolRoundness,
      tolSmooth: cfg.tolSmooth,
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

  // Straight edges: how far the drawn stroke bows away from the straight corner-to-corner
  // outline, normalized by the mean side length. A wavy/rounded polygon deviates a lot even
  // when its 4 corner points are fine — this is what catches a "bad square with good corners".
  const meanSide = sides.reduce((a, b) => a + b, 0) / sides.length || 1;
  const rs = resampleClosed(vecs, 80);
  const edgeDev = rs.reduce((a, p) => a + pointToPolygonDist(p, corners), 0) / rs.length / meanSide;

  return composeScore(
    [
      metric('angles', n === 4 ? 'Right angles' : 'Equal angles', linearFalloff(meanAngleErr, round.tolAngleDeg), 0.28),
      metric('sides', 'Equal sides', linearFalloff(sideCV, round.tolCV), 0.22),
      metric('edges', 'Straight edges', linearFalloff(edgeDev, round.tolEdge), 0.35),
      metric('closure', 'Closure', linearFalloff(closeErr, round.tolClosure), 0.15),
    ],
    { meanAngleErrorDeg: meanAngleErr, sideCV, edgeDeviation: edgeDev, closureRatio: closeErr },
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
      metric('roundness', 'Roundness', linearFalloff(cv, round.tolRoundness), 0.6),
      metric('closure', 'Closure', linearFalloff(closeErr, round.tolClosure), 0.2),
      metric('smoothness', 'Smoothness', linearFalloff(smooth, round.tolSmooth), 0.2),
    ],
    { radialCV: cv, closureRatio: closeErr, smoothnessCV: smooth },
  );
}

export function scoreShapes(stroke: Stroke, round: ShapesRound, _size: Size): RoundScore {
  if (round.kind === 'circle') return scoreCircle(stroke, round);
  const { n, angle } = POLY[round.kind];
  return scorePolygon(stroke, round, n, angle);
}
