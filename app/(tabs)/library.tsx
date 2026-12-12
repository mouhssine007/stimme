import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, EditorialHeader, GermanText } from '@/components/ui';
import { extractVocabulary } from '@/features/curriculum/vocabularyIndex';
import { useCurriculumStore } from '@/stores/curriculumStore';
import { useLanguageStore } from '@/stores/languageStore';
import { colors, spacing } from '@/theme';

/** Vocabulary from available lessons, virtualized. Search, saving and flashcards are Phase 4. */
export default function Library() {
  const { t } = useTranslation();
  const language = useLanguageStore((s) => s.language);
  const lessons = useCurriculumStore((s) => s.lessons);
  const vocab = useMemo(() => {
    const seen = new Map<string, ReturnType<typeof extractVocabulary>[number]>();
    for (const l of Object.values(lessons)) for (const v of extractVocabulary(l)) if (!seen.has(v.id)) seen.set(v.id, v);
    return [...seen.values()];
  }, [lessons]);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <EditorialHeader title={t('library.title')} subtitle={t('library.subtitle')} />
      <FlatList
        data={vocab}
        keyExtractor={(v) => v.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <AppText variant="small" tone="secondary" style={styles.count}>
            {t('library.count', { count: vocab.length })}
          </AppText>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.flex}>
              <GermanText variant="body">{item.article ? `${item.article} ${item.de}` : item.de}</GermanText>
              {item.plural ? (
                <GermanText variant="small" editorial={false} style={{ color: colors.textSecondary }}>
                  {item.plural}
                </GermanText>
              ) : null}
            </View>
            <View style={styles.meaning}>
              <AppText variant="small">{item.meaning[language]}</AppText>
              <AppText variant="caption" tone="secondary">
                {item.partOfSpeech === 'noun' ? t('library.noun') : t('library.phrase')}
              </AppText>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  count: { paddingBottom: spacing.sm },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    minHeight: 56,
    alignItems: 'center',
  },
  flex: { flex: 1 },
  meaning: { flex: 1, gap: 2 },
});
