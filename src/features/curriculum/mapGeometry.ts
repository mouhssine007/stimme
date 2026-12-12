/**
 * Fixed layout of one week section on the Learn journey (dp). Fixed heights
 * let the list jump straight to the current day without measuring.
 */
export const WEEK_PAD_TOP = 20;
export const WEEK_CARD_HEIGHT = 104;
export const WEEK_CARD_GAP = 14;
export const DAY_ROW_HEIGHT = 62;
export const WEEK_PAD_BOTTOM = 14;
export const WEEK_SECTION_HEIGHT = WEEK_PAD_TOP + WEEK_CARD_HEIGHT + WEEK_CARD_GAP + 7 * DAY_ROW_HEIGHT + WEEK_PAD_BOTTOM;

/** Checkpoint column: distance of the node's start edge from the screen's start edge. */
export const NODE_START = 28;
/** Gentle sway of the path, per day of the week (dp toward the end side). */
export const NODE_SWAY = [6, 16, 22, 16, 6, 0, 6] as const;

/** Offset of day `i` (0–6) row top inside its week section. */
export const dayRowTop = (i: number) => WEEK_PAD_TOP + WEEK_CARD_HEIGHT + WEEK_CARD_GAP + i * DAY_ROW_HEIGHT;

export type Point = { x: number; y: number };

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
