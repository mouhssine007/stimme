import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View, type DimensionValue } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/ui/AppText';
import { SecondaryButton } from '@/components/ui/Buttons';
import { colors, durations, radii, spacing } from '@/theme';

/** Calm pulsing placeholder; static when the user prefers reduced motion. */
export function LoadingSkeleton({ lines = 3, width = '100%' }: { lines?: number; width?: DimensionValue }) {
  const { t } = useTranslation();
  const [opacity] = useState(() => new Animated.Value(0.6));

  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || cancelled) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(opacity, { toValue: 1, duration: durations.slow * 2, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0.6, duration: durations.slow * 2, useNativeDriver: true }),
        ]),
      );
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [opacity]);

  return (
    <View accessible accessibilityLabel={t('states.loading')} accessibilityRole="progressbar" style={styles.skeleton}>
      {Array.from({ length: lines }, (_, i) => (
        <Animated.View
          key={i}
          style={[styles.line, { opacity, width: i === lines - 1 ? '60%' : width }]}
        />
      ))}
    </View>
  );
}

export function EmptyState({ title, body }: { title?: string; body?: string }) {
  const { t } = useTranslation();
  return (
    <View style={styles.state}>
      <AppText variant="title" center>
        {title ?? t('states.emptyTitle')}
      </AppText>
      {body ? (
        <AppText tone="secondary" center>
          {body}
        </AppText>
      ) : null}
    </View>
  );
}

export function ErrorState({ title, body, onRetry }: { title?: string; body?: string; onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.state} accessibilityRole="alert">
      <AppText variant="title" tone="danger" center>
        {title ?? t('states.errorTitle')}
      </AppText>
      {body ? (
        <AppText tone="secondary" center>
          {body}
        </AppText>
      ) : null}
      {onRetry ? <SecondaryButton label={t('states.retry')} onPress={onRetry} fullWidth={false} /> : null}
    </View>
  );
}

/** Slim, non-blocking banner. Connectivity detection is wired in Phase 6. */
export function OfflineNotice({ visible }: { visible: boolean }) {
  const { t } = useTranslation();
  if (!visible) return null;
  return (
    <View style={styles.offline} accessibilityRole="alert">
      <AppText variant="small" tone="inverse">
        {t('states.offline')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: { gap: spacing.sm },
  line: { height: 14, borderRadius: radii.sm, backgroundColor: colors.border },
  state: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg },
  offline: { backgroundColor: colors.navy, paddingVertical: spacing.sm, paddingHorizontal: spacing.lg },
});
