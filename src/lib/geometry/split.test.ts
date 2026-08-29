import { describe, it, expect } from '@jest/globals';
import {
  pointInPolygon,
  splitPolygonByPolyline,
  turningWiggle,
  polygonArea,
  type Vec,
} from './index';

const square: Vec[] = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 100 },
  { x: 0, y: 100 },
];

// A vertical cut at x, running from above the square to below it (both ends outside).
const vCut = (x: number): Vec[] => [
  { x, y: -10 },
  { x, y: 110 },
];

describe('pointInPolygon', () => {
  it('detects inside and outside', () => {
    expect(pointInPolygon({ x: 50, y: 50 }, square)).toBe(true);
    expect(pointInPolygon({ x: 150, y: 50 }, square)).toBe(false);
    expect(pointInPolygon({ x: 50, y: -5 }, square)).toBe(false);
  });
});

describe('splitPolygonByPolyline — clean cuts', () => {
  it('halves a square with a centered vertical cut', () => {
    const split = splitPolygonByPolyline(square, vCut(50))!;
    expect(split).not.toBeNull();
    expect(split.imbalance).toBeLessThan(1e-6);
    expect(split.areaA).toBeCloseTo(5000, 6);
    expect(split.areaA + split.areaB).toBeCloseTo(10000, 6);
    expect(split.crossings).toHaveLength(2);
  });

  it('reports high imbalance for an off-center cut', () => {
    const split = splitPolygonByPolyline(square, vCut(20))!;
    expect(split.imbalance).toBeGreaterThan(0.5);
    expect(split.areaA + split.areaB).toBeCloseTo(10000, 6);
  });

  it('halves a square with a diagonal cut through opposite corners', () => {
    const diag: Vec[] = [
      { x: -10, y: -10 },
      { x: 110, y: 110 },
    ];
    const split = splitPolygonByPolyline(square, diag)!;
    expect(split.imbalance).toBeLessThan(1e-6);
    expect(split.areaA).toBeCloseTo(5000, 5);
  });

  it('splits by a CURVED cut and conserves total area', () => {
    // An arc that enters the top edge and exits the bottom edge, bowing to the right.
    const arc: Vec[] = Array.from({ length: 24 }, (_, i) => {
      const y = -10 + (120 * i) / 23;
      const x = 50 + 25 * Math.sin((Math.PI * (y + 10)) / 120);
      return { x, y };
    });
    const split = splitPolygonByPolyline(square, arc)!;
    expect(split).not.toBeNull();
    expect(split.areaA + split.areaB).toBeCloseTo(polygonArea(square), 4);
    // A cut that bows out is not a true halving — it should register real imbalance.
    expect(split.imbalance).toBeGreaterThan(0.1);
  });

  it('a gently curved cut near the centre still scores as near-balanced', () => {
    // Small bow — a "curved but fair" cut a player following a banana's spine might draw.
    const arc: Vec[] = Array.from({ length: 24 }, (_, i) => {
      const y = -10 + (120 * i) / 23;
      const x = 50 + 4 * Math.sin((Math.PI * (y + 10)) / 120);
      return { x, y };
    });
    const split = splitPolygonByPolyline(square, arc)!;
    expect(split.imbalance).toBeLessThan(0.1);
    expect(split.areaA + split.areaB).toBeCloseTo(10000, 4);
  });
});

describe('splitPolygonByPolyline — rejects incomplete cuts', () => {
  it('returns null when the cut stops inside the shape (one crossing)', () => {
    const stub: Vec[] = [
      { x: 50, y: -10 },
      { x: 50, y: 50 },
    ];
    expect(splitPolygonByPolyline(square, stub)).toBeNull();
  });

  it('returns null when the cut misses the shape entirely (no crossings)', () => {
    const outside: Vec[] = [
      { x: 200, y: -10 },
      { x: 200, y: 110 },
    ];
    expect(splitPolygonByPolyline(square, outside)).toBeNull();
  });

  it('returns null when the cut lies wholly inside (no crossings)', () => {
    const inside: Vec[] = [
      { x: 40, y: 40 },
      { x: 60, y: 60 },
    ];
    expect(splitPolygonByPolyline(square, inside)).toBeNull();
  });
});

describe('turningWiggle', () => {
  it('is ~0 for a straight line', () => {
    expect(turningWiggle([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }])).toBeLessThan(1e-9);
  });

  it('is small for a smooth one-way curve', () => {
    const arc = Array.from({ length: 20 }, (_, i) => {
      const a = (Math.PI / 2) * (i / 19);
      return { x: 50 * Math.cos(a), y: 50 * Math.sin(a) };
    });
    expect(turningWiggle(arc)).toBeLessThan(0.05);
  });

  it('is large for a zigzag that doubles back', () => {
    const zig: Vec[] = [
      { x: 0, y: 0 },
      { x: 10, y: 10 },
      { x: 20, y: 0 },
      { x: 30, y: 10 },
      { x: 40, y: 0 },
    ];
    expect(turningWiggle(zig)).toBeGreaterThan(2);
  });
});
