import type { BaseRound, DifficultyId, RoundScore, Size } from '@/games/_engine/types';
import { composeScore, linearFalloff, metric } from '@/games/_engine/scoring';
import { toVecs, boundingBox, type Stroke } from '@/lib/stroke';
import { resampleOpen, polylineChamfer, dist, type Vec } from '@/lib/geometry';
import { scaleShape } from '@/lib/shapes';
import { pickNoRepeat } from '@/games/_engine/select';

export type SymmetryAxis = 'vertical' | 'horizontal';

/**
 * A half-shape sits on one side of a centre axis; the player draws the mirrored half on the
 * other side in one stroke. `half` is the GIVEN outline as an open polyline in normalized
 * [0,1] space, already oriented for this round's axis: its first and last points lie ON the
 * axis (x = 0.5 for a vertical axis, y = 0.5 for a horizontal one) so the two halves join
 * cleanly. The mirror target is `half` reflected across the axis.
 */
export interface SymmetryRound extends BaseRound {
  name: string;
  axis: SymmetryAxis;
  half: Vec[];
  tolMatch: number; // chamfer error (÷ shape extent) at which the mirror metric hits 0
  tolAnchor: number; // endpoint gap (÷ shape extent) at which the anchor metric hits 0
}

interface SymmetryConfig {
  templates: string[];
  axes: SymmetryAxis[];
  tolMatch: number;
  tolAnchor: number;
}

const RESAMPLE = 64;

// --- Half-shape templates: canonical LEFT halves (open polylines, endpoints on x = 0.5,
// bulging into x < 0.5). Horizontal-axis rounds reuse the same templates transposed into a
// top half (see toTopHalf), so one authored set drives both axes. ---
function arcHalf(samples = 16, r = 0.38): Vec[] {
  // Left semicircle from the bottom axis point up through the left to the top axis point.
  return Array.from({ length: samples }, (_, i) => {
    const a = (Math.PI / 2) + (i / (samples - 1)) * Math.PI; // 90° → 270°
    return { x: 0.5 + r * Math.cos(a), y: 0.5 + r * Math.sin(a) };
  });
}

const TEMPLATES: Record<string, Vec[]> = {
  triangle: [
    { x: 0.5, y: 0.14 },
    { x: 0.16, y: 0.86 },
    { x: 0.5, y: 0.86 },
  ],
  leaf: [
    { x: 0.5, y: 0.12 },
    { x: 0.26, y: 0.3 },
    { x: 0.16, y: 0.5 },
    { x: 0.26, y: 0.7 },
    { x: 0.5, y: 0.88 },
  ],
  arc: arcHalf(),
  bell: [
    { x: 0.5, y: 0.86 },
    { x: 0.18, y: 0.82 },
    { x: 0.24, y: 0.4 },
    { x: 0.5, y: 0.14 },
  ],
  bracket: [
    { x: 0.5, y: 0.16 },
    { x: 0.22, y: 0.16 },
    { x: 0.22, y: 0.5 },
    { x: 0.36, y: 0.5 },
    { x: 0.36, y: 0.84 },
    { x: 0.5, y: 0.84 },
  ],
  spike: [
    { x: 0.5, y: 0.12 },
    { x: 0.3, y: 0.3 },
    { x: 0.44, y: 0.5 },
    { x: 0.2, y: 0.7 },
    { x: 0.5, y: 0.88 },
  ],
};

/** Transpose a left-half template (endpoints on x=0.5) into a top-half (endpoints on y=0.5). */
const toTopHalf = (pts: Vec[]): Vec[] => pts.map((p) => ({ x: p.y, y: p.x }));

// Linear-falloff tolerances, normalized by the full shape's extent, so scores stay
// comparable across template sizes. Chamfer error 0.06·extent ≈ a tidy mirror; the metric
// reaches 0 at tolMatch. Endpoints landing 0.05·extent off the axis anchors cost the anchor
// metric proportionally.
export const symmetryConfig: Record<DifficultyId, SymmetryConfig> = {
  easy: { templates: ['triangle', 'leaf', 'arc'], axes: ['vertical'], tolMatch: 0.3, tolAnchor: 0.24 },
  medium: { templates: ['leaf', 'arc', 'bell', 'bracket'], axes: ['vertical', 'horizontal'], tolMatch: 0.22, tolAnchor: 0.18 },
  hard: { templates: ['bell', 'bracket', 'spike', 'arc'], axes: ['vertical', 'horizontal'], tolMatch: 0.16, tolAnchor: 0.13 },
};

