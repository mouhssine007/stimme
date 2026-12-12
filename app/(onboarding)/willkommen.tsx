import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppText, GermanText, IllustratedHero, LanguageSelector, SectionHeader, TextField } from '@/components/ui';
import { OnboardingFrame } from '@/features/onboarding/OnboardingFrame';
import { usePreferencesStore } from '@/stores/preferencesStore';

/** Screen 1: Willkommen — branding, interface language, optional name. */
export default function Willkommen() {
  const { t } = useTranslation();
  const router = useRouter();
  const saved = usePreferencesStore((s) => s.prefs.learnerName);
  const update = usePreferencesStore((s) => s.update);
  const [name, setName] = useState(saved ?? '');

  const next = async () => {
    const trimmed = name.trim();
    await update({ learnerName: trimmed ? trimmed.slice(0, 40) : null });
    router.push('/(onboarding)/journey');
  };

  return (
    <OnboardingFrame step={1} ctaLabel={t('actions.continue')} onCta={() => void next()}>
      <IllustratedHero eyebrow={t('onboarding.willkommen.eyebrow')} title={t('app.name')} caption={t('app.tagline')} />
      <GermanText variant="headline">Willkommen!</GermanText>
      <AppText tone="secondary">{t('onboarding.willkommen.body')}</AppText>
      <SectionHeader title={t('onboarding.willkommen.languageTitle')} />
      <LanguageSelector />
      <TextField
        label={t('onboarding.willkommen.nameLabel')}
        hint={t('onboarding.willkommen.nameHint')}
        placeholder={t('onboarding.willkommen.namePlaceholder')}
        value={name}
        onChangeText={setName}
        maxLength={40}
        autoCapitalize="words"
        autoComplete="given-name"
        returnKeyType="done"
      />
    </OnboardingFrame>
  );
}
