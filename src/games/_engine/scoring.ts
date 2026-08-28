import type { Band, RoundScore, ScoreMetric } from './types';

/**
 * Gaussian falloff: turn an error into a 0–100 score with a forgiving-near-zero,
 * steep-later curve. `sigma` (from difficulty) is the error at which score ≈ 37.
 * Small errors barely cost you; large ones fall away fast — which makes chasing a
 * near-perfect score feel earnable.
 */
export function gaussianFalloff(error: number, sigma: number): number {
  if (sigma <= 0) return error === 0 ? 100 : 0;
  return 100 * Math.exp(-((error / sigma) ** 2));
}

/** Linear falloff alternative: 100 at 0 error, 0 at `tolerance`. */
export function linearFalloff(error: number, tolerance: number): number {
  if (tolerance <= 0) return error === 0 ? 100 : 0;
  return Math.max(0, 100 * (1 - error / tolerance));
}

export function bandFor(total: number): Band {
  if (total >= 90) return 'great';
  if (total >= 60) return 'good';
  return 'off';
}

export const metric = (key: string, label: string, value: number, weight: number): ScoreMetric => ({
  key,
  label,
  value: clamp01to100(value),
  weight,
});

function clamp01to100(v: number): number {
  return Math.max(0, Math.min(100, v));
}

/** Compose weighted sub-metrics into a RoundScore. Weights should sum to ~1. */
export function composeScore(metrics: ScoreMetric[], detail: Record<string, number>): RoundScore {
  const wSum = metrics.reduce((a, m) => a + m.weight, 0) || 1;
  const total = clamp01to100(metrics.reduce((a, m) => a + m.value * m.weight, 0) / wSum);
  return { total: Math.round(total), band: bandFor(total), metrics, detail };
}
