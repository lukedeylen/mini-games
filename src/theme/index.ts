import { createBox, createText, useTheme } from '@shopify/restyle';
import type { Theme } from './theme';

export { lightTheme, darkTheme } from './theme';
export type { Theme } from './theme';
export * from './tokens';

/** Token-driven layout primitive. Use `<Box padding="lg" backgroundColor="surface" />`. */
export const Box = createBox<Theme>();

/** Token-driven text primitive. Use `<Text variant="title" color="accent" />`. */
export const Text = createText<Theme>();

/** Typed access to the active theme (colors, spacing, motion, drawing, …). */
export const useAppTheme = () => useTheme<Theme>();
