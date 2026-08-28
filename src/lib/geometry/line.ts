import { Vec, centroid, cross, sub, dist } from './vector';

/** A line as a point it passes through + a unit-ish direction and its orientation angle. */
export interface FittedLine {
  point: Vec; // centroid of the sample
  dir: Vec; // direction vector (unit length)
  angleRad: number; // orientation in (-π, π], undirected meaning is mod π
}

/**
 * Best-fit line through a point cloud via total least squares (PCA on the covariance
 * matrix). Handles vertical lines correctly, unlike ordinary y = mx + b regression.
 */
export function fitLine(points: Vec[]): FittedLine {
  const c = centroid(points);
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const p of points) {
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  const n = Math.max(points.length, 1);
  sxx /= n;
  syy /= n;
  sxy /= n;

  // Largest eigenvalue of the 2x2 covariance, and its eigenvector = principal axis.
  const half = (sxx + syy) / 2;
  const diff = Math.sqrt(((sxx - syy) / 2) ** 2 + sxy * sxy);
  const lambda = half + diff;

  let dir: Vec;
  if (Math.abs(sxy) > 1e-9) {
    dir = { x: sxy, y: lambda - sxx };
  } else {
    // Axis-aligned: pick x if horizontal spread dominates, else y.
    dir = sxx >= syy ? { x: 1, y: 0 } : { x: 0, y: 1 };
  }
  const dl = Math.hypot(dir.x, dir.y) || 1;
  dir = { x: dir.x / dl, y: dir.y / dl };

  return { point: c, dir, angleRad: Math.atan2(dir.y, dir.x) };
}

/** Perpendicular distance from a point to a fitted line. */
export function perpDistance(p: Vec, line: FittedLine): number {
  // |(p - point) × dir| with dir unit length.
  return Math.abs(cross(sub(p, line.point), line.dir));
}

/**
 * Straightness in [0,1]: 1 = perfectly straight. Mean perpendicular deviation of the
 * points from their own best-fit line, normalized by the stroke's overall extent.
 */
export function straightness(points: Vec[]): number {
  if (points.length < 3) return 1;
  const line = fitLine(points);
  let sum = 0;
  for (const p of points) sum += perpDistance(p, line);
  const meanDev = sum / points.length;
  const extent = dist(points[0], points[points.length - 1]) || 1;
  const ratio = meanDev / extent;
  return Math.max(0, 1 - ratio); // 0 deviation → 1; deviation == extent → 0
}
