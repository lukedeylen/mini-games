import { computeStreak, dailyDayKeys } from './streak';
import type { GameResult } from '@/data/models';

const R = (gameId: string, dayKey: string, mode: 'daily' | 'practice' = 'daily'): GameResult =>
  ({ gameId, dayKey, mode, total: 90 } as unknown as GameResult);

describe('computeStreak', () => {
  it('is empty with no records', () => {
    expect(computeStreak([], '2026-08-29')).toEqual({ current: 0, longest: 0, playedToday: false });
  });

  it('counts a single play today', () => {
    expect(computeStreak([R('divide', '2026-08-29')], '2026-08-29')).toEqual({
      current: 1,
      longest: 1,
      lastPlayedDayKey: '2026-08-29',
      playedToday: true,
    });
  });

  it('counts consecutive days ending today', () => {
    const rs = [R('divide', '2026-08-27'), R('divide', '2026-08-28'), R('divide', '2026-08-29')];
    expect(computeStreak(rs, '2026-08-29').current).toBe(3);
  });

  it('breaks current on a gap but remembers the longest run', () => {
    const rs = [
      R('divide', '2026-08-20'), R('divide', '2026-08-21'), R('divide', '2026-08-22'),
      R('divide', '2026-08-28'), R('divide', '2026-08-29'),
    ];
    const s = computeStreak(rs, '2026-08-29');
    expect(s.current).toBe(2);
    expect(s.longest).toBe(3);
  });

  it('stays alive within the one-day grace window', () => {
    expect(computeStreak([R('divide', '2026-08-28')], '2026-08-29').current).toBe(1);
  });

  it('lapses past the grace window', () => {
    const s = computeStreak([R('divide', '2026-08-27')], '2026-08-29');
    expect(s.current).toBe(0);
    expect(s.longest).toBe(1);
  });

  it('scopes per game', () => {
    const mixed = [R('divide', '2026-08-28'), R('symmetry', '2026-08-29'), R('divide', '2026-08-29')];
    expect(computeStreak(mixed, '2026-08-29', 'divide').current).toBe(2);
    expect(computeStreak(mixed, '2026-08-29', 'symmetry').current).toBe(1);
    expect(computeStreak(mixed, '2026-08-29').current).toBe(2); // global
  });

  it('ignores practice records and de-dupes a day', () => {
    expect(computeStreak([R('divide', '2026-08-29', 'practice')], '2026-08-29').current).toBe(0);
    expect(dailyDayKeys([R('divide', '2026-08-29'), R('divide', '2026-08-29')])).toEqual(['2026-08-29']);
  });
});
