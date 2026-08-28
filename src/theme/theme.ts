import { createTheme } from '@shopify/restyle';
import {
  colors,
  spacing,
  radii,
  textVariants as tv,
  motion,
  drawing,
  elevation,
  zIndices,
  fonts,
} from './tokens';

/**
 * Restyle theme built from the design tokens (the source of truth in tokens.ts).
 * Components consume this via <Box>/<Text> and the useAppTheme hook.
 *
 * Non-Restyle token groups (motion, drawing, elevation, zIndices, fonts) are attached
 * so they're reachable from one theme object without a second import.
 */
const shared = {
  spacing,
  borderRadii: radii,
  breakpoints: {}, // single-column mobile-first; no responsive variants yet
  textVariants: {
    defaults: { ...tv.body, color: 'ink' as const },
    display: { ...tv.display, color: 'ink' as const },
    h1: { ...tv.h1, color: 'ink' as const },
    h2: { ...tv.h2, color: 'ink' as const },
    title: { ...tv.title, color: 'ink' as const },
    body: { ...tv.body, color: 'ink' as const },
    label: { ...tv.label, color: 'ink' as const },
    caption: { ...tv.caption, color: 'inkMuted' as const },
  },
  // passthrough token groups (not styled by Restyle, but themed)
  motion,
  drawing,
  elevation,
  zIndices,
  fonts,
};

export const lightTheme = createTheme({ ...shared, colors: colors.light });

export const darkTheme = createTheme({ ...shared, colors: colors.dark });

export type Theme = typeof lightTheme;
