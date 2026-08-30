import AsyncStorage from '@react-native-async-storage/async-storage';
import { makeId } from './models';

/**
 * A stable per-install id. It never identifies a person — it just lets a future server de-dupe
 * records uploaded from the same device (the `clientId` + `dayKey` idempotency key in docs/06).
 * Kept in one place so both the session and the repository stamp the same value.
 */

const KEY = 'mini-games/clientId/v1';
let cached: string | null = null;

/** Synchronous accessor. Returns the cached id, minting one in-memory if init hasn't run yet. */
export function getClientId(): string {
  if (!cached) cached = makeId();
  return cached;
}

/** Load (or create + persist) the id on app start. Call once from the root layout. */
export async function initClientId(): Promise<string> {
  try {
    const stored = await AsyncStorage.getItem(KEY);
    if (stored) {
      cached = stored;
      return stored;
    }
  } catch {
    // storage unavailable — fall through to an in-memory id for this session
  }
  const id = cached ?? makeId();
  cached = id;
  try {
    await AsyncStorage.setItem(KEY, id);
  } catch {
    // best-effort; an in-memory id still works for the session
  }
  return id;
}
