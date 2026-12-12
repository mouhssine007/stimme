import Check from 'lucide-react-native/icons/check';
import Lock from 'lucide-react-native/icons/lock';
import Play from 'lucide-react-native/icons/play';
import { Image } from 'expo-image';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { I18nManager, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ILLUSTRATIONS, type IllustrationId } from '@/assets/illustrations';
import { AppText, Icon, Illustration } from '@/components/ui';
import { A1_WEEK_THEMES } from '@/features/curriculum/framework';
import type { JourneyDay, JourneyWeek } from '@/features/curriculum/journey';
import {
  DAY_ROW_HEIGHT,
  NODE_START,
  NODE_SWAY,
  WEEK_CARD_HEIGHT,
  WEEK_PAD_TOP,
  WEEK_SECTION_HEIGHT,
  dayRowTop,
  smoothPath,
} from '@/features/curriculum/mapGeometry';
import type { Localized } from '@/schemas/lesson';
import { colors, radii, shadows, spacing } from '@/theme';
import { DayNode, NODE_SIZE } from './DayNode';

const THUMB = 80;
const pad = (n: number) => String(n).padStart(2, '0');
/** Reused owner decor while a week's category art is pending (no new assets). */
const BOOKS = require('../../../assets/decor/books-stack.png');

type Props = {
  week: JourneyWeek;
  width: number;
  titles: Record<number, Localized | undefined>;
  language: 'en' | 'ar';
  onDayPress: (day: JourneyDay) => void;
};

/**
 * One week of the Heidelberg journey: the week's scenery (WC-05-NN, when
 * delivered), a dotted path, the week card with its category art, and seven
 * day rows. Rows follow the interface direction, so in Arabic the path runs
 * down the right side.
 */
function MapSegmentImpl({ week, width, titles, language, onDayPress }: Props) {
  const { t } = useTranslation();
  const theme = A1_WEEK_THEMES[week.week - 1]!;
  const mapId = `WC-05-${pad(week.week)}` as IllustrationId;
  const badgeId = `CA-${pad(week.week)}` as IllustrationId;
  const reachable = week.days.some((d) => d.state === 'completed' || d.state === 'available');
  const done = week.days.every((d) => d.state === 'completed');
  const isCurrentWeek = week.days.some((d) => d.current);

  // Path through the node centres, in physical x (mirrored for RTL).
  const phys = (x: number) => (I18nManager.isRTL ? width - x : x);
  const centre = (i: number) => NODE_START + NODE_SWAY[i]! + NODE_SIZE / 2;
  const path = smoothPath([
    { x: phys(centre(6)), y: 0 },
    { x: phys(centre(0)), y: WEEK_PAD_TOP + WEEK_CARD_HEIGHT / 2 },
    ...week.days.map((_, i) => ({ x: phys(centre(i)), y: dayRowTop(i) + DAY_ROW_HEIGHT / 2 })),
    { x: phys(centre(6)), y: WEEK_SECTION_HEIGHT },
  ]);

  return (
    <View style={{ width, height: WEEK_SECTION_HEIGHT }}>
      {ILLUSTRATIONS[mapId].source ? <Illustration id={mapId} style={StyleSheet.absoluteFill} /> : null}

      <Svg style={StyleSheet.absoluteFill} width={width} height={WEEK_SECTION_HEIGHT} pointerEvents="none">
        <Path d={path} stroke={colors.textPrimary} strokeWidth={3} strokeDasharray="0.1 9" strokeLinecap="round" fill="none" />
      </Svg>

      {/* Week card. */}
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={t('learn.weekA11y', { week: week.week, from: week.from, to: week.to, theme: t(`learn.themes.${theme}`) })}
        style={[styles.weekCard, isCurrentWeek && styles.weekCardCurrent, { marginTop: WEEK_PAD_TOP }]}
      >
        <View style={styles.thumb}>
          {ILLUSTRATIONS[badgeId].source ? (
            <Illustration id={badgeId} style={StyleSheet.absoluteFill} />
          ) : (
            <Image source={BOOKS} style={styles.thumbFallback} contentFit="contain" accessible={false} />
          )}
          {!reachable ? <View style={styles.thumbVeil} /> : null}
        </View>
        <View style={styles.flex}>
          <AppText variant="headline" style={styles.weekTitle} numberOfLines={1}>
            {t('learn.week', { week: week.week })}
          </AppText>
          <AppText variant="small" tone="secondary" numberOfLines={1}>
            {t('learn.days', { from: week.from, to: week.to })}
          </AppText>
          <AppText variant="small" style={styles.theme} numberOfLines={1}>
            {t(`learn.themes.${theme}`)}
          </AppText>
        </View>
        {done ? (
          <View style={[styles.weekChip, styles.chipDone]}>
            <Icon icon={Check} size="sm" color={colors.onPrimary} />
          </View>
        ) : !reachable ? (
          <View style={[styles.weekChip, styles.chipLocked]}>
            <Icon icon={Lock} size="sm" color={colors.textPrimary} />
          </View>
        ) : null}
      </View>

      {/* Day rows. */}
      <View style={styles.rows}>
        {week.days.map((day, i) => (
          <DayRow
            key={day.day}
            day={day}
            sway={NODE_SWAY[i]!}
            title={titles[day.day]?.[language]}
            onPress={onDayPress}
          />
        ))}
      </View>
    </View>
  );
}

