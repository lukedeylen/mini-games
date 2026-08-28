import { create } from 'zustand';
import type { GameResult } from '@/data/models';

/**
 * In-memory score history. This is the Phase 1 backing store; the HistoryRepository
 * (data/repository.ts) writes through it. Swap the repository for AsyncStorage/Supabase
 * later without touching game code.
 */
interface HistoryState {
  results: GameResult[];
  add: (result: GameResult) => void;
  clear: () => void;
}

export const useHistoryStore = create<HistoryState>((set) => ({
  results: [],
  add: (result) => set((s) => ({ results: [result, ...s.results] })),
  clear: () => set({ results: [] }),
}));

/** Selector: best game total for a game+difficulty, or null. */
export function selectBest(gameId: string, difficulty: string) {
  return (s: HistoryState): GameResult | null => {
    const matching = s.results.filter((r) => r.gameId === gameId && r.difficulty === difficulty);
    if (matching.length === 0) return null;
    return matching.reduce((best, r) => (r.total > best.total ? r : best));
  };
}
