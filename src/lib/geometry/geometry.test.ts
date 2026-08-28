import { describe, it, expect } from '@jest/globals';
import {
  fitLine,
  angleDiffMod180,
  toDegrees,
  polygonArea,
  areaSplitByLine,
  fitCircle,
  radialCV,
  type Vec,
} from './index';

const unitSquare: Vec[] = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 100 },
  { x: 0, y: 100 },
];

function circlePoints(cx: number, cy: number, r: number, n = 64): Vec[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  });
}

describe('line fitting', () => {
  it('fits a horizontal line to ~0° (mod 180)', () => {
    const pts = [
      { x: 0, y: 10 },
      { x: 50, y: 10.2 },
      { x: 100, y: 9.8 },
    ];
    expect(toDegrees(angleDiffMod180(fitLine(pts).angleRad, 0))).toBeLessThan(2);
  });

  it('fits a vertical line to ~90° (mod 180)', () => {
    const pts = [
      { x: 10, y: 0 },
      { x: 10.1, y: 50 },
      { x: 9.9, y: 100 },
    ];
    expect(toDegrees(angleDiffMod180(fitLine(pts).angleRad, Math.PI / 2))).toBeLessThan(2);
  });

  it('angleDiffMod180 treats reversed lines as equal', () => {
    expect(toDegrees(angleDiffMod180(0, Math.PI))).toBeLessThan(1e-6);
    expect(toDegrees(angleDiffMod180(0, Math.PI / 2))).toBeCloseTo(90, 5);
  });
});

describe('polygon area + split', () => {
  it('computes square area', () => {
    expect(polygonArea(unitSquare)).toBeCloseTo(10000, 5);
  });

  it('splits a square evenly with a centered vertical line', () => {
    const line = { point: { x: 50, y: 50 }, dir: { x: 0, y: 1 } };
    const split = areaSplitByLine(unitSquare, line);
    expect(split.imbalance).toBeLessThan(0.001);
    expect(split.positive).toBeCloseTo(5000, 3);
  });

  it('reports high imbalance for an off-center cut', () => {
    const line = { point: { x: 20, y: 50 }, dir: { x: 0, y: 1 } };
    const split = areaSplitByLine(unitSquare, line);
    expect(split.imbalance).toBeGreaterThan(0.5);
  });
});

describe('circle fitting', () => {
  it('recovers center and radius', () => {
    const c = fitCircle(circlePoints(120, 80, 40));
    expect(c.center.x).toBeCloseTo(120, 1);
    expect(c.center.y).toBeCloseTo(80, 1);
    expect(c.radius).toBeCloseTo(40, 1);
  });

  it('has near-zero radial CV for a perfect circle', () => {
    const pts = circlePoints(0, 0, 50);
    expect(radialCV(pts, { x: 0, y: 0 })).toBeLessThan(0.01);
  });
});
