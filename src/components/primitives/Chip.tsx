import React from 'react';
import { Box, Text } from '@/theme';
import type { Theme } from '@/theme';

interface Props {
  label: string;
  tone?: 'neutral' | 'accent';
  color?: keyof Theme['colors'];
}

export function Chip({ label, tone = 'neutral', color }: Props) {
  const bg = tone === 'accent' ? 'accentWash' : 'canvas';
  const fg: keyof Theme['colors'] = color ?? (tone === 'accent' ? 'accent' : 'inkMuted');
  return (
    <Box
      backgroundColor={bg}
      borderRadius="pill"
      paddingHorizontal="sm"
      paddingVertical="xs"
      alignSelf="flex-start"
      borderWidth={tone === 'neutral' ? 1 : 0}
      borderColor="hairline"
    >
      <Text variant="caption" color={fg}>
        {label}
      </Text>
    </Box>
  );
}
