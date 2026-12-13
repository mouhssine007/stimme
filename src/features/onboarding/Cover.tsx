import { Image } from 'expo-image';
import { Pressable } from 'react-native';

export function Cover({ onOpen, onLoad }: { onOpen: () => void; onLoad: () => void }) {
  return (
    <Pressable style={{ flex: 1, backgroundColor: '#FFF1D9' }} accessibilityRole="button"
      accessibilityLabel="STIMME · Learn & Speak German" onPress={onOpen}>
      <Image onLoad={onLoad} style={{ flex: 1 }} source={require('../../../assets/branding/cover.png')} contentFit="contain" />
    </Pressable>
  );
}
