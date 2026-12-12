import { StyleSheet, View } from 'react-native';
import { colors, radii } from '@/theme';

type Props = { value: number; accessibilityLabel: string; height?: number };

/** Determinate progress (0..1). Fills from the start edge, so it mirrors in RTL. */
export function ProgressBar({ value, accessibilityLabel, height = 6 }: Props) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={[styles.track, { height, borderRadius: radii.pill }]}
    >
      <View style={[styles.fill, { width: `${clamped * 100}%`, borderRadius: radii.pill }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { backgroundColor: colors.sage, overflow: 'hidden', alignSelf: 'stretch' },
  fill: { height: '100%', backgroundColor: colors.primary },
});
