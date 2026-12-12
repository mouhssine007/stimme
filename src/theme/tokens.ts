/**
 * STIMME design tokens: "Germanic Editorial Luxury 2027".
 * Palette values are the approved values from STIMME_V1_SPEC.md section 8.
 * Do not use colors estimated from the reference boards.
 */
import { Platform } from 'react-native';

export const palette = {
  background: '#F5F0E4',
  surface: '#FFFCF5',
  primary: '#244638',
  navy: '#192C3D',
  accentGold: '#B49353',
  burgundy: '#793D45',
  sage: '#E5EBDD',
  border: '#DDD3BE',
  textPrimary: '#24352F',
  textSecondary: '#666A62',
} as const;

/** Semantic roles built only from the approved palette. */
export const colors = {
  ...palette,
  onPrimary: palette.surface,
  success: palette.primary,
  successSurface: palette.sage,
  danger: palette.burgundy,
  focus: palette.accentGold,
  disabledSurface: palette.border,
  disabledText: palette.textSecondary,
  overlay: 'rgba(25, 44, 61, 0.45)', // navy at 45 %
} as const;

/** Approved spacing scale (dp). */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

export const borders = {
  hairline: 1,
  emphasis: 1.5,
} as const;

/**
 * Typography: about 20 % editorial serif (brand, screen headings, hero
 * titles) and 80 % functional sans (interface, lessons, cards, navigation).
 */
export const fontFamilies = {
  /** Bodoni Moda: wordmark, screen headings, editorial hero titles only. */
  serif: 'BodoniModa_500Medium',
  serifBold: 'BodoniModa_600SemiBold',
  /** Manrope: everything functional. */
  sans: 'Manrope_400Regular',
  sansMedium: 'Manrope_500Medium',
  sansSemiBold: 'Manrope_600SemiBold',
  /** IBM Plex Sans Arabic: Arabic interface and explanations. */
  arabic: 'IBMPlexSansArabic_400Regular',
  arabicMedium: 'IBMPlexSansArabic_500Medium',
  arabicSemiBold: 'IBMPlexSansArabic_600SemiBold',
} as const;

export const fontSizes = {
  caption: 12,
  small: 14,
  body: 16,
  bodyLarge: 18,
  title: 18,
  headline: 24,
  display: 30,
} as const;

/** Line heights paired with font sizes; Arabic needs extra vertical room. */
export const lineHeights = {
  caption: 16,
  small: 20,
  body: 24,
  bodyLarge: 26,
  title: 24,
  headline: 30,
  display: 36,
} as const;

/** Tracking per variant: tighter for large serif, slightly open for small caps-like labels. */
export const letterSpacings = {
  display: -0.4,
  headline: -0.2,
  title: -0.1,
  bodyLarge: 0,
  body: 0,
  small: 0,
  caption: 0.2,
  label: 0.1,
  /** Uppercase eyebrows and the wordmark. */
  eyebrow: 1.6,
} as const;

export const arabicLineHeightFactor = 1.25;

export const iconSizes = {
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
} as const;

/** Minimum practical touch target on Android (spec section 8). */
export const touchTarget = {
  min: 48,
} as const;

export const durations = {
  fast: 150,
  base: 220,
  slow: 350,
} as const;

/** Restrained elevation only; the identity avoids heavy shadows. */
export const shadows = {
  none: {},
  card: Platform.select({
    ios: {
      shadowColor: palette.navy,
      shadowOpacity: 0.06,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
    },
    default: { elevation: 1 },
  }),
} as const;

export const theme = {
  colors,
  spacing,
  radii,
  borders,
  fontFamilies,
  fontSizes,
  lineHeights,
  letterSpacings,
  iconSizes,
  touchTarget,
  durations,
  shadows,
} as const;

export type Theme = typeof theme;
