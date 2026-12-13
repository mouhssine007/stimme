import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { I18nextProvider } from 'react-i18next';
import { View } from 'react-native';
import { ModuleBody } from '@/components/journey/ModuleBody';
import { ModuleFrame } from '@/components/journey/ModuleFrame';
import { moduleTypes } from '@/schemas/learning';
import { useLanguageStore } from '@/stores/languageStore';
import { useCurriculumStore } from '@/stores/curriculumStore';
import i18n from '@/localization/i18n';

export default function Preview() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lang = id?.startsWith('ar') ? 'ar' : 'en';
  const section = moduleTypes.find(m => m === id?.slice(2));
  const lesson = useCurriculumStore(s => s.lessons['a1-day-001']);
  const instance = useMemo(() => i18n.cloneInstance({ lng: lang }), [lang]);
  useEffect(() => {
    if (!__DEV__) return;
    const store = useLanguageStore.getState();
    const previous = store.language;
    store.hydrate(lang);
    return () => store.hydrate(previous);
  }, [lang]);
  if (!__DEV__ || !lesson || !section) return <Redirect href="/(tabs)/learn" />;
  return <I18nextProvider i18n={instance}>
    <View style={{ flex: 1, direction: lang === 'ar' ? 'rtl' : 'ltr' }} key={id}>
      <ModuleFrame language={lang} section={section} back={instance.t('learn.week', { week: 1 })} onBack={() => router.back()}>
        <ModuleBody language={lang} lesson={lesson} section={section} />
      </ModuleFrame>
    </View>
  </I18nextProvider>;
}
