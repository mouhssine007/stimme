import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { colors, radii, spacing } from '@/theme';
import { AppText } from './AppText';

type Props = {
  eyebrow?: string;
  title: string;
  caption?: string;
  /** Production watercolor art (ASSET_MANIFEST). Until delivered, a token-based editorial panel is shown. */
  source?: ImageSource;
  aspectRatio?: number;
  compact?: boolean;
};

export function IllustratedHero({ eyebrow, title, caption, source, aspectRatio = 16 / 9, compact }: Props) {
  if (source) {
    return (
      <View style={[styles.frame, { aspectRatio }]}>
        <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
      </View>
    );
  }
  return (
    <View style={[styles.panel, compact && styles.compact]} accessibilityRole="header">
      <View style={styles.innerRule}>
        {eyebrow ? (
          <AppText variant="caption" tone="inverse" style={styles.eyebrow}>
            {eyebrow}
          </AppText>
        ) : null}
        <AppText variant={compact ? 'title' : 'display'} tone="inverse">
          {title}
        </AppText>
        <View style={styles.goldRule} />
        {caption ? (
          <AppText variant="small" tone="inverse" style={styles.caption}>
            {caption}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: radii.lg, overflow: 'hidden', backgroundColor: colors.sage },
  panel: { backgroundColor: colors.primary, borderRadius: radii.lg, padding: spacing.sm },
  compact: { padding: spacing.xs },
  innerRule: {
    borderWidth: 1,
    borderColor: colors.accentGold,
    borderRadius: radii.md,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  eyebrow: { letterSpacing: 1.5, textTransform: 'uppercase', opacity: 0.85 },
  goldRule: { width: 40, height: 2, backgroundColor: colors.accentGold },
  caption: { opacity: 0.9 },
});
