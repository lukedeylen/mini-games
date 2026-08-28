import { describe, it, expect } from '@jest/globals';
import { scoreDivide, createDivideRounds, type DivideRound } from './scoring';
import type { Stroke } from '@/lib/stroke';
import { regularShapes } from '@/lib/shapes';

const size = { width: 300, height: 300 };

function vStroke(x: number): Stroke {
  return { points: Array.from({ length: 20 }, (_, i) => ({ x, y: 10 + (280 * i) / 19, t: i * 10 })) };
}

const square = regularShapes.find((s) => s.id === 'square')!;
const round: DivideRound = {
  index: 0,
  shape: square,
  prompt: '',
  tolBalance: 0.32, // medium
  tolStraight: 0.55,
};

// Square spans x≈[49.7, 250.3] at size 300; a vertical cut at x splits it by area.
// x=142 ≈ 46/54, x=130 ≈ 40/60, x=147 ≈ 48/52.
const cutFor = (x: number): Stroke => vStroke(x);

describe('scoreDivide', () => {
  it('scores a centered vertical cut of a square highly', () => {
    const score = scoreDivide(vStroke(150), round, size);
    expect(score.detail.imbalance).toBeLessThan(0.05);
    expect(score.total).toBeGreaterThan(85);
  });

  it('penalises an off-center cut', () => {
    const score = scoreDivide(vStroke(60), round, size);
    expect(score.detail.imbalance).toBeGreaterThan(0.3);
    expect(score.total).toBeLessThan(60);
  });

  it('reports a near 50/50 split for the centered cut', () => {
    const { detail } = scoreDivide(vStroke(150), round, size);
    expect(detail.positivePct).toBeGreaterThan(45);
    expect(detail.positivePct).toBeLessThan(55);
  });
});

describe('scoreDivide — balanced feel (linear falloff)', () => {
  it('rewards a 46/54 cut with a decent score, not a harsh one', () => {
    const s = scoreDivide(cutFor(142), round, size);
    expect(s.detail.imbalance).toBeGreaterThan(0.06);
    expect(s.detail.imbalance).toBeLessThan(0.1); // ~46/54
    expect(s.total).toBeGreaterThan(65); // decent — the old curve gave ~30
    expect(s.total).toBeLessThan(90); // but not a giveaway
  });

  it('grades evenly — a 46/54 clearly beats a 40/60', () => {
    const near = scoreDivide(cutFor(142), round, size).total; // ~46/54
    const far = scoreDivide(cutFor(130), round, size).total; // ~40/60
    expect(near).toBeGreaterThan(far + 15); // no compression between good and mediocre
  });

  it('reserves ~100 for a near-perfect cut', () => {
    const almost = scoreDivide(cutFor(147), round, size).total; // ~48/52
    expect(almost).toBeGreaterThan(scoreDivide(cutFor(142), round, size).total);
  });
});

describe('createDivideRounds — variety', () => {
  it('never repeats the same shape in consecutive rounds (easy + medium pools)', () => {
    for (const d of ['easy', 'medium'] as const) {
      for (let run = 0; run < 40; run++) {
        const rounds = createDivideRounds(d);
        for (let i = 1; i < rounds.length; i++) {
          expect(rounds[i].shape.id).not.toBe(rounds[i - 1].shape.id);
        }
      }
    }
  });
});
