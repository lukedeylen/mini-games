import type { Band } from '@/games/_engine/types';
import type { Theme } from '@/theme';

/** Map a scoring band to its themed feedback colour. */
export function bandColor(band: Band, colors: Theme['colors']): string {
  return band === 'great' ? colors.great : band === 'good' ? colors.good : colors.off;
}

/** A short, kind word for a score — see the voice guidance in docs/01. */
export function bandWord(total: number): string {
  if (total >= 99) return 'Dead on';
  if (total >= 90) return 'So close to perfect';
  if (total >= 75) return 'Nicely done';
  if (total >= 60) return 'Not bad';
  if (total >= 40) return 'Room to grow';
  return 'Keep at it';
}
