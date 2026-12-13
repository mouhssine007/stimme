import { Cover } from '@/features/onboarding/Cover';
import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { usePreferencesStore } from '@/stores/preferencesStore';

/** Entry: the native splash covers startup; then onboarding (first run) or Home. */
export default function Entry() {
  const done = usePreferencesStore((s) => s.prefs.onboardingCompleted);
  const [opened, setOpened] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (done || opened) return;
    const timer = setTimeout(() => setOpened(true), loaded ? 2400 : 8000);
    return () => clearTimeout(timer);
  }, [done, loaded, opened]);
  if (!done && !opened) return <Cover onLoad={() => setLoaded(true)} onOpen={() => setOpened(true)} />;
  return <Redirect href={done ? '/(tabs)/home' : '/(onboarding)/willkommen'} />;
}
