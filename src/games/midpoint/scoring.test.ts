import { describe, it, expect } from '@jest/globals';
import { scoreMidpoint, createMidpointRounds, trueCentrePx, type MidpointRound } from './scoring';
import type { DifficultyId } from '@/games/_engine/types';
import type { Stroke } from '@/lib/stroke';
import { regularShapes, familiarShapes } from '@/lib/shapes';
import type { Vec } from '@/lib/geometry';

const size = { width: 300, height: 300 };

// A tiny stroke (a few points) clustered around a mark point — what a tap/flick produces.
function markStroke(at: Vec): Stroke {
  const pts = [
    { x: at.x, y: at.y },
    { x: at.x + 1.5, y: at.y - 1 },
    { x: at.x - 1, y: at.y + 1.5 },
  ];
  return { points: pts.map((p, i) => ({ ...p, t: i * 6 })) };
}

const roundFor = (id: string, tolDist: number): MidpointRound => ({
  index: 0,
  shape: [...regularShapes, ...familiarShapes].find((s) => s.id === id)!,
  prompt: '',
  tolDist,
});

// A single-point tap — what the surface delivers in 'tap' mode with no drag.
const tap = (at: Vec): Stroke => ({ points: [{ x: at.x, y: at.y, t: 0 }] });

describe('scoreMidpoint — accepts a single tap', () => {
  it('a one-point tap on the centre scores ~100', () => {
    const round = roundFor('square', 0.5);
    const truth = trueCentrePx(round, size);
    const s = scoreMidpoint(tap(truth), round, size);
    expect(s.detail.errorPx).toBeLessThan(0.5);
    expect(s.total).toBeGreaterThan(99);
  });

  it('a one-point tap off-centre still grades by distance', () => {
    const round = roundFor('circle', 0.5);
    const truth = trueCentrePx(round, size);
    const near = scoreMidpoint(tap({ x: truth.x + 10, y: truth.y }), round, size).total;
    const far = scoreMidpoint(tap({ x: truth.x + 40, y: truth.y }), round, size).total;
    expect(near).toBeGreaterThan(far + 15);
  });
});

describe('scoreMidpoint — accuracy', () => {
  it('a dead-centre mark scores ~100 across shapes', () => {
    for (const shape of [...regularShapes, ...familiarShapes]) {
      const round = roundFor(shape.id, 0.5);
      const truth = trueCentrePx(round, size);
      const s = scoreMidpoint(markStroke(truth), round, size);
      expect(s.detail.errorPx).toBeLessThan(2);
      expect(s.total).toBeGreaterThan(97);
    }
  });

  it('a clearly-off mark scores low', () => {
    const round = roundFor('square', 0.5);
    const truth = trueCentrePx(round, size);
    const off = scoreMidpoint(markStroke({ x: truth.x + 90, y: truth.y }), round, size);
    expect(off.total).toBeLessThan(40);
  });

  it('grades evenly — a near miss beats a far miss', () => {
    const round = roundFor('circle', 0.5);
    const truth = trueCentrePx(round, size);
    const near = scoreMidpoint(markStroke({ x: truth.x + 10, y: truth.y }), round, size).total;
    const far = scoreMidpoint(markStroke({ x: truth.x + 40, y: truth.y }), round, size).total;
    expect(near).toBeGreaterThan(far + 15);
    expect(near).toBeLessThan(100);
  });

  it('reports the offset direction for the reveal', () => {
    const round = roundFor('square', 0.5);
    const truth = trueCentrePx(round, size);
    const s = scoreMidpoint(markStroke({ x: truth.x + 12, y: truth.y - 8 }), round, size);
    expect(s.detail.offsetX).toBeGreaterThan(9);
    expect(s.detail.offsetY).toBeLessThan(-6);
  });

  it('stricter difficulty punishes the same error more', () => {
    const truth = trueCentrePx(roundFor('square', 0.5), size);
    const at = { x: truth.x + 15, y: truth.y };
    const easy = scoreMidpoint(markStroke(at), roundFor('square', 0.75), size).total;
    const hard = scoreMidpoint(markStroke(at), roundFor('square', 0.35), size).total;
    expect(easy).toBeGreaterThan(hard);
  });
});

describe('createMidpointRounds', () => {
  const diffs: DifficultyId[] = ['easy', 'medium', 'hard'];

  it('produces 5 rounds with the centre prompt', () => {
    for (const d of diffs) {
      const rounds = createMidpointRounds(d);
      expect(rounds).toHaveLength(5);
      expect(rounds[0].prompt).toMatch(/centre/i);
    }
  });

  it('never repeats the same shape in consecutive rounds (easy + medium pools)', () => {
    for (const d of ['easy', 'medium'] as const) {
      for (let run = 0; run < 40; run++) {
        const rounds = createMidpointRounds(d);
        for (let i = 1; i < rounds.length; i++) {
          expect(rounds[i].shape.id).not.toBe(rounds[i - 1].shape.id);
        }
      }
    }
  });

  it('hard uses seeded random shapes reproducibly', () => {
    const a = createMidpointRounds('hard', 123);
    const b = createMidpointRounds('hard', 123);
    expect(a.map((r) => r.shape.points)).toEqual(b.map((r) => r.shape.points));
  });
});
