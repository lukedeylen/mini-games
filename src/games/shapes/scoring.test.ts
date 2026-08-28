import { describe, it, expect } from '@jest/globals';
import { scoreShapes, createShapesRounds, type ShapesRound } from './scoring';
import { shapesConfig } from './scoring';
import type { DifficultyId } from '@/games/_engine/types';
import type { Stroke } from '@/lib/stroke';

const size = { width: 300, height: 300 };

function stroke(vs: { x: number; y: number }[]): Stroke {
  return { points: vs.map((v, i) => ({ ...v, t: i * 8 })) };
}

function edge(a: { x: number; y: number }, b: { x: number; y: number }, n: number) {
  return Array.from({ length: n }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n }));
}

function squareStroke(): Stroke {
  const c = [
    { x: 60, y: 60 },
    { x: 240, y: 60 },
    { x: 240, y: 240 },
    { x: 60, y: 240 },
  ];
  return stroke([...edge(c[0], c[1], 20), ...edge(c[1], c[2], 20), ...edge(c[2], c[3], 20), ...edge(c[3], c[0], 20), c[0]]);
}

function circleStroke(): Stroke {
  const n = 80;
  return stroke(
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return { x: 150 + 90 * Math.cos(a), y: 150 + 90 * Math.sin(a) };
    }),
  );
}

// Edge with a mid-span bulge perpendicular to a→b, to simulate a bowed (non-straight) side.
function bowedEdge(a: { x: number; y: number }, b: { x: number; y: number }, n: number, bow: number) {
  const nx = -(b.y - a.y);
  const ny = b.x - a.x;
  const len = Math.hypot(nx, ny) || 1;
  return Array.from({ length: n }, (_, i) => {
    const t = i / n;
    const off = bow * Math.sin(Math.PI * t);
    return { x: a.x + (b.x - a.x) * t + (nx / len) * off, y: a.y + (b.y - a.y) * t + (ny / len) * off };
  });
}
function wavySquareStroke(bow: number): Stroke {
  const c = [ { x: 60, y: 60 }, { x: 240, y: 60 }, { x: 240, y: 240 }, { x: 60, y: 240 } ];
  return stroke([...bowedEdge(c[0], c[1], 20, bow), ...bowedEdge(c[1], c[2], 20, bow), ...bowedEdge(c[2], c[3], 20, bow), ...bowedEdge(c[3], c[0], 20, bow), c[0]]);
}
function ngonStroke(n: number, r = 90): Stroke {
  const c = Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; return { x: 150 + r * Math.cos(a), y: 150 + r * Math.sin(a) }; });
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) pts.push(...edge(c[i], c[(i + 1) % n], 18));
  pts.push(c[0]);
  return stroke(pts);
}

const cfg = shapesConfig.easy;
const squareRound: ShapesRound = { index: 0, kind: 'square', prompt: '', ...cfg };
const circleRound: ShapesRound = { index: 0, kind: 'circle', prompt: '', ...cfg };

describe('scoreShapes', () => {
  it('scores a clean square highly', () => {
    expect(scoreShapes(squareStroke(), squareRound, size).total).toBeGreaterThan(80);
  });

  it('scores a clean circle highly on roundness', () => {
    const score = scoreShapes(circleStroke(), circleRound, size);
    const roundness = score.metrics.find((m) => m.key === 'roundness')!;
    expect(roundness.value).toBeGreaterThan(85);
    expect(score.total).toBeGreaterThan(80);
  });

  it('scores a circle drawn for a square prompt poorly on equal sides', () => {
    const score = scoreShapes(circleStroke(), squareRound, size);
    expect(score.total).toBeLessThan(scoreShapes(squareStroke(), squareRound, size).total);
  });
});

describe('scoreShapes — straight edges matter (not just corner placement)', () => {
  const medSquare: ShapesRound = { index: 0, kind: 'square', prompt: '', ...shapesConfig.medium };

  it('rewards straight edges on a clean square', () => {
    const edges = scoreShapes(squareStroke(), medSquare, size).metrics.find((m) => m.key === 'edges')!;
    expect(edges.value).toBeGreaterThan(90);
  });

  it('penalises a square with good corners but bowed edges', () => {
    const clean = scoreShapes(squareStroke(), medSquare, size).total;
    const wavy = scoreShapes(wavySquareStroke(22), medSquare, size);
    const wavyEdges = wavy.metrics.find((m) => m.key === 'edges')!;
    expect(wavyEdges.value).toBeLessThan(35); // the edges metric collapses
    expect(clean - wavy.total).toBeGreaterThan(20); // and it clearly drags the total down
  });
});

describe('scoreShapes — extra hard-mode polygons', () => {
  it('offers pentagon and hexagon on hard', () => {
    expect(shapesConfig.hard.kinds).toContain('pentagon');
    expect(shapesConfig.hard.kinds).toContain('hexagon');
  });

  it('scores a clean pentagon and hexagon highly', () => {
    const hardPent: ShapesRound = { index: 0, kind: 'pentagon', prompt: '', ...shapesConfig.hard };
    const hardHex: ShapesRound = { index: 0, kind: 'hexagon', prompt: '', ...shapesConfig.hard };
    expect(scoreShapes(ngonStroke(5), hardPent, size).total).toBeGreaterThan(75);
    expect(scoreShapes(ngonStroke(6), hardHex, size).total).toBeGreaterThan(75);
  });
});

describe('createShapesRounds — variety', () => {
  const diffs: DifficultyId[] = ['easy', 'medium', 'hard'];
  it('never repeats the same shape in consecutive rounds', () => {
    for (const d of diffs) {
      for (let run = 0; run < 40; run++) {
        const rounds = createShapesRounds(d);
        for (let i = 1; i < rounds.length; i++) {
          expect(rounds[i].kind).not.toBe(rounds[i - 1].kind);
        }
      }
    }
  });
});
