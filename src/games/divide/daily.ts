import type { Vec } from '@/lib/geometry';
import { splitPolygonByPolyline } from '@/lib/geometry';
import {
  mulberry32,
  familiarShapes,
  regularShapes,
  generateRandomShape,
  scaleShape,
  type ShapePolygon,
} from '@/lib/shapes';
import { divideConfig, type DivideRound } from './scoring';

/**
 * The Divide daily: one surprise shape a day, one cut (docs/06). Everything here is a pure,
 * deterministic function of the day seed, so the puzzle is identical for everyone on the same
 * day and reproducible on the server later.
 */

// The daily runs at `medium` — the familiar-object pool's forgiveness (docs/06). One knob.
export const DAILY_DIFFICULTY = 'medium' as const;

// Weighting of the surprise deck: mostly a recognisable object, sometimes a plain polygon,
// occasionally a seeded mystery. "Surprise, with the occasional wink."
const FAMILIAR_CHANCE = 0.7;
const REGULAR_CHANCE = 0.2; // the remaining ~0.1 is a mystery shape

// Sampling resolution for the halving-cut guard. A shape is playable if SOME straight cut
// halves it cleanly (enters once, exits once). Matches the runtime canvas scale.
const GUARD_SIZE = 400;
const GUARD_MAX_IMBALANCE = 0.06;

function centroid(poly: Vec[]): Vec {
  let x = 0;
  let y = 0;
  for (const p of poly) {
    x += p.x;
    y += p.y;
  }
  return { x: x / poly.length, y: y / poly.length };
}

/**
 * Does at least one clean, near-50/50 STRAIGHT cut exist for this shape? Divide's splitter only
 * accepts a cut that crosses the outline exactly twice, so a shape a player could never halve
 * cleanly must never ship as a daily. Sweeps cut angle and sideways offset through the shape.
 */
export function hasCleanHalvingCut(pointsNorm: Vec[]): boolean {
  const poly = scaleShape(pointsNorm, GUARD_SIZE);
  const c = centroid(poly);
  const reach = GUARD_SIZE; // long enough to start and end outside the shape
  for (let angleDeg = 0; angleDeg < 180; angleDeg += 3) {
    const th = (angleDeg * Math.PI) / 180;
    const dx = Math.cos(th);
    const dy = Math.sin(th);
    for (let off = -0.4; off <= 0.4; off += 0.05) {
      const ox = c.x + -dy * off * GUARD_SIZE;
      const oy = c.y + dx * off * GUARD_SIZE;
      const p0 = { x: ox - dx * reach, y: oy - dy * reach };
      const p1 = { x: ox + dx * reach, y: oy + dy * reach };
      const split = splitPolygonByPolyline(poly, [p0, p1]);
      if (split && split.imbalance < GUARD_MAX_IMBALANCE) return true;
    }
  }
  return false;
}

/** A mystery shape guaranteed playable: resample seeds until the guard passes (near-instant). */
function playableMystery(daySeed: number): ShapePolygon {
  let s = daySeed;
  for (let i = 0; i < 16; i++) {
    const shape = generateRandomShape(s);
    if (hasCleanHalvingCut(shape.points)) return shape;
    s = (Math.imul(s, 2654435761) >>> 0) || 1;
  }
  // Astronomically unlikely fallback: a plain hexagon always halves cleanly.
  return regularShapes[regularShapes.length - 1];
}

/** Pick today's shape from the weighted, guarded deck — deterministic from the day seed. */
export function pickDailyShape(daySeed: number): ShapePolygon {
  const rand = mulberry32(daySeed);
  const roll = rand();
  if (roll < FAMILIAR_CHANCE) {
    return familiarShapes[Math.floor(rand() * familiarShapes.length)];
  }
  if (roll < FAMILIAR_CHANCE + REGULAR_CHANCE) {
    return regularShapes[Math.floor(rand() * regularShapes.length)];
  }
  return playableMystery(daySeed);
}

/** Build the single Divide round for a given day. Reuses Divide's normal scoring/validation. */
export function buildDailyDivideRound(daySeed: number): DivideRound {
  const shape = pickDailyShape(daySeed);
  return {
    index: 0,
    shape,
    prompt: 'Cut today’s shape into two equal halves',
    tolBalance: divideConfig[DAILY_DIFFICULTY].tolBalance,
  };
}
