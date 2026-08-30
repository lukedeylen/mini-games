import { familiarShapes, regularShapes } from '@/lib/shapes';
import { hasCleanHalvingCut, pickDailyShape, buildDailyDivideRound } from './daily';

describe('Divide daily shape deck', () => {
  it('every shipped familiar shape can be cleanly halved', () => {
    for (const s of familiarShapes) {
      expect({ id: s.id, halvable: hasCleanHalvingCut(s.points) }).toEqual({ id: s.id, halvable: true });
    }
  });

  it('every regular shape can be cleanly halved', () => {
    for (const s of regularShapes) {
      expect({ id: s.id, halvable: hasCleanHalvingCut(s.points) }).toEqual({ id: s.id, halvable: true });
    }
  });

  it('builds a playable, deterministic round for any day seed', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const a = buildDailyDivideRound(seed);
      const b = buildDailyDivideRound(seed);
      expect(a.shape.id).toBe(b.shape.id); // deterministic
      expect(hasCleanHalvingCut(a.shape.points)).toBe(true); // always halvable
    }
  });

  it('picks the same shape for the same seed and varies across seeds', () => {
    expect(pickDailyShape(12345).id).toBe(pickDailyShape(12345).id);
    const ids = new Set(Array.from({ length: 30 }, (_, i) => pickDailyShape(1000 + i).id));
    expect(ids.size).toBeGreaterThan(1);
  });
});
