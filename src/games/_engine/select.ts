/**
 * Pick `count` items from `pool` such that no two CONSECUTIVE picks share a key.
 * Keeps rounds feeling varied (you never get the same activity twice in a row).
 * If the pool has only one distinct key, repeats are unavoidable and allowed.
 */
export function pickNoRepeat<T>(
  pool: T[],
  count: number,
  keyOf: (t: T) => string,
  rnd: () => number = Math.random,
): T[] {
  const out: T[] = [];
  let prevKey: string | undefined;
  const distinct = new Set(pool.map(keyOf)).size;

  for (let i = 0; i < count; i++) {
    let choice = pool[Math.floor(rnd() * pool.length)];
    if (distinct > 1) {
      let guard = 0;
      while (keyOf(choice) === prevKey && guard++ < 50) {
        choice = pool[Math.floor(rnd() * pool.length)];
      }
    }
    out.push(choice);
    prevKey = keyOf(choice);
  }
  return out;
}
