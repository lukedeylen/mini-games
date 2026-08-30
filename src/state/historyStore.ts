import { create } from 'zustand';
import type { GameResult } from '@/data/models';

/**
 * The reactive, in-memory mirror of score history that the UI reads (menu best chips, results,
 * streak display). The HistoryRepository (data/repository.ts) is the persistence seam: it loads
 * AsyncStorage into this store on startup (hydrate) and keeps it in sync on every save. Swapping
 * the repository for Supabase later touches neither this store nor any game code.
 */
interface HistoryState {
  results: GameResult[];
  add: (result: GameResult) => void;
  /** Replace the whole list — used by the repository on hydrate and after a persisted write. */
  replace: (results: GameResult[]) => void;
  clear: () => void;
}

export const useHistoryStore = create<HistoryState>((set) => ({
  results: [],
  add: (result) => set((s) => ({ results: [result, ...s.results] })),
  replace: (results) => set({ results }),
  clear: () => set({ results: [] }),
}));

/** Selector: best PRACTICE game total for a game+difficulty, or null (dailies never count as a best). */
export function selectBest(gameId: string, difficulty: string) {
  return (s: HistoryState): GameResult | null => {
    const matching = s.results.filter(
      (r) => r.gameId === gameId && r.difficulty === difficulty && r.mode === 'practice',
    );
    if (matching.length === 0) return null;
    return matching.reduce((best, r) => (r.total > best.total ? r : best));
  };
}

/** Selector: the completed daily for a game on a given day key, or null (drives the locked view). */
export function selectDaily(gameId: string, dayKey: string) {
  return (s: HistoryState): GameResult | null =>
    s.results.find((r) => r.mode === 'daily' && r.gameId === gameId && r.dayKey === dayKey) ?? null;
}
