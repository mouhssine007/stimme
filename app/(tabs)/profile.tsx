import { FritzDevPanel } from '@/components/companion/FritzDevPanel';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Switch, View } from 'react-native';
import {
  AppText,
  Chip,
  EditorialHeader,
  LanguageSelector,
  PremiumCard,
  PremiumScreen,
  SectionHeader,
  SecondaryButton,
  TextField,
} from '@/components/ui';
import { DAILY_GOALS } from '@/features/onboarding/preferences';
import { useLearnerStats } from '@/hooks/useLearnerStats';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { colors, spacing } from '@/theme';

/** Phase 2 profile: guest status, real stats, language, goal and Fritz preference. */
export default function Profile() {
  const { t } = useTranslation();
  const prefs = usePreferencesStore((s) => s.prefs);
  const update = usePreferencesStore((s) => s.update);
  const stats = useLearnerStats();
  const [name, setName] = useState(prefs.learnerName ?? '');
  const nameChanged = (name.trim() || null) !== prefs.learnerName;

  const statRows: [string, number][] = [
    [t('profile.statLessons'), stats?.completedLessons ?? 0],
    [t('profile.statWords'), stats?.vocabularyCount ?? 0],
    [t('profile.statMinutes'), stats?.studyMinutesToday ?? 0],
    [t('profile.statSaved'), stats?.savedWords ?? 0],
  ];

  return (
    <PremiumScreen header={<EditorialHeader title={t('profile.title')} />}>
      <PremiumCard>
        <AppText variant="title">{prefs.learnerName ?? t('profile.guest')}</AppText>
        <AppText variant="small" tone="secondary">
          {t('profile.guestNote')}
        </AppText>
      </PremiumCard>

      <SectionHeader title={t('profile.statsTitle')} />
      <View style={styles.grid}>
        {statRows.map(([label, value]) => (
          <PremiumCard key={label} style={styles.stat}>
            <AppText variant="headline">{value}</AppText>
            <AppText variant="caption" tone="secondary">
              {label}
            </AppText>
          </PremiumCard>
        ))}
      </View>

      <SectionHeader title={t('profile.preferencesTitle')} />
      <AppText variant="label">{t('language.label')}</AppText>
      <LanguageSelector />

      <TextField label={t('profile.nameLabel')} value={name} onChangeText={setName} maxLength={40} autoCapitalize="words" />
      {nameChanged ? (
        <SecondaryButton label={t('actions.save')} onPress={() => void update({ learnerName: name.trim() || null })} />
      ) : null}

      <AppText variant="label">{t('profile.dailyGoal')}</AppText>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {DAILY_GOALS.map((g) => (
          <Chip
            key={String(g)}
            label={g === 'flexible' ? t('onboarding.goal.flexible') : t('onboarding.goal.minutes', { count: g })}
            selected={prefs.dailyGoal === g}
            onPress={() => void update({ dailyGoal: g })}
          />
        ))}
      </View>

      <PremiumCard>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <AppText variant="label">{t('profile.companion')}</AppText>
            <AppText variant="small" tone="secondary">
              {t('profile.companionNote')}
            </AppText>
          </View>
          <Switch
            accessibilityLabel={t('profile.companion')}
            value={prefs.companionEnabled}
            onValueChange={(v) => void update({ companionEnabled: v })}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor={colors.surface}
          />
        </View>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <AppText variant="label">{t('profile.fritzVoice')}</AppText>
            <AppText variant="small" tone="secondary">
              {t('profile.fritzVoiceNote')}
            </AppText>
          </View>
          <Switch
            accessibilityLabel={t('profile.fritzVoice')}
            value={prefs.fritzVoiceEnabled}
            disabled={!prefs.companionEnabled}
            onValueChange={(v) => void update({ fritzVoiceEnabled: v })}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor={colors.surface}
          />
        </View>
      </PremiumCard>
      <FritzDevPanel />
    </PremiumScreen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  stat: { flexBasis: '46%', flexGrow: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, gap: 2 },
});
