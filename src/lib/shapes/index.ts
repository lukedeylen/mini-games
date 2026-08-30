import type { Vec } from '@/lib/geometry';

export type ShapeSource = 'regular' | 'familiar' | 'random';

export interface ShapePolygon {
  id: string;
  name: string;
  source: ShapeSource;
  /** Vertices in normalized [0,1] space (y down). */
  points: Vec[];
}

// --- seeded RNG (mulberry32) — deterministic, for reproducible daily challenges ---
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;

/** Regular n-gon centered at 0.5 with radius r, first vertex at the top. */
function regularPolygon(n: number, r = 0.45, rotation = -Math.PI / 2): Vec[] {
  return Array.from({ length: n }, (_, i) => {
    const a = rotation + (i / n) * TAU;
    return { x: 0.5 + r * Math.cos(a), y: 0.5 + r * Math.sin(a) };
  });
}

// --- Regular shapes ---
export const regularShapes: ShapePolygon[] = [
  { id: 'square', name: 'Square', source: 'regular', points: [
    { x: 0.12, y: 0.12 }, { x: 0.88, y: 0.12 }, { x: 0.88, y: 0.88 }, { x: 0.12, y: 0.88 },
  ] },
  { id: 'circle', name: 'Circle', source: 'regular', points: regularPolygon(64) },
  { id: 'triangle', name: 'Triangle', source: 'regular', points: regularPolygon(3) },
  { id: 'pentagon', name: 'Pentagon', source: 'regular', points: regularPolygon(5) },
  { id: 'hexagon', name: 'Hexagon', source: 'regular', points: regularPolygon(6) },
];

// --- Familiar-object silhouettes (authored in normalized [0,1]) ---
function star(spikes = 5, outer = 0.46, inner = 0.2): Vec[] {
  const pts: Vec[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i / (spikes * 2)) * TAU;
    pts.push({ x: 0.5 + r * Math.cos(a), y: 0.5 + r * Math.sin(a) });
  }
  return pts;
}

function heart(samples = 48): Vec[] {
  const raw: Vec[] = [];
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * TAU;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    raw.push({ x, y });
  }
  return normalize(raw);
}

/** Scale/translate raw points into the normalized [0.08, 0.92] box, preserving aspect. */
function normalize(raw: Vec[]): Vec[] {
  const xs = raw.map((p) => p.x);
  const ys = raw.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  const pad = 0.08;
  const scale = (1 - 2 * pad) / span;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return raw.map((p) => ({ x: 0.5 + (p.x - cx) * scale, y: 0.5 + (p.y - cy) * scale }));
}

/**
 * The familiar-object deck. Every shape here is authored convex or only mildly concave so at
 * least one clean straight cut halves it (a hard requirement for Divide's splitter — see
 * docs/06 §5 and games/divide/daily.ts). New everyday objects power the Daily's "surprise, with
 * the occasional wink"; the guard test (divide/daily.test.ts) fails the build if one ever slips
 * past that requirement.
 */
