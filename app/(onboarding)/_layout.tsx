import { Stack } from 'expo-router';
import { colors } from '@/theme';

/** Exactly three onboarding screens (spec §13). No ads, no registration. */
export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="willkommen" />
      <Stack.Screen name="journey" />
      <Stack.Screen name="goal" />
    </Stack>
  );
}
