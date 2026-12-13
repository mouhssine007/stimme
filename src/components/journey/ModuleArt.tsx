import Svg, { Image as Paint } from 'react-native-svg';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { Artwork } from './Artwork';
import { MODULE_ILLUSTRATIONS } from '@/assets/moduleIllustrations';

const regions: Record<string, string> = {
  landscape: '230 3 401 162', orientation: '520 430 285 172',
  vocabulary: '42 646 140 68', grammar: '42 735 140 66', pronunciation: '42 825 140 68',
  listening: '42 917 140 66', reading: '42 1008 140 67', speaking: '42 1098 140 70',
  writing: '42 1190 140 65', exercises: '42 1278 140 69', recall: '42 1372 140 65', mastery: '42 1462 140 70',
};

export function ModuleArt({ name, width = 68, height = 42 }: { name: string; width?: number; height?: number }) {
  const delivered = MODULE_ILLUSTRATIONS[name]?.source;
  if (delivered) return <Image source={delivered} style={{ width, height }} contentFit="contain" accessible={false} />;
  // Interim fallback until the MOD-01…10 files are delivered.
  const region = regions[name];
  return <View style={{ width, height, borderRadius: 12, overflow: 'hidden' }} pointerEvents="none">
    {region ? <Svg width="100%" height="100%" viewBox={region} preserveAspectRatio={name === 'landscape' ? 'none' : 'xMidYMid meet'}>
      <Paint href={require('../../../assets/illustrations/module-art.png')} width={841} height={1870} />
    </Svg> : <>
      <Artwork category={name} />
      {name.startsWith('https://') && <Image source={name} style={StyleSheet.absoluteFill} cachePolicy="memory-disk" contentFit="contain" />}
    </>}
  </View>;
}
