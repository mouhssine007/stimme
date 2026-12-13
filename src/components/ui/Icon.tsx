import type { LucideIcon } from 'lucide-react-native';
import { useLanguageStore } from '@/stores/languageStore';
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
  const rtl = useLanguageStore(s => s.isRTL);
  return (
    <Glyph
      size={iconSizes[size]}
      color={color}
      strokeWidth={ICON_STROKE}
      absoluteStrokeWidth
      style={directional && rtl ? { transform: [{ scaleX: -1 }] } : undefined}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
