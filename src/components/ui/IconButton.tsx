import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';
import { colors, radii, touchTarget } from '@/theme';
import { Icon } from './Icon';

type Props = { icon: LucideIcon; label: string; onPress: () => void; directional?: boolean; color?: string };

/** 48 dp touch target around a 24 dp Lucide icon. */
export function IconButton({ icon, label, onPress, directional, color = colors.textPrimary }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
    >
      <Icon icon={icon} color={color} directional={directional} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: touchTarget.min, height: touchTarget.min, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill },
  pressed: { backgroundColor: colors.sage },
});
