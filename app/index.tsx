import { Redirect } from 'expo-router';
import { usePreferencesStore } from '@/stores/preferencesStore';

/** Entry: the native splash covers startup; then onboarding (first run) or Home. */
export default function Entry() {
  const done = usePreferencesStore((s) => s.prefs.onboardingCompleted);
  return <Redirect href={done ? '/(tabs)/home' : '/(onboarding)/willkommen'} />;
}
