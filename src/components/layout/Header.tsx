import React from 'react';
import { Pressable } from 'react-native';
import { Box, Text } from '@/theme';

interface Props {
  title?: string;
  onBack?: () => void;
  onClose?: () => void;
  right?: React.ReactNode;
}

export function Header({ title, onBack, onClose, right }: Props) {
  return (
    <Box
      flexDirection="row"
      alignItems="center"
      justifyContent="space-between"
      paddingVertical="md"
      minHeight={56}
    >
      <Box width={44} alignItems="flex-start">
        {onBack ? (
          <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back">
            <Text variant="h2" color="ink">
              {'‹'}
            </Text>
          </Pressable>
        ) : null}
      </Box>
      {title ? (
        <Text variant="title" color="ink">
          {title}
        </Text>
      ) : (
        <Box />
      )}
      <Box width={44} alignItems="flex-end">
        {onClose ? (
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close">
            <Text variant="title" color="inkMuted">
              {'✕'}
            </Text>
          </Pressable>
        ) : (
          right ?? null
        )}
      </Box>
    </Box>
  );
}
