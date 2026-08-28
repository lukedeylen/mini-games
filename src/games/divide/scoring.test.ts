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
  sigmaBalance: 0.14,
  sigmaStraight: 0.3,
};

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
