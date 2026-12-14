import { env } from '@/config/env';
import Svg, { Defs, LinearGradient, Rect, Stop, Image as Paint } from 'react-native-svg';
import { Image } from 'expo-image';
import { View } from 'react-native';
import { Artwork } from './Artwork';
import { MODULE_ILLUSTRATIONS } from '@/assets/moduleIllustrations';

const regions: Record<string, string> = {
  landscape: '230 3 401 162', orientation: '520 430 285 172',
  vocabulary: '49 650 124 60', grammar: '49 739 124 58', pronunciation: '49 829 124 60',
  listening: '49 921 124 58', reading: '49 1012 124 59', speaking: '49 1102 124 62',
  writing: '49 1194 124 57', exercises: '49 1282 124 61', recall: '49 1376 124 57', mastery: '49 1466 124 62',
};

export function ModuleArt({ name, width = 68, height = 42 }: { name: string; width?: number; height?: number }) {
  const imagePath = /^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.(?:webp|png|jpe?g)$/i.test(name);
  const remote = name.startsWith('https://') ? name : imagePath && env.contentBaseUrl
    ? env.contentBaseUrl.replace(/\/+$/, '') + '/' + name : undefined;
  if (remote) return <Image source={remote} style={{ width, maxWidth:'100%', height, alignSelf:'center', borderRadius:14 }}
    cachePolicy="memory-disk" contentFit="contain" accessible={false} />;
  const delivered = MODULE_ILLUSTRATIONS[name]?.source;
  if (delivered) return <Image source={delivered} style={{ width, height }} contentFit="contain" accessible={false} />;
  // Interim fallback until the MOD-01…10 files are delivered.
  const region = regions[name];
  return <View style={{ width, height, maxWidth: '100%', alignSelf: 'center', borderRadius: name === 'landscape' ? 0 : height / 2, overflow: 'hidden' }} pointerEvents="none">
    {region ? <Svg width="100%" height="100%" viewBox={region} preserveAspectRatio={name === 'landscape' ? 'none' : 'xMidYMid meet'}>
      <Paint href={require('../../../assets/illustrations/module-art.png')} width={841} height={1870} />
      {name === 'landscape' && <>
        <Defs><LinearGradient id="wash" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0" stopColor="#FFF5DF" stopOpacity={0} />
          <Stop offset="1" stopColor="#FFF5DF" />
        </LinearGradient></Defs>
        <Rect x={230} y={112} width={401} height={54} fill="url(#wash)" />
      </>}
    </Svg> : <>
      <Artwork category={name} />
    </>}
  </View>;
}
