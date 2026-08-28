import { Vec, dist } from './vector';
import { distToSegment } from './polygon';

/**
 * Resample an OPEN polyline to `count` points evenly spaced by arc length. Unlike
 * `resampleClosed`, the endpoints are preserved (the first and last samples land exactly
 * on the first and last input points). Used to compare two freehand curves fairly,
 * independent of how densely each was sampled.
 */
export function resampleOpen(points: Vec[], count: number): Vec[] {
  if (count < 2 || points.length < 2) return points.slice(0, Math.max(1, count));
  const seg: number[] = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const d = dist(points[i], points[i + 1]);
    seg.push(d);
    total += d;
  }
  if (total < 1e-9) return Array.from({ length: count }, () => ({ ...points[0] }));
  const step = total / (count - 1);
  const out: Vec[] = [];
  let segIdx = 0;
  let segStart = 0;
  for (let i = 0; i < count; i++) {
    const target = i * step;
    while (segIdx < seg.length - 1 && segStart + seg[segIdx] < target) {
      segStart += seg[segIdx];
      segIdx++;
    }
    const t = seg[segIdx] > 1e-9 ? (target - segStart) / seg[segIdx] : 0;
    const a = points[segIdx];
    const b = points[segIdx + 1];
    out.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
  }
  return out;
}

/** Shortest distance from point `p` to an OPEN polyline (nearest of its segments). */
export function pointToPolylineDist(p: Vec, poly: Vec[]): number {
  if (poly.length === 0) return Infinity;
  if (poly.length === 1) return dist(p, poly[0]);
  let min = Infinity;
  for (let i = 0; i < poly.length - 1; i++) {
    const d = distToSegment(p, poly[i], poly[i + 1]);
    if (d < min) min = d;
  }
  return min;
}

/**
 * Symmetric chamfer distance between two open polylines: the mean of (mean nearest-distance
 * from every point of `a` to polyline `b`) and the reverse. A robust "how close are these two
 * curves" measure that doesn't blow up if the two curves are sampled at different densities.
 * Resample both curves to a common point count first for the most stable result.
 */
export function polylineChamfer(a: Vec[], b: Vec[]): number {
  if (a.length === 0 || b.length === 0) return Infinity;
  const ab = a.reduce((s, p) => s + pointToPolylineDist(p, b), 0) / a.length;
  const ba = b.reduce((s, p) => s + pointToPolylineDist(p, a), 0) / b.length;
  return (ab + ba) / 2;
}
