/**
 * Design tokens — the single source of truth for the look & feel.
 *
 * This is the machine-readable half of docs/01-BRAND-STYLE-GUIDE.md.
 * Components must import from here (via the theme) and never hard-code values.
 *
 * The shape is intentionally plain (framework-neutral). It maps cleanly onto a
 * Shopify Restyle theme or a Tamagui theme — see docs/04-COMPONENT-LIBRARY.md.
 * When we adopt the styling engine, wrap these values; don't duplicate them.
 */

// ---------------------------------------------------------------------------
// Palette — raw values. Do not use these directly in components; use `theme`.
// ---------------------------------------------------------------------------
const palette = {
  paper: '#F7F6F2',
  white: '#FFFFFF',
  ink900: '#17181C',
  ink500: '#5B5E66',
  ink100: '#E4E3DE',

  cobalt: '#2E44FF',
  cobaltDark: '#1E2FCC',
  cobaltWash: '#EAECFF',
  cobaltBright: '#5A6BFF', // accent for dark mode

  green: '#16A46B',
  amber: '#E0A100',
  red: '#E5484D',

  // dark neutrals
  night900: '#0E0F12',
  night800: '#17181C',
  night100: '#F4F4F2',
  night300: '#9A9CA3',
  night050: '#2A2C31',
} as const;

// ---------------------------------------------------------------------------
// Semantic colours per theme. Reference these by role, not by hue.
// ---------------------------------------------------------------------------
export const colors = {
  light: {
    canvas: palette.paper,
    surface: palette.white,
    ink: palette.ink900,
    inkMuted: palette.ink500,
    hairline: palette.ink100,
    accent: palette.cobalt,
    accentPressed: palette.cobaltDark,
    accentWash: palette.cobaltWash,
    // feedback ramp — scoring only
    great: palette.green,
    good: palette.amber,
    off: palette.red,
    onAccent: palette.white,
  },
  dark: {
    canvas: palette.night900,
    surface: palette.night800,
    ink: palette.night100,
    inkMuted: palette.night300,
    hairline: palette.night050,
    accent: palette.cobaltBright,
    accentPressed: palette.cobalt,
    accentWash: '#20264D',
    great: palette.green,
    good: palette.amber,
    off: palette.red,
    onAccent: palette.night900,
  },
} as const;

// ---------------------------------------------------------------------------
// Spacing — 4pt scale.
// ---------------------------------------------------------------------------
export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
  '3xl': 64,
} as const;

// ---------------------------------------------------------------------------
// Radii.
// ---------------------------------------------------------------------------
export const radii = {
  sm: 8,
  md: 12,
  lg: 20,
  pill: 999,
} as const;

// ---------------------------------------------------------------------------
// Typography. Families load via expo-font at startup.
// ---------------------------------------------------------------------------
export const fonts = {
  display: 'SpaceGrotesk_700Bold',
  displayMedium: 'SpaceGrotesk_500Medium',
  bodyRegular: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemibold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
} as const;

export const textVariants = {
  display: { fontFamily: fonts.display, fontSize: 48, lineHeight: 52 },
  h1: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38 },
  h2: { fontFamily: fonts.bodySemibold, fontSize: 24, lineHeight: 30 },
  title: { fontFamily: fonts.bodySemibold, fontSize: 20, lineHeight: 26 },
  body: { fontFamily: fonts.bodyRegular, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16 },
} as const;

// ---------------------------------------------------------------------------
// Elevation — near-flat. Prefer hairline borders for structure.
// ---------------------------------------------------------------------------
export const elevation = {
  e0: { shadowOpacity: 0, elevation: 0 },
  e1: {
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  e2: {
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
} as const;

// ---------------------------------------------------------------------------
// Motion. Durations in ms. Honour reduced-motion at call sites.
// ---------------------------------------------------------------------------
export const motion = {
  duration: { fast: 120, base: 220, slow: 420, reveal: 700 },
  easing: { standard: [0.2, 0, 0, 1], decelerate: [0, 0, 0, 1] },
  spring: { damping: 14, stiffness: 140, mass: 1 }, // one gentle overshoot
} as const;

// ---------------------------------------------------------------------------
// Game-drawing tokens. Shared by every game's canvas + reveal.
// ---------------------------------------------------------------------------
export const drawing = {
  referenceStrokeWidth: 4, // the shown line/shape
  userStrokeWidth: 6, // the player's stroke (accent)
  idealStrokeWidth: 3, // the "perfect" ghost overlay
  ghostOpacity: 0.35,
  ribbonOpacity: 0.25, // deviation ribbon fill
  gridOpacity: 0.5, // hairline background grid
  hitSlop: 12,
} as const;

export const zIndices = {
  base: 0,
  canvasOverlay: 10,
  sheet: 100,
  toast: 200,
} as const;

// ---------------------------------------------------------------------------
// Assembled theme objects (what components consume).
// ---------------------------------------------------------------------------
export const lightTheme = {
  colors: colors.light,
  spacing,
  radii,
  textVariants,
  fonts,
  elevation,
  motion,
  drawing,
  zIndices,
} as const;

export const darkTheme = {
  ...lightTheme,
  colors: colors.dark,
} as const;

export type Theme = typeof lightTheme;
export type ThemeColor = keyof typeof colors.light;
export type SpacingToken = keyof typeof spacing;
export type TextVariant = keyof typeof textVariants;
