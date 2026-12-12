import type { TextStyle } from 'react-native';
import {
  arabicLineHeightFactor,
  colors,
  fontFamilies,
  fontSizes,
  letterSpacings,
  lineHeights,
} from './tokens';

export type TextVariant = 'display' | 'headline' | 'title' | 'bodyLarge' | 'body' | 'small' | 'caption' | 'label';

/** Script of the text being rendered, not the interface language. */
export type TextScript = 'latin' | 'arabic';

const v = (fontFamily: string, key: TextVariant): TextStyle => ({
  fontFamily,
  fontSize: fontSizes[key === 'label' ? 'body' : key],
  lineHeight: lineHeights[key === 'label' ? 'body' : key],
  letterSpacing: letterSpacings[key],
});

/** Serif only for display and headline; every other variant is Manrope. */
const base: Record<TextVariant, TextStyle> = {
  display: v(fontFamilies.serifBold, 'display'),
  headline: v(fontFamilies.serif, 'headline'),
  title: v(fontFamilies.sansSemiBold, 'title'),
  bodyLarge: v(fontFamilies.sans, 'bodyLarge'),
  body: v(fontFamilies.sans, 'body'),
  small: v(fontFamilies.sans, 'small'),
  caption: v(fontFamilies.sansMedium, 'caption'),
  label: v(fontFamilies.sansSemiBold, 'label'),
};

const arabicFamily: Record<TextVariant, string> = {
  display: fontFamilies.arabicSemiBold,
  headline: fontFamilies.arabicSemiBold,
  title: fontFamilies.arabicSemiBold,
  label: fontFamilies.arabicSemiBold,
  caption: fontFamilies.arabicMedium,
  bodyLarge: fontFamilies.arabic,
  body: fontFamilies.arabic,
  small: fontFamilies.arabic,
};

/**
 * Resolve a text style. Arabic text uses Noto Sans Arabic with a taller line
 * height; serif headings in Arabic fall back to the Arabic face because the
 * editorial serif has no Arabic glyphs.
 */
export function textStyle(variant: TextVariant, script: TextScript = 'latin'): TextStyle {
  const style = { color: colors.textPrimary, ...base[variant] };
  if (script === 'arabic') {
    return {
      ...style,
      fontFamily: arabicFamily[variant],
      letterSpacing: 0, // tracking breaks Arabic joining
      lineHeight: Math.round((style.lineHeight ?? fontSizes.body) * arabicLineHeightFactor),
    };
  }
  return style;
}
