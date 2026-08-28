import type { BaseRound, DifficultyId, RoundScore, Size } from '@/games/_engine/types';
import { composeScore, linearFalloff, metric } from '@/games/_engine/scoring';
import { toVecs, type Stroke } from '@/lib/stroke';
import { fitLine, straightness, angleDiffMod180, toDegrees, toRadians, dist } from '@/lib/geometry';
import { pickNoRepeat } from '@/games/_engine/select';

export type LineKind = 'parallel' | 'perpendicular' | 'angle' | 'horizontal' | 'vertical';

/**
 * For 'angle' rounds we show a horizontal guide with a vertex dot at its left end and ask
 * the player to draw a ray opening `angleAboveDeg` degrees ABOVE the guide from that dot.
 * These constants place the vertex + guide (normalized [0,1]) and are shared by the
 * renderer so scoring and visuals agree.
 */
export const ANGLE_VERTEX = { x: 0.2, y: 0.8 };
export const ANGLE_GUIDE_END_X = 0.85;

export interface LineRound extends BaseRound {
  kind: LineKind;
  refAngleRad: number; // orientation of the shown reference line (parallel/perpendicular)
  targetAngleRad: number; // the orientation the player should match (non-angle kinds)
  showReference: boolean;
  // 'angle' kind only:
  vertex?: { x: number; y: number }; // normalized vertex the ray opens from
  angleAboveDeg?: number; // desired angle above the horizontal guide
  tolAngleDeg: number;
  tolStraight: number;
}

interface LineConfig {
  kinds: LineKind[];
  tolAngleDeg: number;
  tolStraight: number;
}

// Linear falloff tolerances = the error at which a metric hits 0. Scores fall evenly from
// 100, so perfect must be near-flawless and the mid-range stays well graded. e.g. medium
// tolAngleDeg 20 → 2° off ≈ 90, 5° ≈ 75, 10° ≈ 50.
export const lineConfig: Record<DifficultyId, LineConfig> = {
  easy: { kinds: ['parallel', 'horizontal', 'vertical'], tolAngleDeg: 30, tolStraight: 0.7 },
  medium: { kinds: ['parallel', 'perpendicular', 'angle'], tolAngleDeg: 20, tolStraight: 0.55 },
  hard: { kinds: ['perpendicular', 'angle'], tolAngleDeg: 12, tolStraight: 0.45 },
};

// Acute angles keep the ray inside the canvas given the left-anchored vertex.
const FIXED_ANGLES = [30, 45, 60];

function promptFor(kind: LineKind, targetDeg: number): string {
  switch (kind) {
    case 'parallel':
      return 'Draw a line parallel to this one';
    case 'perpendicular':
      return 'Draw a line perpendicular to this one';
    case 'angle':
      return `Start at the dot — draw a line ${Math.round(targetDeg)}° above the guide`;
    case 'horizontal':
      return 'Draw a horizontal line';
    case 'vertical':
      return 'Draw a vertical line';
  }
}

export function createLineRounds(difficulty: DifficultyId, seed?: number): LineRound[] {
  const cfg = lineConfig[difficulty];
  const rnd = () => Math.random();
  const kinds = pickNoRepeat(cfg.kinds, 5, (k) => k, rnd); // no same activity twice in a row
  return Array.from({ length: 5 }, (_, index) => {
    const kind = kinds[index];
    let refAngleRad = 0;
    let targetAngleRad = 0;
    let showReference = true;
    let targetDeg = 0;
    let vertex: { x: number; y: number } | undefined;
    let angleAboveDeg: number | undefined;

    if (kind === 'parallel') {
      refAngleRad = toRadians((rnd() - 0.5) * 140); // -70..70°
      targetAngleRad = refAngleRad;
    } else if (kind === 'perpendicular') {
      refAngleRad = toRadians((rnd() - 0.5) * 140);
      targetAngleRad = refAngleRad + Math.PI / 2;
    } else if (kind === 'angle') {
      targetDeg = FIXED_ANGLES[Math.floor(rnd() * FIXED_ANGLES.length)];
      vertex = ANGLE_VERTEX;
      angleAboveDeg = targetDeg;
    } else if (kind === 'horizontal') {
      showReference = false;
      targetAngleRad = 0;
    } else {
      showReference = false;
      targetAngleRad = Math.PI / 2;
    }

    return {
      index,
      kind,
      refAngleRad,
      targetAngleRad,
      showReference,
      vertex,
      angleAboveDeg,
      tolAngleDeg: cfg.tolAngleDeg,
      tolStraight: cfg.tolStraight,
      prompt: promptFor(kind, targetDeg || toDegrees(targetAngleRad)),
    };
  });
}

/**
 * Angle measured ABOVE the horizontal guide (degrees), for a ray drawn from `vertexPx`.
 * The ray direction is taken from the vertex to the stroke endpoint farthest from it, so
 * it does NOT depend on which way the player dragged. Screen-Y is down, so we negate to
 * make "up" positive: straight up = 90°, along the guide to the right = 0°.
 */
export function measuredAngleAbove(stroke: Stroke, vertexPx: { x: number; y: number }): number {
  const vecs = toVecs(stroke);
  const a = vecs[0];
  const b = vecs[vecs.length - 1];
  const tip = dist(a, vertexPx) >= dist(b, vertexPx) ? a : b;
  return -toDegrees(Math.atan2(tip.y - vertexPx.y, tip.x - vertexPx.x));
}

function scoreAngleRound(stroke: Stroke, round: LineRound, size: Size): RoundScore {
  const vertexPx = { x: round.vertex!.x * size.width, y: round.vertex!.y * size.height };
  const measured = measuredAngleAbove(stroke, vertexPx);
  const target = round.angleAboveDeg!;
  const angleErrDeg = Math.abs(measured - target);
  const straight = straightness(toVecs(stroke));

  return composeScore(
    [
      metric('angle', 'Angle', linearFalloff(angleErrDeg, round.tolAngleDeg), 0.75),
      metric('straightness', 'Straightness', linearFalloff(1 - straight, round.tolStraight), 0.25),
    ],
    {
      angleErrorDeg: angleErrDeg,
      measuredAngleDeg: measured,
      targetAngleDeg: target,
      straightnessPct: straight * 100,
    },
  );
}

export function scoreLine(stroke: Stroke, round: LineRound, size: Size): RoundScore {
  if (round.kind === 'angle' && round.vertex && round.angleAboveDeg !== undefined) {
    return scoreAngleRound(stroke, round, size);
  }

  const vecs = toVecs(stroke);
  const line = fitLine(vecs);
  const angleErrDeg = toDegrees(angleDiffMod180(line.angleRad, round.targetAngleRad));
  const straight = straightness(vecs);

  return composeScore(
    [
      metric('angle', 'Angle', linearFalloff(angleErrDeg, round.tolAngleDeg), 0.75),
      metric('straightness', 'Straightness', linearFalloff(1 - straight, round.tolStraight), 0.25),
    ],
    {
      angleErrorDeg: angleErrDeg,
      userAngleDeg: toDegrees(line.angleRad),
      targetAngleDeg: toDegrees(round.targetAngleRad),
      straightnessPct: straight * 100,
    },
  );
}
