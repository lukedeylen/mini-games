import { Vec, dist } from '../geometry';

/** A single sampled input point. `t` = ms since the stroke began. */
export interface Point {
  x: number;
  y: number;
  t: number;
}

/** One finger stroke — the entire input for a round. */
export interface Stroke {
  points: Point[];
}

export const toVecs = (stroke: Stroke): Vec[] => stroke.points.map((p) => ({ x: p.x, y: p.y }));

/** Total path length of the stroke. */
export function strokeLength(stroke: Stroke): number {
  const p = stroke.points;
  let d = 0;
  for (let i = 1; i < p.length; i++) d += dist(p[i - 1], p[i]);
  return d;
}

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export function boundingBox(points: Vec[]): BoundingBox {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}

/**
 * Closure ratio in [0,∞): gap between the first and last point relative to the path
 * length. 0 = perfectly closed. Used to reward shapes whose ends meet.
 */
export function closureRatio(stroke: Stroke): number {
  const p = stroke.points;
  if (p.length < 2) return 1;
  const gap = dist(p[0], p[p.length - 1]);
  const path = strokeLength(stroke) || 1;
  return gap / path;
}
