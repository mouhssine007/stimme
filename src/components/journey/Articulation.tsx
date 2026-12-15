import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient, Path, Stop } from 'react-native-svg';
import type { LabCard } from '@/features/curriculum/soundLab';
import { C } from './ModuleKit';

export function Articulation({ shape, label }: { shape: NonNullable<LabCard['shape']>; label: string }) {
  const { opening:h, width:w, tongueY:y, rounded } = shape;
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const [pulse] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduced || !focused) return;
    const loop = Animated.loop(Animated.sequence([0.55,1].map(toValue =>
      Animated.timing(pulse,{toValue,duration:850,useNativeDriver:true}))));
    loop.start();
    return () => { loop.stop(); pulse.setValue(1); };
  },[pulse,reduced,focused]);
  const outer = w + (rounded ? 21 : 14);
  return <View accessible accessibilityLabel={label} style={{aspectRatio:360/166, width:'100%', borderRadius:18,overflow:'hidden', backgroundColor:C.paperDeep}}>
    <Svg width="100%" height="100%" viewBox="0 0 360 166">
      <Defs>
        <LinearGradient id="skin" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FBE7CE"/><Stop offset="1" stopColor="#E6BA93"/>
        </LinearGradient>
      </Defs>
      <Path d="M176 19V147" stroke={C.line}/>
      <Path d={`M${86-outer} 85 Q60 ${32-h} 86 ${53-h} Q112 ${32-h} ${86+outer} 85 Q86 ${166+h} ${86-outer} 85Z`}
        fill="#CF7766" stroke={C.wine} strokeWidth={1.5}/>
      <Ellipse cx={86} cy={85} rx={w} ry={h} fill="#562F2C"/>
      <Path d={`M${86-w*.68} ${85-h*.68} Q86 ${85-h*1.26} ${86+w*.68} ${85-h*.68} Q86 ${85-h*.15} ${86-w*.68} ${85-h*.68}`} fill={C.paper}/>
      <Path d="M260 -3 Q252 18 224 38 Q195 55 222 58 L229 59 Q231 66 221 72 L218 80 L221 92 Q231 99 225 110 Q222 133 252 132 Q279 132 284 168 H360 V-3" fill="url(#skin)" stroke="#AD744C" strokeWidth={1.7}/>
      <Path d="M223 84 L236 66 Q256 39 301 48 Q338 51 331 99 L328 168 H304 Q306 124 269 114 L238 104 Z" fill="#60352F"/>
      <Path d={`M238 102 C250 103 248 ${y} 274 ${y} Q321 ${y} 313 131 L311 168 H297 Q303 129 272 120 Q247 117 238 102Z`}
        fill="#CD6558" stroke="#FFE8CA" strokeWidth={2}/>
      <Path d="M232 67 L245 59 L242 73 L233 75Z M232 94 L243 96 L247 106 L235 104Z" fill={C.paper}/>
      <Path d="M232 67 Q209 67 215 79 L234 79Z M234 92 L214 92 Q212 105 234 104Z" fill="#CA7160"/>
      <Path d={`M288 ${y+27} L267 ${y+10} m1 10 l-1 -10 10 -1`} stroke="#FFF5DA" strokeWidth={3} fill="none" strokeLinecap="round"/>
    </Svg>
    <Animated.View style={{position:'absolute',width:'100%',height:'100%',opacity:pulse}}>
      <Svg width="100%" height="100%" viewBox="0 0 360 166">
        <Path d={rounded ? 'M15 85H58 M49 77L58 85L49 93 M157 85H114 M123 77L114 85L123 93' :
          'M48 85H124 M57 77L48 85L57 93 M115 77L124 85L115 93'} stroke="white" strokeWidth={4} strokeLinecap="round" fill="none"/>
      </Svg>
    </Animated.View>
    <Animated.View style={{position:'absolute',width:'100%',height:'100%',
      transform:[{translateX:pulse.interpolate({inputRange:[0.55,1],outputRange:[2,-2]})}]}}>
      <Svg width="100%" height="100%" viewBox="0 0 360 166">
        <Path d="M322 134 Q339 43 273 58 Q254 60 247 79 Q243 85 232 85 H190 M199 78L190 85L199 92" fill="none" stroke="#78DBC3" strokeWidth={3.4} strokeLinecap="round"/>
        <Path d="M210 85 H190 M199 78L190 85L199 92" fill="none" stroke={C.green} strokeWidth={3.4} strokeLinecap="round"/>
      </Svg>
    </Animated.View>
  </View>;
}