export const familiarShapes: ShapePolygon[] = [
  { id: 'star', name: 'Star', source: 'familiar', points: star() },
  { id: 'heart', name: 'Heart', source: 'familiar', points: heart() },
  { id: 'house', name: 'House', source: 'familiar', points: [
    { x: 0.16, y: 0.92 }, { x: 0.16, y: 0.46 }, { x: 0.5, y: 0.14 },
    { x: 0.84, y: 0.46 }, { x: 0.84, y: 0.92 },
  ] },
  { id: 'arrow', name: 'Arrow', source: 'familiar', points: [
    { x: 0.1, y: 0.36 }, { x: 0.55, y: 0.36 }, { x: 0.55, y: 0.18 }, { x: 0.9, y: 0.5 },
    { x: 0.55, y: 0.82 }, { x: 0.55, y: 0.64 }, { x: 0.1, y: 0.64 },
  ] },
  { id: 'plus', name: 'Plus', source: 'familiar', points: [
    { x: 0.38, y: 0.1 }, { x: 0.62, y: 0.1 }, { x: 0.62, y: 0.38 }, { x: 0.9, y: 0.38 },
    { x: 0.9, y: 0.62 }, { x: 0.62, y: 0.62 }, { x: 0.62, y: 0.9 }, { x: 0.38, y: 0.9 },
    { x: 0.38, y: 0.62 }, { x: 0.1, y: 0.62 }, { x: 0.1, y: 0.38 }, { x: 0.38, y: 0.38 },
  ] },
  { id: 'bus', name: 'Bus', source: 'familiar', points: [
    { x: 0.06, y: 0.34 }, { x: 0.82, y: 0.34 }, { x: 0.92, y: 0.44 }, { x: 0.92, y: 0.70 }, { x: 0.06, y: 0.70 },
  ] },
  { id: 'banana', name: 'Banana', source: 'familiar', points: [
    { x: 0.14, y: 0.30 }, { x: 0.30, y: 0.22 }, { x: 0.52, y: 0.24 }, { x: 0.72, y: 0.34 }, { x: 0.86, y: 0.52 },
    { x: 0.80, y: 0.60 }, { x: 0.66, y: 0.48 }, { x: 0.48, y: 0.42 }, { x: 0.30, y: 0.42 }, { x: 0.18, y: 0.44 },
  ] },
  { id: 'leaf', name: 'Leaf', source: 'familiar', points: [
    { x: 0.20, y: 0.50 }, { x: 0.38, y: 0.26 }, { x: 0.62, y: 0.20 }, { x: 0.80, y: 0.34 }, { x: 0.80, y: 0.50 },
    { x: 0.62, y: 0.74 }, { x: 0.38, y: 0.80 }, { x: 0.20, y: 0.66 },
  ] },
  { id: 'fish', name: 'Fish', source: 'familiar', points: [
    { x: 0.10, y: 0.50 }, { x: 0.30, y: 0.32 }, { x: 0.58, y: 0.30 }, { x: 0.74, y: 0.42 },
    { x: 0.90, y: 0.30 }, { x: 0.90, y: 0.70 }, { x: 0.74, y: 0.58 }, { x: 0.58, y: 0.70 }, { x: 0.30, y: 0.68 },
  ] },
  { id: 'apple', name: 'Apple', source: 'familiar', points: [
    { x: 0.50, y: 0.20 }, { x: 0.66, y: 0.22 }, { x: 0.80, y: 0.34 }, { x: 0.82, y: 0.56 }, { x: 0.70, y: 0.78 },
    { x: 0.54, y: 0.84 }, { x: 0.46, y: 0.84 }, { x: 0.30, y: 0.78 }, { x: 0.18, y: 0.56 }, { x: 0.20, y: 0.34 }, { x: 0.34, y: 0.22 },
  ] },
  { id: 'boot', name: 'Boot', source: 'familiar', points: [
    { x: 0.28, y: 0.14 }, { x: 0.48, y: 0.14 }, { x: 0.48, y: 0.60 }, { x: 0.84, y: 0.60 }, { x: 0.86, y: 0.80 }, { x: 0.28, y: 0.80 },
  ] },
  { id: 'rocket', name: 'Rocket', source: 'familiar', points: [
    { x: 0.50, y: 0.10 }, { x: 0.64, y: 0.34 }, { x: 0.64, y: 0.70 }, { x: 0.74, y: 0.84 }, { x: 0.26, y: 0.84 },
    { x: 0.36, y: 0.70 }, { x: 0.36, y: 0.34 },
  ] },
  { id: 'mushroom', name: 'Mushroom', source: 'familiar', points: [
    { x: 0.16, y: 0.44 }, { x: 0.34, y: 0.24 }, { x: 0.66, y: 0.24 }, { x: 0.84, y: 0.44 }, { x: 0.62, y: 0.46 },
    { x: 0.62, y: 0.82 }, { x: 0.38, y: 0.82 }, { x: 0.38, y: 0.46 },
  ] },
  { id: 'tree', name: 'Tree', source: 'familiar', points: [
    { x: 0.50, y: 0.12 }, { x: 0.70, y: 0.44 }, { x: 0.60, y: 0.44 }, { x: 0.80, y: 0.72 }, { x: 0.56, y: 0.72 },
    { x: 0.56, y: 0.88 }, { x: 0.44, y: 0.88 }, { x: 0.44, y: 0.72 }, { x: 0.20, y: 0.72 }, { x: 0.40, y: 0.44 }, { x: 0.30, y: 0.44 },
  ] },
  { id: 'egg', name: 'Egg', source: 'familiar', points: [
    { x: 0.50, y: 0.16 }, { x: 0.66, y: 0.24 }, { x: 0.76, y: 0.44 }, { x: 0.74, y: 0.66 }, { x: 0.60, y: 0.82 },
    { x: 0.40, y: 0.82 }, { x: 0.26, y: 0.66 }, { x: 0.24, y: 0.44 }, { x: 0.34, y: 0.24 },
  ] },
  { id: 'key', name: 'Key', source: 'familiar', points: [
    { x: 0.16, y: 0.40 }, { x: 0.34, y: 0.30 }, { x: 0.46, y: 0.40 }, { x: 0.86, y: 0.40 }, { x: 0.86, y: 0.52 },
    { x: 0.78, y: 0.52 }, { x: 0.78, y: 0.60 }, { x: 0.70, y: 0.60 }, { x: 0.70, y: 0.52 }, { x: 0.46, y: 0.52 },
    { x: 0.34, y: 0.62 }, { x: 0.16, y: 0.52 },
  ] },
];

/** A seeded irregular (often concave) polygon with no intuitive symmetry. */
export function generateRandomShape(seed: number): ShapePolygon {
  const rand = mulberry32(seed);
  const n = 6 + Math.floor(rand() * 4); // 6–9 vertices
  const points: Vec[] = [];
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * TAU + (rand() - 0.5) * (TAU / n) * 0.6;
    // Vary radius, occasionally pulling one vertex inward for concavity.
    const concave = rand() < 0.3 ? 0.55 : 1;
    const r = (0.22 + rand() * 0.22) * concave;
    points.push({ x: 0.5 + r * Math.cos(angle), y: 0.5 + r * Math.sin(angle) });
  }
  return { id: `random-${seed}`, name: 'Mystery shape', source: 'random', points };
}

/** Scale a normalized shape into a pixel box of `size`, with padding. */
export function scaleShape(points: Vec[], size: number, pad = size * 0.06): Vec[] {
  const inner = size - 2 * pad;
  return points.map((p) => ({ x: pad + p.x * inner, y: pad + p.y * inner }));
}
