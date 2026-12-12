import type { LucideIcon } from 'lucide-react-native';
import { I18nManager } from 'react-native';
import { colors, iconSizes } from '@/theme';

/** One stroke weight for every Lucide icon in the app (D-09). */
export const ICON_STROKE = 1.75;

type Props = {
  icon: LucideIcon;
  size?: keyof typeof iconSizes;
  color?: string;
  /** Flip arrows/chevrons in RTL. */
  directional?: boolean;
};

export function Icon({ icon: Glyph, size = 'lg', color = colors.textPrimary, directional }: Props) {
  return (
    <Glyph
      size={iconSizes[size]}
      color={color}
      strokeWidth={ICON_STROKE}
      absoluteStrokeWidth
      style={directional && I18nManager.isRTL ? { transform: [{ scaleX: -1 }] } : undefined}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
