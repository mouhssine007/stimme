/**
 * Geometry for one week segment of the Heidelberg map (1080×1620 art, 2:3).
 * The dotted path and checkpoints are drawn in code so they line up on every
 * screen size and in both interface directions. Coordinates are absolute
 * `left`/`top` dp: the map is a picture and is never mirrored in RTL.
 */
export type Point = { x: number; y: number };

export const SEGMENT_ASPECT = 1620 / 1080;

export type SegmentLayout = {
  /** 1: the path swings right first; -1: left first. Alternates per week. */
  side: 1 | -1;
  badge: Point;
  nodes: Point[];
  path: string;
};

export function segmentLayout(width: number, height: number, week: number): SegmentLayout {
  const side: 1 | -1 = week % 2 === 1 ? 1 : -1;
  const cx = width / 2;
  const badge = { x: cx - side * 0.2 * width, y: 0.11 * height };
  // Seven checkpoints along one full S-curve: out, back through the centre, and out the other way.
  const nodes = Array.from({ length: 7 }, (_, i) => ({
    x: cx + side * 0.26 * width * Math.sin((Math.PI / 4) * (i + 1)),
    y: height * (0.27 + i * 0.105),
  }));
  // Start and end on the centre line so consecutive segments join.
  const path = smoothPath([{ x: cx, y: 0 }, badge, ...nodes, { x: cx, y: height }]);
  return { side, badge, nodes, path };
}

/** Catmull-Rom spline through the points, as cubic Bézier SVG path data. */
export function smoothPath(points: Point[]): string {
  if (points.length === 0) return '';
  const f = (n: number) => n.toFixed(1);
  let d = `M${f(points[0]!.x)},${f(points[0]!.y)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${f(c1.x)},${f(c1.y)} ${f(c2.x)},${f(c2.y)} ${f(p2.x)},${f(p2.y)}`;
  }
  return d;
}
