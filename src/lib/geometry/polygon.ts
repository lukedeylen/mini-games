import { Vec, cross, sub, dist } from './vector';

/** An infinite line expressed as a point it passes through + a direction. */
export interface InfLine {
  point: Vec;
  dir: Vec;
}

/** Signed side of a point relative to a line (>0 one side, <0 the other, 0 on it). */
export const sideOf = (p: Vec, line: InfLine): number => cross(line.dir, sub(p, line.point));

/** Shoelace area of a polygon (absolute value). */
export function polygonArea(poly: Vec[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    a += p.x * q.y - q.x * p.y;
  }
  return Math.abs(a) / 2;
}

/** Shortest distance from point p to segment ab. */
export function distToSegment(p: Vec, a: Vec, b: Vec): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-12) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Shortest distance from point p to the closed polygon outline (nearest edge). */
export function pointToPolygonDist(p: Vec, poly: Vec[]): number {
  let min = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const d = distToSegment(p, poly[i], poly[(i + 1) % poly.length]);
    if (d < min) min = d;
  }
  return min;
}

export function polygonPerimeter(poly: Vec[]): number {
  let per = 0;
  for (let i = 0; i < poly.length; i++) per += dist(poly[i], poly[(i + 1) % poly.length]);
  return per;
}

export function polygonCentroid(poly: Vec[]): Vec {
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const f = p.x * q.y - q.x * p.y;
    a += f;
    cx += (p.x + q.x) * f;
    cy += (p.y + q.y) * f;
  }
  if (Math.abs(a) < 1e-9) {
    // Degenerate: average the vertices.
    const n = poly.length || 1;
    return {
      x: poly.reduce((s, p) => s + p.x, 0) / n,
      y: poly.reduce((s, p) => s + p.y, 0) / n,
    };
  }
  a *= 0.5;
  return { x: cx / (6 * a), y: cy / (6 * a) };
}

/**
 * Clip a polygon to one half-plane of an infinite line (Sutherland–Hodgman).
 * keepPositive = keep the part where sideOf(p) >= 0.
 */
export function clipToHalfPlane(poly: Vec[], line: InfLine, keepPositive: boolean): Vec[] {
  const out: Vec[] = [];
  const inside = (s: number) => (keepPositive ? s >= 0 : s <= 0);
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const nxt = poly[(i + 1) % poly.length];
    const sCur = sideOf(cur, line);
    const sNxt = sideOf(nxt, line);
    const curIn = inside(sCur);
    const nxtIn = inside(sNxt);
    if (curIn) out.push(cur);
    if (curIn !== nxtIn) {
      // Edge crosses the line — add the intersection point.
      const t = sCur / (sCur - sNxt);
      out.push({ x: cur.x + t * (nxt.x - cur.x), y: cur.y + t * (nxt.y - cur.y) });
    }
  }
  return out;
}

export interface AreaSplit {
  positive: number;
  negative: number;
  total: number;
  /** |positive - negative| / total, in [0,1]. 0 = a perfect halving. */
  imbalance: number;
}

/**
 * Split a polygon's AREA by an infinite line into the two half-plane parts.
 * Robust for convex and concave shapes: it measures area per side, never per "piece".
 */
export function areaSplitByLine(poly: Vec[], line: InfLine): AreaSplit {
  const positive = polygonArea(clipToHalfPlane(poly, line, true));
  const negative = polygonArea(clipToHalfPlane(poly, line, false));
  const total = polygonArea(poly) || 1;
  const imbalance = Math.abs(positive - negative) / total;
  return { positive, negative, total, imbalance };
}
