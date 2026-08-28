import React from 'react';
import { Box, Text } from '@/theme';

export function PromptBanner({ text }: { text: string }) {
  return (
    <Box paddingVertical="md" alignItems="center">
      <Text variant="title" color="ink" style={{ textAlign: 'center' }}>
        {text}
      </Text>
    </Box>
  );
}
