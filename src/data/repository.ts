import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GameResult } from './models';
import { migrateResult } from './models';
import { getClientId } from './clientId';
import type { DifficultyId } from '@/games/_engine/types';
import { useHistoryStore, selectBest } from '@/state/historyStore';

/**
 * The seam between the app and where scores live. Game code depends on this interface, never on
 * a concrete store — so the AsyncStorage adapter here swaps for a Supabase one later unchanged
 * (docs/02, docs/06). The reactive UI reads the Zustand store; this repository keeps that store
 * in sync and persists the same array to device storage.
 */
export interface HistoryRepository {
  save(result: GameResult): Promise<void>;
  list(gameId?: string): Promise<GameResult[]>;
  best(gameId: string, difficulty: DifficultyId): Promise<GameResult | null>;
  /** Load persisted history into the reactive store. Call once on app start. */
  hydrate(): Promise<void>;
}

const KEY = 'mini-games/history/v1';

/** Phase 2 implementation: device-local persistence, mirrored into the Zustand store. */
class AsyncStorageHistoryRepository implements HistoryRepository {
  private loaded = false;

  private async readAll(): Promise<GameResult[]> {
    if (this.loaded) return useHistoryStore.getState().results;
    let all: GameResult[] = [];
    try {
      const raw = await AsyncStorage.getItem(KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      const cid = getClientId();
      all = Array.isArray(parsed) ? parsed.map((r) => migrateResult(r, cid)) : [];
    } catch {
      all = [];
    }
    this.loaded = true;
    useHistoryStore.getState().replace(all);
    return all;
  }

  private async persist(all: GameResult[]): Promise<void> {
    useHistoryStore.getState().replace(all);
    try {
      await AsyncStorage.setItem(KEY, JSON.stringify(all));
    } catch {
      // best-effort: the in-memory store still reflects the write this session
    }
  }

  async save(result: GameResult): Promise<void> {
    const all = await this.readAll();
    const stamped: GameResult = {
      ...result,
      clientId: result.clientId || getClientId(),
      pendingSync: true,
    };
    // Daily is one-and-locked: never store a second daily for the same (gameId, dayKey).
    if (stamped.mode === 'daily' && stamped.dayKey) {
      const exists = all.some(
        (r) => r.mode === 'daily' && r.gameId === stamped.gameId && r.dayKey === stamped.dayKey,
      );
      if (exists) return;
    }
    await this.persist([stamped, ...all]);
  }

  async list(gameId?: string): Promise<GameResult[]> {
    const all = await this.readAll();
    return gameId ? all.filter((r) => r.gameId === gameId) : all;
  }

  async best(gameId: string, difficulty: DifficultyId): Promise<GameResult | null> {
    await this.readAll();
    return selectBest(gameId, difficulty)(useHistoryStore.getState());
  }

  async hydrate(): Promise<void> {
    await this.readAll();
  }
}

export const historyRepository: HistoryRepository = new AsyncStorageHistoryRepository();
