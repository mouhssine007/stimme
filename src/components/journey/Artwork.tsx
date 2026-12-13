import Svg, { Image as Art } from 'react-native-svg';
import type { Lesson } from '@/schemas/lesson';

// Art-only windows. Both source sheets have a native size of 841 × 1870.
const course = require('../../../assets/illustrations/course-art.png');
const weekly = require('../../../assets/illustrations/week-art.png');
const cards = [
  '126 278 150 116', '126 421 156 111', '125 562 156 110', '125 698 156 107',
  '125 831 156 111', '125 970 156 102', '125 1101 156 110', '125 1229 156 107',
  '125 1357 163 102', '126 1485 155 106',
];
const scenes = {
  castle: '490 52 348 212', forest: '0 1751 841 118', milestone: '48 1643 120 89',
  river: '515 1631 299 106',
};
const topics: Record<string, number> = {
  greetings: 1, family: 2, people: 2, calendar: 3, clock: 3, food: 4, drinks: 4, restaurant: 4,
  home: 5, furniture: 5, transport: 6, directions: 6, work: 7, hobbies: 7, health: 8,
  shopping: 9, travel: 9, certificate: 10,
};

export function Artwork({ week = 1, scene, lesson, category, exam }: {
  week?: number; category?: string; scene?: keyof typeof scenes; lesson?: Lesson; exam?: boolean;
}) {
  const topic = lesson?.category?.trim().toLowerCase() ?? category;
  const books = topic && ['revision', 'grammar', 'classroom', 'languages', 'alphabet', 'reading', 'writing', 'numbers'].includes(topic);
  const scenic = topic === 'countries' || topic === 'weather' ? '155 853 143 115' :
    topic === 'directions' ? '155 1002 143 115' : undefined;
  const index = (topic && topics[topic]) || week;
  const region = scene ? scenes[scene] : exam ? '162 1456 135 107' : scenic ? scenic : books ? '155 1295 143 116' : cards[index - 1] ?? cards[0]!;
  return (
    <Svg width="100%" height="100%" viewBox={region} preserveAspectRatio="none" pointerEvents="none">
      <Art href={exam || books || scenic ? weekly : course} width={841} height={1870} />
    </Svg>
  );
}
