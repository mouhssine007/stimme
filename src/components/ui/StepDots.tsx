import { StyleSheet, View } from 'react-native';
import { colors, radii, spacing } from '@/theme';

export function StepDots({ total, current, label }: { total: number; current: number; label: string }) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 1, max: total, now: current }}
    >
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[styles.dot, i + 1 === current && styles.active]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: radii.pill, backgroundColor: colors.border },
  active: { width: 24, backgroundColor: colors.primary },
});
