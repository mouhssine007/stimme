import Svg, { Image as Art } from 'react-native-svg';

// Artwork-only windows in the supplied 1536 x 1024 sheets.
// Keep text and controls outside these windows so they remain native and localized.
const atlas = require('../../../assets/illustrations/atlas.png');
const welcome = require('../../../assets/illustrations/welcome.png');
const practice = require('../../../assets/illustrations/practice.png');
const regions = {
  welcome: [welcome, 399, 115, 354, 445],
  journey: [welcome, 783, 59, 356, 471],
  bridge: [welcome, 782, 140, 356, 280],
  hills: [atlas, 1221, 291, 295, 118],
  meeting: [practice, 800, 353, 106, 83],
  market: [practice, 800, 484, 106, 80],
  cafe: [practice, 801, 729, 105, 78],
} as const;

export function Watercolor({ scene }: { scene: keyof typeof regions }) {
  const [source, x, y, w, h] = regions[scene];
  return (
    <Svg width="100%" height="100%" viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="xMidYMid slice" pointerEvents="none">
      <Art href={source} width={1536} height={1024} />
    </Svg>
  );
}
