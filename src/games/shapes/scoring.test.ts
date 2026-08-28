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
