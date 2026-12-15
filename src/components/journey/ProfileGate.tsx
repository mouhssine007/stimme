import Svg, { Path, Rect, Circle, G } from 'react-native-svg';

export function ProfileGate({ size }: { size: number }) {
  return <Svg width={size} height={size} viewBox="0 0 120 120" accessible={false}>
    <Circle cx="60" cy="60" r="58" fill="#FFEDBD" stroke="#C69C4C" strokeWidth="3"/>
    <Circle cx="60" cy="60" r="53" fill="#143D30" stroke="#795A28"/>
    <Circle cx="60" cy="60" r="47" fill="#FFEFCA" stroke="#CAA050" strokeWidth="2"/>
    <G fill="#133E30">
      <Path d="M23 47H97L92 51H28ZM29 52H91V58H29ZM26 59H94V62H26ZM29 44H91V46H29ZM40 40H80V44H40Z"/>
      <Path d="M59 39V27H61V39M60 29L50 23L52 29L58 32H62L68 29L70 23Z"/>
      {[43,50,70,77].map(x=><Path key={x} d={'M'+x+' 40v-6l-2-3 2-3 3 3 1 9Z'}/>)}
      {[30,41,52,64,75,86].map(x=><G key={x}>
        <Rect x={x} y={62} width={4} height={19}/>
        <Rect x={x-1} y={80} width={6} height={3}/>
        <Rect x={x-1} y={62} width={6} height={2}/>
      </G>)}
      <Path d="M26 84H94L97 87H23Z"/>
    </G>
    {['#22211E','#AC3021','#D29626'].map((color,i)=><Rect key={color} x={36+16*i} y={91} width={16} height={4} fill={color}/>)}
  </Svg>;
}
