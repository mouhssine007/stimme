import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '@/theme';
import { AppText } from './AppText';

/** Serif section title with a short gold rule, editorial style. */
export function SectionHeader({ title, caption }: { title: string; caption?: string }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.rule} />
      <AppText variant="title" accessibilityRole="header">
        {title}
      </AppText>
      {caption ? (
        <AppText variant="small" tone="secondary">
          {caption}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  rule: { width: 32, height: 2, backgroundColor: colors.accentGold, borderRadius: 1 },
});
