import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors, spacing } from '@/theme';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  contentStyle?: ViewStyle;
  /** Rendered above the scroll area, e.g. an EditorialHeader. */
  header?: ReactNode;
};

/** Parchment page with safe areas and the standard horizontal rhythm. */
export function PremiumScreen({ children, scroll = true, edges = ['top', 'left', 'right'], contentStyle, header }: Props) {
  return (
    <SafeAreaView style={styles.root} edges={edges}>
      <Image source={require('../../../assets/backgrounds/bg-parchment.webp')} style={StyleSheet.absoluteFill} accessible={false} />
      {header}
      {scroll ? (
        <ScrollView contentContainerStyle={[styles.content, contentStyle]} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
});
