import React from 'react';
import { Pressable } from 'react-native';
import { Box, Text } from '@/theme';

type Variant = 'primary' | 'ghost' | 'subtle';

interface Props {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
}

const bg: Record<Variant, keyof import('@/theme').Theme['colors'] | undefined> = {
  primary: 'accent',
  ghost: undefined,
  subtle: 'accentWash',
};

const fg: Record<Variant, keyof import('@/theme').Theme['colors']> = {
  primary: 'onAccent',
  ghost: 'accent',
  subtle: 'accent',
};

export function Button({ label, onPress, variant = 'primary', disabled }: Props) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button">
      {({ pressed }) => (
        <Box
          paddingVertical="md"
          paddingHorizontal="xl"
          borderRadius="pill"
          alignItems="center"
          justifyContent="center"
          backgroundColor={variant === 'primary' && pressed ? 'accentPressed' : bg[variant]}
          borderWidth={variant === 'ghost' ? 1.5 : 0}
          borderColor="accent"
          opacity={disabled ? 0.4 : pressed ? 0.92 : 1}
        >
          <Text variant="label" color={fg[variant]}>
            {label}
          </Text>
        </Box>
      )}
    </Pressable>
  );
}
