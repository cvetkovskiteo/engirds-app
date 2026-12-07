import type { Report } from '@/server/reports/compute';

export type ProductScoreInput = {
  report: Report;
  minSales: number;
  minViews: number;
  placementCount: number;
  listedCount: number;
  priceCents: number;
  currency: string;
};

export type ProductScore = {
  score: number;
  label: string;
  factors: { label: string; points: number; outOf: number; detail: string }[];
  strategyNotes: { lens: string; note: string }[];
  confidence: string;
};

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/** A transparent, local score from the locked goal and recorded market evidence. */
export function scoreProduct(input: ProductScoreInput): ProductScore {
  const { report, minSales, minViews, placementCount, listedCount, priceCents, currency } = input;
  const demand = clamp(report.totals.sales / Math.max(1, minSales), 0, 1);
  const targetConversion = minViews > 0 ? minSales / minViews : 0.05;
  const actualConversion = report.totals.views > 0 ? report.totals.sales / report.totals.views : 0;
  const conversion = clamp(actualConversion / Math.max(0.01, targetConversion), 0, 1);
  const reachTarget = minViews > 0 ? minViews : 100;
  const reach = clamp(report.totals.views / reachTarget, 0, 1);
  const execution = placementCount > 0 ? clamp(listedCount / placementCount, 0, 1) : 0;
  const factors = [
    {
      label: 'Paying demand',
      points: Math.round(demand * 45),
      outOf: 45,
      detail: `${report.totals.sales} of ${minSales} sales in your locked goal.`,
    },
    {
      label: 'Buyer response',
      points: Math.round(conversion * 25),
      outOf: 25,
      detail: report.totals.views
        ? `${(actualConversion * 100).toFixed(1)}% of views became sales.`
        : 'No views recorded yet, so buyer response cannot be estimated.',
    },
    {
      label: 'Enough people saw it',
      points: Math.round(reach * 20),
      outOf: 20,
      detail: minViews > 0
        ? `${report.totals.views} of ${reachTarget} views in your goal.`
        : `${report.totals.views} views recorded; 100 is a reference because no view goal was set.`,
    },
    {
      label: 'Test completed',
      points: Math.round(execution * 10),
      outOf: 10,
      detail: `${listedCount} of ${placementCount} selected listings marked as posted.`,
    },
  ];
  const score = factors.reduce((sum, factor) => sum + factor.points, 0);
  const label = score >= 80 ? 'Strong signal' : score >= 60 ? 'Promising signal' : score >= 40 ? 'Mixed signal' : 'Weak signal';
  const money = new Intl.NumberFormat('en-IE', { style: 'currency', currency, maximumFractionDigits: 2 }).format(priceCents / 100);

  const strategyNotes = [
    {
      lens: 'Five Forces · buyer power',
      note:
        report.totals.sales > 0
          ? `${report.totals.sales} ${report.totals.sales === 1 ? 'buyer paid' : 'buyers paid'} ${money}. That is evidence people accept this offer at this price; it does not compare competitor prices or alternatives.`
          : report.totals.views >= reachTarget
            ? `No one paid ${money} after ${report.totals.views} views. Revisit the value or price before investing more; this test did not compare alternatives directly.`
            : `There are not enough views to judge whether buyers accept ${money}. Get more reach before changing the offer.` ,
    },
    {
      lens: 'Emergent strategy · follow the signal',
      note: report.best
        ? `${report.best.channelName} produced the most sales (${report.best.sales}). Prioritize it in the next test and compare one change at a time.`
        : 'No channel has produced a sale yet. Once buyers respond, use the strongest channel as the next experiment’s starting point.',
    },
    {
      lens: 'Adopter groups · who buys first',
      note: 'This test records channel and payment, not buyer profiles. It cannot identify an adopter group yet; note who buys and what prompted them in the next test.',
    },
  ];

  const confidence = report.totals.views < reachTarget
    ? minViews > 0
      ? `Early read: ${report.totals.views} of ${reachTarget} views. The score is provisional until the test reaches its view target.`
      : `Early read: ${report.totals.views} views so far. The score is provisional; 100 views is a reference because no view goal was set.`
    : report.ended
      ? 'Final read: the test ended and reached its view target. The score reflects only the evidence recorded here.'
      : 'Live read: the test is still running. The score will change as you record more views and sales.';

  return { score, label, factors, strategyNotes, confidence };
}