const promptFor = (axis: SymmetryAxis): string =>
  axis === 'vertical'
    ? 'Draw the mirror image across the line'
    : 'Draw the mirror image below the line';

/** Build one round for a named template + axis at a difficulty (deterministic). */
export function symmetryRound(
  name: string,
  axis: SymmetryAxis,
  difficulty: DifficultyId,
  index = 0,
): SymmetryRound {
  const cfg = symmetryConfig[difficulty];
  const base = TEMPLATES[name];
  const half = axis === 'vertical' ? base.map((p) => ({ ...p })) : toTopHalf(base);
  return {
    index,
    name,
    axis,
    half,
    prompt: promptFor(axis),
    tolMatch: cfg.tolMatch,
    tolAnchor: cfg.tolAnchor,
  };
}

export function createSymmetryRounds(difficulty: DifficultyId, seed?: number): SymmetryRound[] {
  const cfg = symmetryConfig[difficulty];
  const rnd = () => Math.random();
  const names = pickNoRepeat(cfg.templates, 5, (n) => n, rnd);
  return Array.from({ length: 5 }, (_, index) => {
    const axis = cfg.axes[Math.floor(rnd() * cfg.axes.length)];
    return symmetryRound(names[index], axis, difficulty, index);
  });
}

/** Centre-axis position in pixels (an x for a vertical axis, a y for a horizontal one). */
export function axisPositionPx(round: SymmetryRound, size: Size): number {
  const c = scaleShape([{ x: 0.5, y: 0.5 }], size.width)[0];
  return round.axis === 'vertical' ? c.x : c.y;
}

const reflect = (p: Vec, round: SymmetryRound, axisPx: number): Vec =>
  round.axis === 'vertical' ? { x: 2 * axisPx - p.x, y: p.y } : { x: p.x, y: 2 * axisPx - p.y };

/** The GIVEN half in pixel space. */
export function givenHalfPx(round: SymmetryRound, size: Size): Vec[] {
  return scaleShape(round.half, size.width);
}

/** The ideal mirror the player is trying to draw, in pixel space. */
export function mirrorTargetPx(round: SymmetryRound, size: Size): Vec[] {
  const axisPx = axisPositionPx(round, size);
  return givenHalfPx(round, size).map((p) => reflect(p, round, axisPx));
}

export function scoreSymmetry(stroke: Stroke, round: SymmetryRound, size: Size): RoundScore {
  const target = mirrorTargetPx(round, size);
  const given = givenHalfPx(round, size);
  const player = toVecs(stroke);

  // Normalize errors by the full (given + mirrored) shape's extent so scoring is scale-free.
  const bb = boundingBox([...given, ...target]);
  const extent = Math.hypot(bb.width, bb.height) || 1;

  // Mirror match: chamfer distance between the player's curve and the ideal mirror, each
  // resampled to a common density so uneven sampling can't skew it.
  const pr = resampleOpen(player, RESAMPLE);
  const tr = resampleOpen(target, RESAMPLE);
  const matchErr = polylineChamfer(pr, tr) / extent;

  // Axis anchors: did the player's two ends meet the axis where the shape closes? Compare the
  // stroke's endpoints to the target's endpoints, order-independent (either drawing direction).
  const pA = player[0];
  const pB = player[player.length - 1];
  const tA = target[0];
  const tB = target[target.length - 1];
  const straightGap = (dist(pA, tA) + dist(pB, tB)) / 2;
  const swappedGap = (dist(pA, tB) + dist(pB, tA)) / 2;
  const anchorErr = Math.min(straightGap, swappedGap) / extent;

  return composeScore(
    [
      metric('mirror', 'Mirror', linearFalloff(matchErr, round.tolMatch), 0.7),
      metric('anchors', 'Axis anchors', linearFalloff(anchorErr, round.tolAnchor), 0.3),
    ],
    {
      matchError: matchErr,
      anchorError: anchorErr,
      matchPx: matchErr * extent,
      anchorPx: anchorErr * extent,
    },
  );
}
