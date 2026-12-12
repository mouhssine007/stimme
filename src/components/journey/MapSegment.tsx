import Check from 'lucide-react-native/icons/check';
import Lock from 'lucide-react-native/icons/lock';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Image } from 'expo-image';
import { ILLUSTRATIONS, type IllustrationId } from '@/assets/illustrations';
import { FritzMascot } from '@/components/companion';
import { AppText, Icon, Illustration } from '@/components/ui';
import { A1_WEEK_THEMES } from '@/features/curriculum/framework';
import type { JourneyDay, JourneyWeek } from '@/features/curriculum/journey';
import { segmentLayout } from '@/features/curriculum/mapGeometry';
import type { Localized } from '@/schemas/lesson';
import { colors, fontFamilies, radii, shadows, spacing } from '@/theme';
import { ASSESSMENT_NODE_SIZE, DayNode, NODE_SIZE } from './DayNode';

const BADGE = 62;
/** Reused owner decor while week art is pending (no new assets). */
const PARCHMENT = require('../../../assets/backgrounds/bg-parchment.webp');
const BOOKS = require('../../../assets/decor/books-stack.png');
const FRITZ = 64;
const pad = (n: number) => String(n).padStart(2, '0') as '01';

type Props = {
  week: JourneyWeek;
  width: number;
  height: number;
  /** Localized lesson titles for published days, keyed by day. */
  titles: Record<number, Localized | undefined>;
  language: 'en' | 'ar';
  onDayPress: (day: JourneyDay) => void;
};

