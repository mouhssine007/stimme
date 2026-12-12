/**
 * PHASE 1 FOUNDATION CHECK (development only).
 * Exercises tokens, fonts, i18n/RTL, SQLite migrations, the content
 * repository and Zod validation end to end. Replaced by the splash and
 * onboarding flow in Phase 2; it must not ship in a release build.
 */
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import {
  AppText,
  EditorialHeader,
  ErrorState,
  GermanText,
  LanguageSelector,
  LoadingSkeleton,
  PremiumCard,
  PremiumScreen,
  ProgressBar,
  SectionHeader,
} from '@/components/ui';
import { isAppwriteConfigured, isRemoteContentConfigured } from '@/config/env';
import { extractVocabulary } from '@/features/curriculum/vocabularyIndex';
import { useRepositories } from '@/hooks/useRepositories';
import type { Lesson } from '@/schemas/lesson';
import type { ContentSource } from '@/repositories/types';
import { useLanguageStore } from '@/stores/languageStore';
import { spacing } from '@/theme';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; lesson: Lesson; source: ContentSource; vocabCount: number; schemaVersion: number };

export default function FoundationCheck() {
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const { content } = useRepositories();
  const language = useLanguageStore((s) => s.language);
  const [state, setState] = useState<State>({ status: 'loading' });

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const result = await content.getLesson('a1-day-001');
      if (cancelled) return;
      if (!result.ok) {
        setState({ status: 'error', message: result.error.kind });
        return;
      }
      const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
      if (cancelled) return;
      setState({
        status: 'ready',
        lesson: result.value,
        source: result.source,
        vocabCount: extractVocabulary(result.value).length,
        schemaVersion: version?.user_version ?? 0,
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [content, db, attempt]);

  const retry = () => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  };

  return (
    <PremiumScreen header={<EditorialHeader title={t('app.name')} subtitle={t('app.tagline')} />}>
      <AppText tone="secondary">{t('foundation.intro')}</AppText>
      <LanguageSelector />

      <SectionHeader title={t('foundation.lesson')} />
      {state.status === 'loading' && <LoadingSkeleton />}
      {state.status === 'error' && <ErrorState body={state.message} onRetry={retry} />}
      {state.status === 'ready' && (
        <PremiumCard>
          <GermanText variant="title">{state.lesson.title.de}</GermanText>
          <AppText variant="small" tone="secondary">
            {state.lesson.title[language]}
          </AppText>
          <AppText variant="label">{t('foundation.objectives')}</AppText>
          <AppText>{state.lesson.objectives[language]}</AppText>
          <View style={{ gap: spacing.xs }}>
            <AppText variant="caption" tone="secondary">
              {t('foundation.source')}: {state.source} · {t('foundation.vocabulary')}: {state.vocabCount}
            </AppText>
          </View>
        </PremiumCard>
      )}

      <SectionHeader title={t('foundation.config')} />
      <PremiumCard>
        <AppText>
          {t('foundation.appwrite')}: {isAppwriteConfigured() ? t('foundation.configured') : t('foundation.notConfigured')}
        </AppText>
        <AppText>
          {t('foundation.remoteContent')}:{' '}
          {isRemoteContentConfigured() ? t('foundation.configured') : t('foundation.notConfigured')}
        </AppText>
        {state.status === 'ready' && (
          <>
            <AppText>
              {t('foundation.database')}: {t('foundation.schemaVersion', { version: state.schemaVersion })}
            </AppText>
            <ProgressBar value={state.schemaVersion > 0 ? 1 : 0} accessibilityLabel={t('foundation.database')} />
          </>
        )}
      </PremiumCard>
    </PremiumScreen>
  );
}
