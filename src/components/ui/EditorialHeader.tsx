import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '@/theme';
import { AppText } from './AppText';

type Props = { title: string; subtitle?: string; leading?: ReactNode; trailing?: ReactNode };

/** Serif page title with optional subtitle and side actions (mirrors in RTL). */
export function EditorialHeader({ title, subtitle, leading, trailing }: Props) {
  return (
    <View style={styles.row}>
      {leading ? <View style={styles.side}>{leading}</View> : null}
      <View style={styles.titles}>
        <AppText variant="headline" accessibilityRole="header">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="small" tone="secondary">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing ? <View style={styles.side}>{trailing}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.background,
  },
  titles: { flex: 1, gap: spacing.xs },
  side: { minWidth: 48, alignItems: 'center' },
});