/** One illustrated week of the Heidelberg map: art, dotted path, week badge and 7 checkpoints. */
function MapSegmentImpl({ week, width, height, titles, language, onDayPress }: Props) {
  const { t } = useTranslation();
  const { side, badge, nodes, path } = segmentLayout(width, height, week.week);
  const theme = A1_WEEK_THEMES[week.week - 1]!;
  const mapId = `WC-05-${pad(week.week)}` as IllustrationId;
  const badgeId = `CA-${pad(week.week)}` as IllustrationId;
  const reachable = week.days.some((d) => d.state === 'completed' || d.state === 'available');
  const done = week.days.every((d) => d.state === 'completed');
  const isCurrentWeek = week.days.some((d) => d.current);

  // Week card sits beside its badge, toward the inside of the curve.
  const cardWidth = width * 0.62 - BADGE / 2;
  const cardLeft = side === 1 ? badge.x + BADGE / 2 - 6 : badge.x - BADGE / 2 + 6 - cardWidth;
  const labelWidth = width * 0.4;

  return (
    <View style={{ width, height }}>
      {ILLUSTRATIONS[mapId].source ? (
        <Illustration id={mapId} style={StyleSheet.absoluteFill} />
      ) : (
        <Image source={PARCHMENT} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      )}

      <Svg style={StyleSheet.absoluteFill} width={width} height={height} pointerEvents="none">
        <Path d={path} stroke="rgba(245, 240, 228, 0.75)" strokeWidth={8} fill="none" strokeLinecap="round" />
        <Path d={path} stroke={colors.primary} strokeWidth={3.5} strokeDasharray="0.1 10" strokeLinecap="round" fill="none" />
      </Svg>

      {/* Week card + illustrated badge (CA art). */}
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={t('learn.weekA11y', {
          week: week.week,
          from: week.from,
          to: week.to,
          theme: t(`learn.themes.${theme}`),
        })}
        style={[styles.card, { left: cardLeft, top: badge.y - 36, width: cardWidth }, side === 1 ? styles.cardPadStart : styles.cardPadEnd]}
      >
        <AppText variant="title" style={styles.weekTitle} numberOfLines={1}>
          {t('learn.week', { week: week.week })}
        </AppText>
        <AppText variant="caption" tone="secondary" numberOfLines={1}>
          {t('learn.days', { from: week.from, to: week.to })}
        </AppText>
        <AppText variant="caption" style={styles.theme} numberOfLines={1}>
          {t(`learn.themes.${theme}`)}
        </AppText>
      </View>
      <View
        style={[
          styles.badge,
          { left: badge.x - BADGE / 2, top: badge.y - BADGE / 2 },
          isCurrentWeek && styles.badgeCurrent,
        ]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {ILLUSTRATIONS[badgeId].source ? (
          <Illustration id={badgeId} style={styles.badgeArt} />
        ) : (
          <Image source={BOOKS} style={styles.badgeFallback} contentFit="contain" accessible={false} />
        )}
        {!reachable ? <View style={styles.badgeVeil} /> : null}
        {done || !reachable ? (
          <View style={[styles.badgeChip, done ? styles.chipDone : styles.chipLocked]}>
            <Icon icon={done ? Check : Lock} size="sm" color={done ? colors.onPrimary : colors.accentGold} />
          </View>
        ) : null}
      </View>

      {/* Checkpoints with their labels; Fritz marks the current day. */}
      {week.days.map((day, i) => {
        const p = nodes[i]!;
        const size = day.kind === 'assessment' ? ASSESSMENT_NODE_SIZE : NODE_SIZE;
        const labelOnLeft = p.x >= width / 2;
        const rawLeft = labelOnLeft ? p.x - size / 2 - 8 - labelWidth : p.x + size / 2 + 8;
        const labelLeft = Math.max(8, Math.min(width - 8 - labelWidth, rawLeft));
        const title = titles[day.day]?.[language];
        return (
          <View key={day.day} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
            <View
              pointerEvents="none"
              style={[styles.label, { left: labelLeft, top: p.y - 22, width: labelWidth }, labelOnLeft ? styles.labelToEnd : styles.labelToStart]}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <View style={[styles.labelPill, day.state === 'unpublished' && styles.labelMuted]}>
                <AppText variant="caption" style={styles.labelDay} numberOfLines={1}>
                  {day.kind === 'assessment' ? t('learn.assessmentShort') : t('learn.dayN', { day: day.day })}
                </AppText>
                {title ? (
                  <AppText variant="caption" tone="secondary" numberOfLines={1} style={styles.labelTitle}>
                    {title}
                  </AppText>
                ) : null}
              </View>
            </View>
            {day.current ? (
              <FritzMascot
                state="studying"
                size={FRITZ}
                style={{
                  position: 'absolute',
                  top: p.y - FRITZ + 10,
                  left: Math.max(0, Math.min(width - FRITZ, labelOnLeft ? p.x + size / 2 - 4 : p.x - size / 2 - FRITZ + 4)),
                }}
              />
            ) : null}
            <DayNode day={day} onPress={onDayPress} style={{ left: p.x - size / 2, top: p.y - size / 2 }} />
          </View>
        );
      })}
    </View>
  );
}

export const MapSegment = memo(MapSegmentImpl);

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 252, 245, 0.95)',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    ...shadows.card,
  },
  cardPadStart: { paddingLeft: spacing.xl },
  cardPadEnd: { paddingRight: spacing.xl },
  weekTitle: { fontFamily: fontFamilies.serifBold, fontSize: 22, lineHeight: 26 },
  theme: { color: colors.primary },

  badge: {
    position: 'absolute',
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    borderWidth: 3,
    borderColor: colors.accentGold,
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  badgeCurrent: { borderColor: colors.burgundy },
  badgeFallback: { width: '100%', height: '100%', transform: [{ scale: 0.8 }] },
  badgeArt: { width: '100%', height: '100%', borderRadius: BADGE / 2 },
  badgeVeil: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: BADGE / 2, backgroundColor: 'rgba(245, 240, 228, 0.55)' },
  badgeChip: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  chipDone: { backgroundColor: colors.primary, borderColor: colors.accentGold },
  chipLocked: { backgroundColor: colors.surface, borderColor: colors.accentGold },

  // Physical alignment (the map is never mirrored): hug the checkpoint.
  label: { position: 'absolute', height: 44, justifyContent: 'center', direction: 'ltr' },
  labelToEnd: { alignItems: 'flex-end' },
  labelToStart: { alignItems: 'flex-start' },
  labelPill: {
    maxWidth: '100%',
    backgroundColor: 'rgba(255, 252, 245, 0.9)',
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    alignItems: 'center',
  },
  labelMuted: { opacity: 0.8 },
  labelDay: { fontFamily: fontFamilies.sansSemiBold, color: colors.textPrimary },
  labelTitle: { fontSize: 11, lineHeight: 14 },
});
