import React from 'react';
import { useColorScheme } from 'react-native';
import { ThemeProvider as RestyleProvider } from '@shopify/restyle';
import { lightTheme, darkTheme } from './theme';

/** Wraps the app in the Restyle theme, following the device colour scheme. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const theme = scheme === 'dark' ? darkTheme : lightTheme;
  return <RestyleProvider theme={theme}>{children}</RestyleProvider>;
}
