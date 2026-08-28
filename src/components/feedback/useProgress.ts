import { useEffect, useRef, useState } from 'react';

/**
 * A 0→1 progress value animated over `duration` ms via requestAnimationFrame.
 * Restarting is keyed on `resetKey`. Portable (web + native), no worklets — the
 * reveal visuals read this instead of depending on the animation engine, keeping
 * DrawingSurface/reveal swappable (see docs/02).
 */
export function useProgress(duration: number, resetKey: unknown = 0): number {
  const [p, setP] = useState(0);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    let start: number | undefined;
    setP(0);
    const tick = (t: number) => {
      if (start === undefined) start = t;
      const e = duration <= 0 ? 1 : Math.min(1, (t - start) / duration);
      setP(e);
      if (e < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
    };
  }, [duration, resetKey]);

  return p;
}
