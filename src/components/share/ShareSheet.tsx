import React, { useState } from 'react';
import { Pressable } from 'react-native';
import { Box, Text, useAppTheme } from '@/theme';
import { shareTargets } from '@/lib/share/targets';
import type { SharePayload, ShareTarget } from '@/lib/share/types';

interface Props {
  payload: SharePayload;
}

/**
 * Share how you drew the cut. Copy + system share work today; the social targets are visible
 * placeholders (docs/06 §8) — wiring a real network later is one ShareTarget implementation,
 * no change here.
 */
export function ShareSheet({ payload }: Props) {
  const theme = useAppTheme();
  const [note, setNote] = useState<string | null>(null);

  const onPress = async (t: ShareTarget) => {
    if (!t.available) {
      setNote(`${t.label} sharing is coming soon`);
      return;
    }
    const ok = await t.share(payload);
    setNote(ok ? (t.id === 'copy' ? 'Copied to clipboard' : 'Shared') : 'Couldn’t share just now');
  };

  return (
    <Box gap="sm" alignItems="center">
      <Text variant="label" color="inkMuted">
        SHARE YOUR CUT
      </Text>
      <Box flexDirection="row" flexWrap="wrap" justifyContent="center" gap="sm">
        {shareTargets.map((t) => (
          <Pressable key={t.id} onPress={() => onPress(t)} accessibilityRole="button">
            <Box
              paddingHorizontal="md"
              paddingVertical="sm"
              borderRadius="pill"
              backgroundColor={t.available ? 'accentWash' : 'canvas'}
              borderWidth={1}
              borderColor="hairline"
              opacity={t.available ? 1 : 0.6}
            >
              <Text variant="label" color={t.available ? 'accent' : 'inkMuted'}>
                {t.available ? t.label : `${t.label} · soon`}
              </Text>
            </Box>
          </Pressable>
        ))}
      </Box>
      {note ? (
        <Text variant="caption" color="inkMuted" style={{ marginTop: theme.spacing.xs }}>
          {note}
        </Text>
      ) : null}
    </Box>
  );
}
