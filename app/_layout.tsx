import 'react-native-url-polyfill/auto';
import { VoiceManager } from '@/features/fritz/VoiceManager';
import { useLayoutEffect } from 'react';

import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { I18nextProvider } from 'react-i18next';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppGate } from '@/components/navigation/AppGate';
import { DATABASE_NAME, migrateDatabase } from '@/database/db';
import { applyLayoutDirection, readPersistedLanguage } from '@/localization/direction';
import { initI18n } from '@/localization/i18n';
import { useLanguageStore } from '@/stores/languageStore';
import { appFonts, colors } from '@/theme';

// Resolve language and direction synchronously, before the first render.
const initialLanguage = readPersistedLanguage();
applyLayoutDirection(initialLanguage);
const i18n = initI18n(initialLanguage);
useLanguageStore.getState().hydrate(initialLanguage);

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useLayoutEffect(() => VoiceManager.attach(), []);
  const [fontsLoaded, fontError] = useFonts(appFonts);
  // Fall back to system fonts rather than block startup.
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <I18nextProvider i18n={i18n}>
          <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDatabase} useSuspense={false}>
            <AppGate>
              <StatusBar style="dark" />
              <Stack screenListeners={{ transitionStart: ({data}) => { if (data.closing) VoiceManager.stop(); }, blur: () => VoiceManager.stop() }} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
                <Stack.Screen name="index" />
                <Stack.Screen name="(onboarding)" />
                <Stack.Screen name="(tabs)" />
              </Stack>
            </AppGate>
          </SQLiteProvider>
        </I18nextProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
