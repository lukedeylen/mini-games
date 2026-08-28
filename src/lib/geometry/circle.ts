import { Vec } from './vector';

export interface FittedCircle {
  center: Vec;
  radius: number;
}

/** Solve a 3x3 linear system by Cramer's rule. Returns null if near-singular. */
function solve3x3(m: number[][], b: number[]): number[] | null {
  const det = (a: number[][]) =>
    a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) -
    a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) +
    a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const d = det(m);
  if (Math.abs(d) < 1e-12) return null;
  const col = (i: number) => m.map((row, r) => row.map((v, cix) => (cix === i ? b[r] : v)));
  return [det(col(0)) / d, det(col(1)) / d, det(col(2)) / d];
}

/**
 * Algebraic (Kåsa) least-squares circle fit. Fits x² + y² = A·x + B·y + C, then
 * center = (A/2, B/2), r = √(C + A²/4 + B²/4).
 */
export function fitCircle(points: Vec[]): FittedCircle {
  let Sx = 0;
  let Sy = 0;
  let Sxx = 0;
  let Syy = 0;
  let Sxy = 0;
  let Sxz = 0;
  let Syz = 0;
  let Sz = 0;
  const n = points.length;
  for (const p of points) {
    const z = p.x * p.x + p.y * p.y;
    Sx += p.x;
    Sy += p.y;
    Sxx += p.x * p.x;
    Syy += p.y * p.y;
    Sxy += p.x * p.y;
    Sxz += p.x * z;
    Syz += p.y * z;
    Sz += z;
  }
  const m = [
    [Sxx, Sxy, Sx],
    [Sxy, Syy, Sy],
    [Sx, Sy, n],
  ];
  const rhs = [Sxz, Syz, Sz];
  const sol = solve3x3(m, rhs);
  if (!sol) {
    // Degenerate (e.g. collinear): fall back to a centroid + mean radius.
    const cx = Sx / n;
    const cy = Sy / n;
    let r = 0;
    for (const p of points) r += Math.hypot(p.x - cx, p.y - cy);
    return { center: { x: cx, y: cy }, radius: r / n };
  }
  const [A, B, C] = sol;
  const center = { x: A / 2, y: B / 2 };
  const radius = Math.sqrt(Math.max(0, C + (A * A) / 4 + (B * B) / 4));
  return { center, radius };
}

/**
 * Radial consistency = coefficient of variation of the point radii about a center
 * (std / mean). 0 = perfectly round. This is the core "roundness" measure.
 */
export function radialCV(points: Vec[], center: Vec): number {
  const radii = points.map((p) => Math.hypot(p.x - center.x, p.y - center.y));
  const mean = radii.reduce((a, b) => a + b, 0) / radii.length;
  if (mean < 1e-9) return 1;
  const variance = radii.reduce((a, r) => a + (r - mean) ** 2, 0) / radii.length;
  return Math.sqrt(variance) / mean;
}
