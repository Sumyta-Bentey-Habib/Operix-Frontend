import type { PieSliceData, ComputedPieSlice } from "./KpiGrid.types";

export const calculatePieTotal = (items: readonly PieSliceData[]): number => {
  return items.reduce((sum, item) => sum + item.count, 0);
};

/**
 * Whole-percentage shares that add up to exactly 100% (UI-D05-B).
 *
 * The previous code applied `Math.round` to each share independently, so a
 * complete distribution could print 101% (or 99%). The categories are a
 * partition - every task holds exactly one status - so their shares must sum to
 * 100.
 *
 * Largest-remainder method, in integer arithmetic:
 *
 * 1. floor every exact share;
 * 2. distribute the leftover points, one each, to the largest remainders;
 * 3. break ties by the item's position, so the result is deterministic.
 *
 * The denominator is the sum of the rendered counts, which is the same number the
 * panel prints and the same one the ring is drawn from - never the sample size of
 * some other query. A zero total yields nine zeroes instead of `NaN`.
 */
export const computeSharePercentages = (items: readonly PieSliceData[]): number[] => {
  const counts = items.map((item) =>
    Number.isFinite(item.count) && item.count > 0 ? Math.round(item.count) : 0,
  );
  const total = counts.reduce((sum, count) => sum + count, 0);

  if (total <= 0) return items.map(() => 0);

  // Integer scaling keeps the comparison exact: no float rounding can make two
  // equal remainders briefly differ.
  const scaled = counts.map((count) => count * 100);
  const base = scaled.map((value) => Math.floor(value / total));
  const remainders = scaled.map((value, index) => value - base[index] * total);

  let leftover = 100 - base.reduce((sum, value) => sum + value, 0);

  const order = items
    .map((_, index) => index)
    .filter((index) => counts[index] > 0 && remainders[index] > 0)
    .sort((a, b) => remainders[b] - remainders[a] || a - b);

  for (let i = 0; i < order.length && leftover > 0; i += 1) {
    base[order[i]] += 1;
    leftover -= 1;
  }

  return base;
};

export function computePieSlices(
  items: PieSliceData[],
  total: number,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
): ComputedPieSlice[] {
  if (total === 0) return [];
  const activeItems = items.filter((item) => item.count > 0);
  let currentAngle = -Math.PI / 2;

  /*
   * The share labels come from the partition-wide allocation, so the legend and
   * the ring never disagree. Geometry below still uses `count / total`: the
   * correction is to the printed integer, not to the drawn proportion.
   */
  const percentages = computeSharePercentages(items);
  const percentageByKey = new Map(items.map((item, index) => [item.key, percentages[index] ?? 0]));

  return activeItems.map((item) => {
    const sliceAngle = (item.count / total) * 2 * Math.PI;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sliceAngle;
    currentAngle = endAngle;

    const isSingleSlice = total === item.count;

    if (isSingleSlice) {
      return {
        ...item,
        pathD: `M ${cx} ${cy - outerR} A ${outerR} ${outerR} 0 1 1 ${cx - 0.001} ${cy - outerR} L ${cx - 0.001} ${cy - innerR} A ${innerR} ${innerR} 0 1 0 ${cx} ${cy - innerR} Z`,
        percentage: percentageByKey.get(item.key) ?? 100,
      };
    }

    const x1 = cx + outerR * Math.cos(startAngle);
    const y1 = cy + outerR * Math.sin(startAngle);
    const x2 = cx + outerR * Math.cos(endAngle);
    const y2 = cy + outerR * Math.sin(endAngle);

    const ix1 = cx + innerR * Math.cos(endAngle);
    const iy1 = cy + innerR * Math.sin(endAngle);
    const ix2 = cx + innerR * Math.cos(startAngle);
    const iy2 = cy + innerR * Math.sin(startAngle);

    const largeArc = sliceAngle > Math.PI ? 1 : 0;

    const pathD = `M ${x1} ${y1} A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${innerR} ${innerR} 0 ${largeArc} 0 ${ix2} ${iy2} Z`;
    const percentage = percentageByKey.get(item.key) ?? 0;

    return { ...item, pathD, percentage };
  });
}
