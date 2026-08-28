import { describe, it, expect } from '@jest/globals';
import {
  scoreSymmetry,
  createSymmetryRounds,
  symmetryRound,
  mirrorTargetPx,
  givenHalfPx,
  symmetryConfig,
} from './scoring';
import type { DifficultyId } from '@/games/_engine/types';
import type { Stroke } from '@/lib/stroke';
import type { Vec } from '@/lib/geometry';

const size = { width: 300, height: 300 };

const toStroke = (vs: Vec[]): Stroke => ({ points: vs.map((v, i) => ({ ...v, t: i * 8 })) });

const makeRound = (name: string, axis: 'vertical' | 'horizontal', diff: DifficultyId) =>
  symmetryRound(name, axis, diff);

// Perturb a curve by a constant offset (a wrong-but-plausible mirror).
const shift = (vs: Vec[], dx: number, dy: number): Vec[] => vs.map((p) => ({ x: p.x + dx, y: p.y + dy }));

describe('scoreSymmetry — a perfect mirror scores ~100', () => {
  for (const diff of ['easy', 'medium', 'hard'] as const) {
    it(`perfect mirror on ${diff}`, () => {
      for (const name of symmetryConfig[diff].templates) {
        const round = makeRound(name, 'vertical', diff);
        const perfect = toStroke(mirrorTargetPx(round, size));
        const s = scoreSymmetry(perfect, round, size);
        expect(s.detail.matchError).toBeLessThan(0.01);
        expect(s.total).toBeGreaterThan(97);
      }
    });
  }

  it('works on a horizontal axis too', () => {
    const round = makeRound('bell', 'horizontal', 'medium');
    const s = scoreSymmetry(toStroke(mirrorTargetPx(round, size)), round, size);
    expect(s.total).toBeGreaterThan(97);
  });
});

describe('scoreSymmetry — grading', () => {
  it('penalises drawing the given half on the wrong side', () => {
    const round = makeRound('leaf', 'vertical', 'medium');
    // Tracing the given (un-mirrored) half puts the whole curve on the wrong side.
    const wrong = toStroke(givenHalfPx(round, size));
    expect(scoreSymmetry(wrong, round, size).total).toBeLessThan(45);
  });

  it('a small offset beats a large offset (grades evenly)', () => {
    const round = makeRound('leaf', 'vertical', 'medium');
    const near = scoreSymmetry(toStroke(shift(mirrorTargetPx(round, size), 8, 0)), round, size).total;
    const far = scoreSymmetry(toStroke(shift(mirrorTargetPx(round, size), 26, 0)), round, size).total;
    expect(near).toBeGreaterThan(far + 10);
    expect(near).toBeLessThan(100);
  });

  it('a straight line where a curved mirror belongs scores poorly', () => {
    const round = makeRound('arc', 'vertical', 'medium');
    const t = mirrorTargetPx(round, size);
    const line = toStroke([t[0], t[t.length - 1]]); // straight chord instead of the arc
    expect(scoreSymmetry(line, round, size).total).toBeLessThan(75);
  });

  it('rewards good axis anchors: hitting the join points lifts the anchor metric', () => {
    const round = makeRound('triangle', 'vertical', 'easy');
    const s = scoreSymmetry(toStroke(mirrorTargetPx(round, size)), round, size);
    const anchors = s.metrics.find((m) => m.key === 'anchors')!;
    expect(anchors.value).toBeGreaterThan(95);
  });
});

describe('createSymmetryRounds — variety', () => {
  const diffs: DifficultyId[] = ['easy', 'medium', 'hard'];
  it('never repeats the same template in consecutive rounds', () => {
    for (const d of diffs) {
      for (let run = 0; run < 40; run++) {
        const rounds = createSymmetryRounds(d);
        for (let i = 1; i < rounds.length; i++) {
          expect(rounds[i].name).not.toBe(rounds[i - 1].name);
        }
      }
    }
  });

  it('only uses axes allowed by the difficulty', () => {
    for (const d of diffs) {
      const allowed = new Set(symmetryConfig[d].axes);
      for (let run = 0; run < 20; run++) {
        for (const r of createSymmetryRounds(d)) expect(allowed.has(r.axis)).toBe(true);
      }
    }
  });
});
