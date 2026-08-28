import { Vec, dist, sub, dot, len, toDegrees } from './vector';

/** Resample a closed polyline to `count` points evenly spaced by arc length. */
export function resampleClosed(points: Vec[], count: number): Vec[] {
  if (points.length < 2) return points.slice();
  const pts = [...points, points[0]]; // close the loop
  const seg: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = dist(pts[i], pts[i + 1]);
    seg.push(d);
    total += d;
  }
  if (total < 1e-9) return points.slice(0, count);
  const step = total / count;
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
    const a = pts[segIdx];
    const b = pts[segIdx + 1];
    out.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
  }
  return out;
}

/** Turning angle (radians) at index i using a symmetric window. */
function turning(pts: Vec[], i: number, w: number): number {
  const n = pts.length;
  const prev = pts[(i - w + n) % n];
  const next = pts[(i + w) % n];
  const cur = pts[i];
  const a = sub(cur, prev);
  const b = sub(next, cur);
  const la = len(a);
  const lb = len(b);
  if (la < 1e-9 || lb < 1e-9) return 0;
  const cos = Math.max(-1, Math.min(1, dot(a, b) / (la * lb)));
  return Math.acos(cos); // 0 = straight, larger = sharper corner
}

/**
 * Detect `n` corners of a closed freehand stroke by picking the `n` highest-curvature
 * points, spread out so we don't cluster on one sharp bend. Approximate but robust for
 * hand-drawn polygons; tune M/window against real strokes.
 */
export function detectCorners(points: Vec[], n: number): Vec[] {
  const M = Math.max(n * 12, 48);
  const rs = resampleClosed(points, M);
  const w = Math.max(2, Math.round(M / (n * 4)));
  const scored = rs.map((p, i) => ({ i, p, k: turning(rs, i, w) }));
  const minGap = Math.floor(M / n / 2);
  const chosen: { i: number; p: Vec; k: number }[] = [];
  for (const cand of [...scored].sort((a, b) => b.k - a.k)) {
    if (chosen.every((c) => Math.min(Math.abs(c.i - cand.i), M - Math.abs(c.i - cand.i)) >= minGap)) {
      chosen.push(cand);
    }
    if (chosen.length === n) break;
  }
  return chosen.sort((a, b) => a.i - b.i).map((c) => c.p);
}

/** Interior angles (degrees) at each corner of a closed polygon. */
export function interiorAngles(corners: Vec[]): number[] {
  const n = corners.length;
  return corners.map((v, i) => {
    const prev = corners[(i - 1 + n) % n];
    const next = corners[(i + 1) % n];
    const a = sub(prev, v);
    const b = sub(next, v);
    const la = len(a);
    const lb = len(b);
    if (la < 1e-9 || lb < 1e-9) return 0;
    const cos = Math.max(-1, Math.min(1, dot(a, b) / (la * lb)));
    return toDegrees(Math.acos(cos));
  });
}

/** Side lengths (closed) between consecutive corners. */
export function sideLengths(corners: Vec[]): number[] {
  const n = corners.length;
  return corners.map((v, i) => dist(v, corners[(i + 1) % n]));
}

/** Coefficient of variation (std/mean) of a set of numbers — used for "are these equal?". */
export function coefficientOfVariation(values: number[]): number {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  if (Math.abs(mean) < 1e-9) return 1;
  const variance = values.reduce((a, v) => a + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance) / mean;
}
