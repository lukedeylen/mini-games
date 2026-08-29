import { Vec, cross, sub, dot } from './vector';
import { polygonArea } from './polygon';

/**
 * Point-in-polygon by ray casting (even-odd rule). Points exactly on an edge are
 * treated as inside/outside inconsistently by design — callers that care about the
 * boundary should use a small margin. Pure, allocation-free.
 */
export function pointInPolygon(p: Vec, poly: Vec[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    const straddles = a.y > p.y !== b.y > p.y;
    if (straddles) {
      const xCross = a.x + ((p.y - a.y) / (b.y - a.y)) * (b.x - a.x);
      if (p.x < xCross) inside = !inside;
    }
  }
  return inside;
}

export interface SegHit {
  point: Vec;
  /** Parameter along the first segment (a→b), in [0,1). */
  tAB: number;
  /** Parameter along the second segment (c→d), in [0,1). */
  tCD: number;
}

/**
 * Intersection of segment a→b with segment c→d, or null if they don't cross (parallel,
 * or the crossing lies outside either segment). Parameters use the half-open range [0,1)
 * so a crossing that lands exactly on a shared endpoint is attributed to a single segment,
 * which keeps crossing counts stable.
 */
export function segmentIntersect(a: Vec, b: Vec, c: Vec, d: Vec): SegHit | null {
  const r = sub(b, a);
  const s = sub(d, c);
  const denom = cross(r, s);
  if (Math.abs(denom) < 1e-9) return null; // parallel or degenerate
  const ca = sub(c, a);
  const tAB = cross(ca, s) / denom;
  const tCD = cross(ca, r) / denom;
  if (tAB < 0 || tAB >= 1 || tCD < 0 || tCD >= 1) return null;
  return { point: { x: a.x + tAB * r.x, y: a.y + tAB * r.y }, tAB, tCD };
}

interface Crossing {
  point: Vec;
  /** Boundary position on the polygon: edgeIndex + tEdge, in [0, poly.length). */
  b: number;
  /** Path position on the cut: segIndex + tSeg, in [0, path.length). */
  s: number;
}

export interface PolylineSplit {
  areaA: number;
  areaB: number;
  total: number;
  /** |areaA − areaB| / total, in [0,1]. 0 = a perfect halving. */
  imbalance: number;
  /** The two boundary-crossing points, in draw order. */
  crossings: [Vec, Vec];
  /** One of the two sub-regions, as a closed polygon (for the reveal to shade). */
  regionA: Vec[];
  /** The drawn cut restricted to inside the shape, in draw order (for smoothness scoring). */
  insidePath: Vec[];
}

/**
 * Split a closed polygon by an OPEN polyline cut. Returns the two areas only when the cut
 * crosses the outline EXACTLY twice — i.e. it enters once and exits once, dividing the shape
 * into two clean pieces. Fewer or more crossings (a cut that stops inside, misses the shape,
 * or a concave shape sliced into 3+ pieces) return null: there is no unambiguous "two halves".
 *
 * The area of one side (regionA) is built explicitly from the shorter boundary arc plus the
 * interior cut; the other side is total − areaA, which is exact and needs no second polygon.
 */
export function splitPolygonByPolyline(poly: Vec[], path: Vec[]): PolylineSplit | null {
  if (poly.length < 3 || path.length < 2) return null;
  const n = poly.length;

  const crossings: Crossing[] = [];
  for (let j = 0; j < path.length - 1; j++) {
    for (let i = 0; i < n; i++) {
      const hit = segmentIntersect(path[j], path[j + 1], poly[i], poly[(i + 1) % n]);
      if (hit) crossings.push({ point: hit.point, b: i + hit.tCD, s: j + hit.tAB });
    }
  }
  if (crossings.length !== 2) return null;

  const [c0, c1] = crossings;
  const lo = c0.b <= c1.b ? c0 : c1; // smaller boundary position
  const hi = c0.b <= c1.b ? c1 : c0;

  // Polygon vertices strictly between the two crossings, going the short way round.
  const innerVerts: Vec[] = [];
  for (let k = Math.floor(lo.b) + 1; k <= Math.floor(hi.b); k++) innerVerts.push(poly[k % n]);

  // Cut points strictly between the crossings, ordered to run from `hi` back to `lo`.
  const sMin = Math.min(lo.s, hi.s);
  const sMax = Math.max(lo.s, hi.s);
  const mid: Vec[] = [];
  for (let j = 0; j < path.length; j++) if (j > sMin && j < sMax) mid.push(path[j]);
  if (hi.s > lo.s) mid.reverse(); // path runs lo→hi, so hi→lo is the reverse

  const regionA = [lo.point, ...innerVerts, hi.point, ...mid];
  const total = polygonArea(poly) || 1;
  const areaA = polygonArea(regionA);
  const areaB = Math.max(0, total - areaA);

  // Interior cut in draw order (path-first crossing → mid → path-second crossing).
  const first = lo.s <= hi.s ? lo : hi;
  const second = lo.s <= hi.s ? hi : lo;
  const midDraw: Vec[] = [];
  for (let j = 0; j < path.length; j++) if (j > sMin && j < sMax) midDraw.push(path[j]);
  const insidePath = [first.point, ...midDraw, second.point];

  return {
    areaA,
    areaB,
    total,
    imbalance: Math.abs(areaA - areaB) / total,
    crossings: [c0.point, c1.point],
    regionA,
    insidePath,
  };
}

/**
 * Turning "wiggle" of a polyline, in radians: total absolute turning minus the absolute net
 * turning. A straight line and a smooth one-way curve both score ~0 (their turning never
 * reverses); a scribble that doubles back racks up turning that cancels in the net, so the
 * difference is large. Used to reward clean cuts — straight OR smoothly curved — over jitter.
 */
export function turningWiggle(pts: Vec[]): number {
  if (pts.length < 3) return 0;
  let total = 0;
  let net = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const v1 = sub(pts[i], pts[i - 1]);
    const v2 = sub(pts[i + 1], pts[i]);
    if ((v1.x === 0 && v1.y === 0) || (v2.x === 0 && v2.y === 0)) continue;
    const ang = Math.atan2(cross(v1, v2), dot(v1, v2));
    total += Math.abs(ang);
    net += ang;
  }
  return total - Math.abs(net);
}
