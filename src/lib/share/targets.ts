import { Share } from 'react-native';
import type { GameResult } from '@/data/models';
import type { ShareTarget, SharePayload } from './types';

/**
 * Build the shareable summary text for a completed daily. Kept pure so it's easy to test and to
 * reuse for the eventual score-card image (docs/06 §8, Phase 3).
 */
export function buildSharePayload(result: GameResult, gameTitle: string): SharePayload {
  const round0 = result.rounds[0];
  const subject = (round0?.spec as { shape?: { name?: string } })?.shape?.name;
  const day = result.dayKey ?? '';
  const subjectLine = subject && subject !== 'Mystery shape' ? ` · halved the ${subject}` : '';
  const text = `${gameTitle} — ${day} — ${result.total}/100${subjectLine}  #minigeo`;
  return {
    gameId: result.gameId,
    gameTitle,
    dayKey: day,
    score: result.total,
    band: round0?.score.band ?? 'good',
    subject,
    text,
  };
}

/** Copy the result text. Works today on web (Clipboard API); unavailable where there's no API. */
const copyTarget: ShareTarget = {
  id: 'copy',
  label: 'Copy result',
  available: typeof navigator !== 'undefined' && !!navigator?.clipboard,
  async share(payload: SharePayload) {
    try {
      if (typeof navigator !== 'undefined' && navigator?.clipboard) {
        await navigator.clipboard.writeText(payload.text);
        return true;
      }
    } catch {
      // fall through
    }
    return false;
  },
};

/** The OS share sheet. Works today via React Native Share (native) / navigator.share (web). */
const systemTarget: ShareTarget = {
  id: 'system',
  label: 'Share…',
  available: true,
  async share(payload: SharePayload) {
    try {
      await Share.share({ message: payload.text, title: payload.gameTitle });
      return true;
    } catch {
      return false;
    }
  },
};

/** Placeholder social sockets — visible, not yet wired. Drop in a real impl later (docs/06 §8). */
function placeholder(id: ShareTarget['id'], label: string): ShareTarget {
  return { id, label, available: false, async share() { return false; } };
}

/** The share targets a game's result offers, in display order. */
export const shareTargets: ShareTarget[] = [
  copyTarget,
  systemTarget,
  placeholder('x', 'X'),
  placeholder('instagram', 'Instagram'),
  placeholder('whatsapp', 'WhatsApp'),
];
