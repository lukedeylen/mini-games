import type { Band } from '@/games/_engine/types';

/**
 * The share seam (docs/06 §8). The visual — your cut across the shape — is the point, so this
 * is built now with a working copy/system-share and placeholder social targets. Wiring a real
 * network later is dropping in one ShareTarget implementation; no screen changes. Same pattern
 * as AdSlot and HistoryRepository.
 */
export interface SharePayload {
  gameId: string;
  gameTitle: string;
  dayKey: string;
  score: number;
  band: Band;
  /** The shape's name — "Banana", "Bus" — the talking point. */
  subject?: string;
  /** Ready-to-post text. Social targets that only take text use this verbatim. */
  text: string;
}

export interface ShareTarget {
  id: 'copy' | 'system' | 'x' | 'instagram' | 'whatsapp';
  label: string;
  /** false ⇒ render as a "coming soon" placeholder (the social sockets, for now). */
  available: boolean;
  /** Perform the share. Resolves true on success, false if it couldn't (or is a placeholder). */
  share(payload: SharePayload): Promise<boolean>;
}
