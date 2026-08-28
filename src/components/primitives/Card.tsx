import React from 'react';
import { Box } from '@/theme';
import type { ComponentProps } from 'react';

type BoxProps = ComponentProps<typeof Box>;

/** Surface card: rounded, softly elevated, padded. */
export function Card({ children, style, ...rest }: BoxProps) {
  return (
    <Box
      backgroundColor="surface"
      borderRadius="lg"
      padding="lg"
      borderWidth={1}
      borderColor="hairline"
      style={[
        {
          shadowColor: '#000',
          shadowOpacity: 0.06,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: 2,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </Box>
  );
}