function DayRow({
  day,
  sway,
  title,
  onPress,
}: {
  day: JourneyDay;
  sway: number;
  title?: string;
  onPress: (day: JourneyDay) => void;
}) {
  const { t } = useTranslation();
  const name =
    day.kind === 'assessment' ? `${t('learn.dayN', { day: day.day })} · ${t('learn.assessmentShort')}` : t('learn.dayN', { day: day.day });
  const status = day.inProgress && day.state === 'available' ? t('learn.inProgress') : t(`learn.state.${day.state}`);
  const subtitle = title ?? (day.state === 'unpublished' ? t('learn.state.unpublished') : undefined);
  const muted = day.state === 'unpublished';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}${title ? `, ${title}` : ''}, ${status}`}
      onPress={() => onPress(day)}
      style={({ pressed }) => [styles.row, { paddingStart: NODE_START + sway }, pressed && styles.pressed]}
    >
      <DayNode day={day} />
      <View style={[styles.rowCard, day.current && styles.rowCardCurrent, muted && styles.rowCardMuted]}>
        <View style={styles.flex}>
          <AppText variant="label" style={styles.rowName} numberOfLines={1}>
            {name}
          </AppText>
          {subtitle ? (
            <AppText variant="small" tone="secondary" numberOfLines={1} style={styles.rowTitle}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {day.state === 'available' ? (
          <View style={styles.play}>
            <Play size={13} color={colors.onPrimary} fill={colors.onPrimary} strokeWidth={1.75} />
          </View>
        ) : day.state === 'locked' ? (
          <Icon icon={Lock} size="sm" color={colors.textSecondary} />
        ) : day.state === 'completed' ? (
          <Icon icon={Check} size="sm" color={colors.primary} />
        ) : null}
      </View>
    </Pressable>
  );
}

export const MapSegment = memo(MapSegmentImpl);

const CARD_BG = 'rgba(255, 252, 245, 0.96)';

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.85 },

  weekCard: {
    height: WEEK_CARD_HEIGHT,
    marginStart: spacing.xl,
    marginEnd: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: CARD_BG,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  weekCardCurrent: { borderColor: colors.accentGold, borderWidth: 1.5 },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.accentGold,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbFallback: { width: '78%', height: '78%' },
  thumbVeil: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(245, 240, 228, 0.45)' },
  weekTitle: { fontSize: 22, lineHeight: 28, color: colors.textPrimary },
  theme: { color: colors.primary },
  weekChip: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.accentGold,
  },
  chipDone: { backgroundColor: colors.primary },
  chipLocked: { backgroundColor: '#EFE4CC' },

  rows: { marginTop: 14 },
  row: {
    height: DAY_ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingEnd: spacing.lg,
  },
  rowCard: {
    flex: 1,
    height: 50,
    marginStart: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: CARD_BG,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowCardCurrent: { borderColor: colors.burgundy, borderWidth: 1.5, ...shadows.card },
  rowCardMuted: { backgroundColor: 'rgba(255, 252, 245, 0.78)' },
  rowName: { fontSize: 14, lineHeight: 19, color: colors.textPrimary },
  rowTitle: { fontSize: 13, lineHeight: 17 },
  play: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingStart: 2,
  },
});
