import React from 'react';
import { Box, Text } from '@/theme';

export type AdPlacement =
  | 'menu-inline'
  | 'howto-footer'
  | 'results-banner'
  | 'post-game-interstitial';

interface Props {
  placement: AdPlacement;
  height?: number;
}

/**
 * The ONLY way an ad enters a screen. Phase 1 renders a labelled placeholder so we can
 * validate placements; Phase 2 swaps this for a real network + frequency capping behind
 * the same component (see docs/00 for the placement rules, docs/02 for the plumbing).
 * Placements are always at natural pauses — never between rounds, never a takeover.
 */
export function AdSlot({ placement, height = 72 }: Props) {
  return (
    <Box
      height={height}
      borderRadius="lg"
      borderWidth={1}
      borderColor="hairline"
      backgroundColor="canvas"
      alignItems="center"
      justifyContent="center"
      accessibilityLabel={`Advertisement placeholder (${placement})`}
    >
      <Text variant="caption" color="inkMuted">
        Ad
      </Text>
    </Box>
  );
}
