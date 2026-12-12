import type { TextStyle } from 'react-native';
import {
  arabicLineHeightFactor,
  colors,
  fontFamilies,
  fontSizes,
  lineHeights,
} from './tokens';

export type TextVariant = 'display' | 'headline' | 'title' | 'bodyLarge' | 'body' | 'small' | 'caption' | 'label';

/** Script of the text being rendered, not the interface language. */
export type TextScript = 'latin' | 'arabic';

const base: Record<TextVariant, TextStyle> = {
  display: { fontFamily: fontFamilies.serifBold, fontSize: fontSizes.display, lineHeight: lineHeights.display },
  headline: { fontFamily: fontFamilies.serif, fontSize: fontSizes.headline, lineHeight: lineHeights.headline },
  title: { fontFamily: fontFamilies.serif, fontSize: fontSizes.title, lineHeight: lineHeights.title },
  bodyLarge: { fontFamily: fontFamilies.sans, fontSize: fontSizes.bodyLarge, lineHeight: lineHeights.bodyLarge },
  body: { fontFamily: fontFamilies.sans, fontSize: fontSizes.body, lineHeight: lineHeights.body },
  small: { fontFamily: fontFamilies.sans, fontSize: fontSizes.small, lineHeight: lineHeights.small },
  caption: { fontFamily: fontFamilies.sansMedium, fontSize: fontSizes.caption, lineHeight: lineHeights.caption },
  label: { fontFamily: fontFamilies.sansSemiBold, fontSize: fontSizes.body, lineHeight: lineHeights.body },
};

const isSerif = (v: TextVariant) => v === 'display' || v === 'headline' || v === 'title';

/**
 * Resolve a text style. Arabic text uses Noto Sans Arabic with a taller line
 * height; serif headings in Arabic fall back to the Arabic face because the
 * editorial serif has no Arabic glyphs.
 */
export function textStyle(variant: TextVariant, script: TextScript = 'latin'): TextStyle {
  const style = { color: colors.textPrimary, ...base[variant] };
  if (script === 'arabic') {
    const strong = isSerif(variant) || variant === 'label';
    return {
      ...style,
      fontFamily: strong ? fontFamilies.arabicSemiBold : fontFamilies.arabic,
      lineHeight: Math.round((style.lineHeight ?? fontSizes.body) * arabicLineHeightFactor),
    };
  }
  return style;
}
