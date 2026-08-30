/**
 * The single place "today" and its seed are defined. Everything daily reads through here:
 * the seed that builds the puzzle, the day key that locks one attempt, and the day arithmetic
 * the streak counts on.
 *
 * Today the day is the DEVICE's local calendar date. Later, when the server owns the daily,
 * `currentDayKey()` starts returning the server's day (keeping this local value as the offline
 * fallback) and nothing else in the daily system has to change.
 */

/** 'YYYY-MM-DD' for a Date in the device's LOCAL timezone (not UTC). */
export function localDayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Stable 32-bit unsigned hash of a day key (FNV-1a). Deterministic and language-portable, so
 * the server can reproduce the exact same seed from the same 'YYYY-MM-DD' string in any runtime.
 */
export function daySeed(dayKey: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < dayKey.length; i++) {
    h ^= dayKey.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** The active day key. Today: device-local date. Phase 2b: server-owned, local fallback. */
export function currentDayKey(now: Date = new Date()): string {
  return localDayKey(now);
}

/** The seed for the current day — what a daily is built from. */
export function currentDaySeed(now: Date = new Date()): number {
  return daySeed(currentDayKey(now));
}

/**
 * Shift a 'YYYY-MM-DD' key by whole days. Arithmetic is done in UTC so it never lands on a
 * DST-shifted local hour; the key stays a pure calendar date. Used by streak counting.
 */
export function shiftDayKey(dayKey: string, deltaDays: number): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}
