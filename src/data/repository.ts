import type { GameResult } from './models';
import type { DifficultyId } from '@/games/_engine/types';
import { useHistoryStore, selectBest } from '@/state/historyStore';

/**
 * The seam between the app and where scores live. Game code depends on this interface,
 * never on a concrete store — so AsyncStorage/Supabase adapters drop in later unchanged.
 */
export interface HistoryRepository {
  save(result: GameResult): Promise<void>;
  list(gameId?: string): Promise<GameResult[]>;
  best(gameId: string, difficulty: DifficultyId): Promise<GameResult | null>;
}

/** Phase 1 implementation backed by the in-memory Zustand store. */
class InMemoryHistoryRepository implements HistoryRepository {
  async save(result: GameResult): Promise<void> {
    useHistoryStore.getState().add(result);
  }
  async list(gameId?: string): Promise<GameResult[]> {
    const all = useHistoryStore.getState().results;
    return gameId ? all.filter((r) => r.gameId === gameId) : all;
  }
  async best(gameId: string, difficulty: DifficultyId): Promise<GameResult | null> {
    return selectBest(gameId, difficulty)(useHistoryStore.getState());
  }
}

export const historyRepository: HistoryRepository = new InMemoryHistoryRepository();
