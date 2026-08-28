import { describe, it, expect } from '@jest/globals';
import { scoreLine, createLineRounds, type LineRound } from './scoring';
import type { DifficultyId } from '@/games/_engine/types';
import type { Stroke } from '@/lib/stroke';
import { toRadians } from '@/lib/geometry';

const size = { width: 300, height: 300 };

function strokeFromVecs(vs: { x: number; y: number }[]): Stroke {
  return { points: vs.map((v, i) => ({ ...v, t: i * 10 })) };
}

function lineStroke(x0: number, y0: number, x1: number, y1: number, n = 20): Stroke {
  return strokeFromVecs(
    Array.from({ length: n }, (_, i) => ({ x: x0 + ((x1 - x0) * i) / (n - 1), y: y0 + ((y1 - y0) * i) / (n - 1) })),
  );
}

const baseRound: LineRound = {
  index: 0,
  kind: 'parallel',
  refAngleRad: 0,
  targetAngleRad: 0,
  showReference: true,
  tolAngleDeg: 20, // medium
  tolStraight: 0.55,
  prompt: '',
};

// A perfectly straight line stroke through the centre at `deg` degrees off horizontal.
function angledLine(deg: number): Stroke {
  const r = 130;
  const rad = toRadians(deg);
  return lineStroke(150 - r * Math.cos(rad), 150 + r * Math.sin(rad), 150 + r * Math.cos(rad), 150 - r * Math.sin(rad));
}

describe('scoreLine', () => {
  it('scores a clean parallel (horizontal) line highly', () => {
    const s = lineStroke(20, 150, 280, 150);
    const score = scoreLine(s, baseRound, size);
    expect(score.total).toBeGreaterThan(85);
    expect(score.detail.angleErrorDeg).toBeLessThan(3);
  });

  it('scores a perpendicular target with a vertical stroke highly', () => {
    const round = { ...baseRound, kind: 'perpendicular' as const, targetAngleRad: toRadians(90) };
    const s = lineStroke(150, 20, 150, 280);
    expect(scoreLine(s, round, size).total).toBeGreaterThan(85);
  });

  it('penalises a wildly wrong angle', () => {
    const s = lineStroke(20, 20, 280, 280); // 45°, target 0°
    expect(scoreLine(s, baseRound, size).total).toBeLessThan(40);
  });
});

describe('scoreLine — earned feel (linear falloff)', () => {
  it('gives a flawless line 100', () => {
    expect(scoreLine(angledLine(0), baseRound, size).total).toBe(100);
  });

  it('does NOT hand out ~100 for a couple of degrees off — it must be earned', () => {
    const two = scoreLine(angledLine(2), baseRound, size).total;
    expect(two).toBeLessThanOrEqual(94); // clearly not perfect
    expect(two).toBeGreaterThanOrEqual(86); // but still a strong score
  });

  it('degrades smoothly and readably through the mid-range', () => {
    const five = scoreLine(angledLine(5), baseRound, size).total;
    const ten = scoreLine(angledLine(10), baseRound, size).total;
    expect(five).toBeGreaterThan(ten); // even gradation, no compression
    expect(ten).toBeGreaterThan(45);
    expect(five).toBeLessThan(90);
  });
});

describe('scoreLine — angle kind (vertex-anchored, direction-independent)', () => {
  const angleRound: LineRound = {
    index: 0,
    kind: 'angle',
    refAngleRad: 0,
    targetAngleRad: 0,
    showReference: true,
    vertex: { x: 0.2, y: 0.8 }, // → (60, 240) at size 300
    angleAboveDeg: 45,
    tolAngleDeg: 14,
    tolStraight: 0.22,
    prompt: '',
  };
  // Vertex at (60,240). A 45°-above ray goes up-and-to-the-right.
  const upRight = lineStroke(60, 240, 160, 140);
  const upRightReversed = lineStroke(160, 140, 60, 240);

  it('scores an intuitive 45° ray highly, drawn left-to-right', () => {
    expect(scoreLine(upRight, angleRound, size).total).toBeGreaterThan(85);
  });

  it('scores the SAME ray drawn right-to-left identically (the bug fix)', () => {
    const a = scoreLine(upRight, angleRound, size).total;
    const b = scoreLine(upRightReversed, angleRound, size).total;
    expect(Math.abs(a - b)).toBeLessThan(2);
    expect(b).toBeGreaterThan(85);
  });

  it('penalises a ray drawn along the guide (0°) when 45° was asked', () => {
    const flat = lineStroke(60, 240, 220, 240);
    expect(scoreLine(flat, angleRound, size).total).toBeLessThan(50);
  });
});

describe('createLineRounds — variety', () => {
  const diffs: DifficultyId[] = ['easy', 'medium', 'hard'];
  it('never repeats the same activity in consecutive rounds', () => {
    for (const d of diffs) {
      for (let run = 0; run < 40; run++) {
        const rounds = createLineRounds(d);
        for (let i = 1; i < rounds.length; i++) {
          expect(rounds[i].kind).not.toBe(rounds[i - 1].kind);
        }
      }
    }
  });
});
