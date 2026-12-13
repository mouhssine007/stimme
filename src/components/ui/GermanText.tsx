import { Text, View, type TextProps } from 'react-native';
import { colors, fontFamilies, textStyle, type TextVariant } from '@/theme';

export type GermanTextProps = TextProps & {
  variant?: TextVariant;
  /** Opt-in editorial serif for a featured German word; lesson content stays sans. */
  editorial?: boolean;
  center?: boolean;
};

/**
 * German learning content: always left-to-right, Latin typography, German
 * language tag for screen readers, even inside an Arabic RTL interface.
 */
export function GermanText({ variant = 'bodyLarge', editorial = false, center, style, ...rest }: GermanTextProps) {
  const base = textStyle(variant, 'latin');
  if (rest.children === '' || rest.children == null) return null;
  return (
    <View style={{ direction: 'ltr', alignSelf: 'stretch' }}>
      <Text
        accessibilityLanguage="de-DE"
        maxFontSizeMultiplier={1.6}
        {...rest}
        style={[
          base,
          editorial && { fontFamily: fontFamilies.serif },
          { color: colors.textPrimary, writingDirection: 'ltr', textAlign: center ? 'center' : 'left' },
          style,
        ]}
      />
    </View>
  );
}
