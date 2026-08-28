import type { BaseRound, DifficultyId, RoundScore, Size } from '@/games/_engine/types';
import { composeScore, linearFalloff, metric } from '@/games/_engine/scoring';
import { toVecs, type Stroke } from '@/lib/stroke';
import { centroid, polygonCentroid, polygonArea, dist, type Vec } from '@/lib/geometry';
import {
  regularShapes,
  familiarShapes,
  generateRandomShape,
  scaleShape,
  type ShapePolygon,
} from '@/lib/shapes';
import { pickNoRepeat } from '@/games/_engine/select';

/**
 * Mark the centre of a shown shape. The "true" centre is the polygon's area centroid (its
 * centre of mass), and the mark is the centroid of the player's tap/tiny stroke. Pure
 * distance-to-centre scoring — the fastest game in the set.
 */
export interface MidpointRound extends BaseRound {
  shape: ShapePolygon;
  tolDist: number; // mark error ÷ the shape's equivalent radius, at which the metric hits 0
}

interface MidpointConfig {
  pool: 'regular' | 'familiar' | 'random';
  tolDist: number;
}

// Errors are normalized by each shape's equivalent radius R = √(area/π), so the difficulty
// means the same thing whatever the shape's size: a mark off by tolDist·R scores 0. e.g. on
// medium (0.5), being 0.1·R off scores 80; a dead-centre mark is needed for 100.
export const midpointConfig: Record<DifficultyId, MidpointConfig> = {
  easy: { pool: 'regular', tolDist: 0.75 },
  medium: { pool: 'familiar', tolDist: 0.5 },
  hard: { pool: 'random', tolDist: 0.35 },
};

export function createMidpointRounds(difficulty: DifficultyId, seed?: number): MidpointRound[] {
  const cfg = midpointConfig[difficulty];

  let shapes: ShapePolygon[];
  if (cfg.pool === 'regular') shapes = pickNoRepeat(regularShapes, 5, (s) => s.id);
  else if (cfg.pool === 'familiar') shapes = pickNoRepeat(familiarShapes, 5, (s) => s.id);
  else
    shapes = Array.from({ length: 5 }, (_, i) =>
      generateRandomShape(seed !== undefined ? seed + i : Math.floor(Math.random() * 1e9)),
    );

  return Array.from({ length: 5 }, (_, index) => ({
    index,
    shape: shapes[index],
    prompt: 'Tap the centre of the shape',
    tolDist: cfg.tolDist,
  }));
}

/** The true centre (area centroid) of the round's shape, in pixel space. */
export function trueCentrePx(round: MidpointRound, size: Size): Vec {
  return polygonCentroid(scaleShape(round.shape.points, size.width));
}

/** The point the player marked (centroid of their tap/tiny stroke), in pixel space. */
export function markPx(stroke: Stroke): Vec {
  return centroid(toVecs(stroke));
}

export function scoreMidpoint(stroke: Stroke, round: MidpointRound, size: Size): RoundScore {
  const poly = scaleShape(round.shape.points, size.width);
  const truth = polygonCentroid(poly);
  const mark = markPx(stroke);

  const errorPx = dist(mark, truth);
  const radius = Math.sqrt(polygonArea(poly) / Math.PI) || 1;
  const normErr = errorPx / radius;

  return composeScore(
    [metric('accuracy', 'On centre', linearFalloff(normErr, round.tolDist), 1)],
    {
      errorPx,
      normError: normErr,
      radiusPx: radius,
      offsetX: mark.x - truth.x,
      offsetY: mark.y - truth.y,
    },
  );
}
