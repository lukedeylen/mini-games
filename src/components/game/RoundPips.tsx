import React from 'react';
import { Box } from '@/theme';

interface Props {
  total: number;
  current: number; // 0-based index of the active round
}

/** The 1-of-N progress indicator. */
export function RoundPips({ total, current }: Props) {
  return (
    <Box flexDirection="row" gap="sm" justifyContent="center" alignItems="center">
      {Array.from({ length: total }).map((_, i) => (
        <Box
          key={i}
          width={i === current ? 24 : 8}
          height={8}
          borderRadius="pill"
          backgroundColor={i <= current ? 'accent' : 'hairline'}
        />
      ))}
    </Box>
  );
}
