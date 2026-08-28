import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Box } from '@/theme';
import { useAppTheme } from '@/theme';

interface Props {
  children: React.ReactNode;
  /** Remove horizontal padding (e.g. for a full-bleed play surface). */
  flush?: boolean;
}

/** Standard screen frame: safe area + canvas background + generous padding. */
export function Screen({ children, flush }: Props) {
  const theme = useAppTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.canvas }}>
      <Box flex={1} paddingHorizontal={flush ? 'none' : 'lg'}>
        {children}
      </Box>
    </SafeAreaView>
  );
}
