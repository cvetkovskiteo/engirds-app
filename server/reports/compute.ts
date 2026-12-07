/**
 * The market-test report: pure functions of stored evidence (no database, no clock).
 *
 * Evidence is paying buyers. Each order counts as one buyer; an order refunded in full
 * stops counting. Views are reach (they decide "Insufficient reach"). Likes and messages
 * are applause: shown, never used in the verdict.
 */

export type ReportPlacement = {
  id: string;
  channelKey: string;
  channelName: string;
  listed: boolean;
  listedAt: Date | null;
  costCents: number;
  costKnown: boolean;
};

export type ReportOrder = {
  placementId: string | null;
  quantity: number;
  amountCents: number;
  feeCents: number;
  refundedCents: number;
  soldAt: Date;
};

export type ReportStat = { placementId: string; views: number; likes: number; messages: number; at: Date };

export type ReportInput = {
  name: string;
  productName: string;
  priceCents: number;
  currency: string;
  rule: { minSales: number; minViews: number; days: number };
  startAt: Date;
  endAt: Date;
  closed: boolean;
  now: Date;
  placements: ReportPlacement[];
  orders: ReportOrder[];
  stats: ReportStat[];
};

export type VerdictKind = 'NO_SALES_YET' | 'ON_TRACK' | 'BEHIND' | 'TARGET_MET' | 'TARGET_MISSED' | 'INSUFFICIENT_REACH';

export type ChannelRow = {
  placementId: string | null;
  channelKey: string;
  channelName: string;
  listed: boolean;
  sales: number;
  items: number;
  grossCents: number;
  refundedCents: number;
  netCents: number;
  feeCents: number;
  /** Fees taken by the marketplace plus what the placement itself cost. Null when the cost is unknown. */
  costCents: number | null;
  costPerSaleCents: number | null;
  views: number;
  likes: number;
  messages: number;
  /** Sales per view, 0–1. Null without views. */
  conversion: number | null;
  /** Share of all sales, 0–1. */
  share: number;
};

export type Report = {
  day: number;
  daysLeft: number;
  ended: boolean;
  totals: Omit<ChannelRow, 'placementId' | 'channelKey' | 'channelName' | 'listed' | 'share'>;
  rows: ChannelRow[];
  best: ChannelRow | null;
  verdict: { kind: VerdictKind; label: string; detail: string };
  stars: number;
  cityLights: number;
  /** Cumulative paid sales per day since launch (index 0 = day 1), per channel and total. */
  daily: { labels: string[]; total: number[]; byChannel: Record<string, number[]> };
  summary: { headline: string; lines: string[]; pace: string; limitation: string; nextStep: string };
};

const DAY_MS = 24 * 60 * 60 * 1000;
const DIRECT_KEY = 'unattributed';

export function money(cents: number, currency: string): string {
  return new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** An order counts as a paying buyer while some of it is still paid. */
export function isPaid(o: Pick<ReportOrder, 'amountCents' | 'refundedCents'>): boolean {
  return o.amountCents - o.refundedCents > 0;
}

/** Day of the test, starting at 1 on launch day. */
export function dayOfTest(startAt: Date, now: Date): number {
  return Math.max(1, Math.floor((now.getTime() - startAt.getTime()) / DAY_MS) + 1);
}

/** The verdict. Only paying buyers and reach count; likes and messages never do. */
export function verdictFor(input: {
  sales: number;
  views: number;
  rule: { minSales: number; minViews: number; days: number };
  ended: boolean;
  elapsedDays: number;
}): { kind: VerdictKind; label: string; detail: string } {
  const { sales, views, rule, ended, elapsedDays } = input;
  const reachOk = views >= rule.minViews;
  const target = `${plural(rule.minSales, 'sale')}${rule.minViews ? ` after ${plural(rule.minViews, 'view')}` : ''} in ${plural(rule.days, 'day')}`;
  if (sales >= rule.minSales && reachOk) {
    return { kind: 'TARGET_MET', label: 'Target met', detail: `You reached your rule: ${target}.` };
  }
  if (ended) {
    if (!reachOk) {
      return {
        kind: 'INSUFFICIENT_REACH',
        label: 'Insufficient reach',
        detail: `Only ${plural(views, 'view')} of the ${rule.minViews} your rule needs, so this test can't say yes or no.`,
      };
    }
    return { kind: 'TARGET_MISSED', label: 'Target missed', detail: `${plural(sales, 'sale')} of the ${rule.minSales} your rule needs (${target}).` };
  }
  if (sales === 0) {
    return { kind: 'NO_SALES_YET', label: 'No sales yet', detail: `Your rule: ${target}.` };
  }
  // On track when sales keep pace with an even spread of the target over the test.
  const expected = (rule.minSales * Math.min(elapsedDays, rule.days)) / rule.days;
  if (sales >= expected) {
    return { kind: 'ON_TRACK', label: 'On track', detail: `${plural(sales, 'sale')} of ${rule.minSales} after ${plural(Math.ceil(elapsedDays), 'day')}.` };
  }
  return { kind: 'BEHIND', label: 'Behind', detail: `${plural(sales, 'sale')} of ${rule.minSales}; an even pace would be about ${Math.ceil(expected)} by now.` };
}

/** Evidence stars (evidence, not success). ★5 needs a repeated result in a follow-up test. */
export function starsFor(input: { anyListed: boolean; views: number; sales: number; minViews: number }): number {
  let stars = 0;
  if (input.anyListed) stars = 1;
  const half = input.minViews > 0 ? input.minViews / 2 : 1;
  if (input.views >= half) stars = Math.max(stars, 2);
  if (input.views >= Math.max(1, input.minViews)) stars = Math.max(stars, 3);
  if (input.sales >= 1) stars = 4;
  return stars;
}

export function cityLightsFor(sales: number, minSales: number): number {
  return Math.max(8, Math.min(100, Math.round((sales / Math.max(1, minSales)) * 100)));
}

function emptyRow(placementId: string | null, channelKey: string, channelName: string, listed: boolean): ChannelRow {
  return {
    placementId,
    channelKey,
    channelName,
    listed,
    sales: 0,
    items: 0,
    grossCents: 0,
    refundedCents: 0,
    netCents: 0,
    feeCents: 0,
    costCents: 0,
    costPerSaleCents: null,
    views: 0,
    likes: 0,
    messages: 0,
    conversion: null,
    share: 0,
  };
}

export function computeReport(input: ReportInput): Report {
  const { rule, currency } = input;
  const ended = input.closed || input.now >= input.endAt;
  const clock = ended ? new Date(Math.min(input.now.getTime(), input.endAt.getTime())) : input.now;
  const elapsedDays = Math.max(0, (clock.getTime() - input.startAt.getTime()) / DAY_MS);
  const day = Math.min(rule.days, dayOfTest(input.startAt, clock));
  const daysLeft = ended ? 0 : Math.max(0, Math.ceil((input.endAt.getTime() - input.now.getTime()) / DAY_MS));

  const rows = new Map<string, ChannelRow>();
  for (const p of input.placements) {
    const row = emptyRow(p.id, p.channelKey, p.channelName, p.listed);
    row.costCents = p.costKnown ? p.costCents : null;
    rows.set(p.id, row);
  }
  const direct = emptyRow(null, DIRECT_KEY, 'Direct or unknown', true);

  for (const o of input.orders) {
    const row = (o.placementId && rows.get(o.placementId)) || direct;
    row.grossCents += o.amountCents;
    row.refundedCents += o.refundedCents;
    row.netCents += o.amountCents - o.refundedCents;
    row.feeCents += o.feeCents;
    if (row.costCents !== null) row.costCents += o.feeCents;
    if (isPaid(o)) {
      row.sales += 1;
      row.items += o.quantity;
    }
  }
  for (const s of input.stats) {
    const row = rows.get(s.placementId);
    if (!row) continue;
    row.views += s.views;
    row.likes += s.likes;
    row.messages += s.messages;
  }

  const all = [...rows.values()];
  if (direct.grossCents > 0) all.push(direct);
  const totalSales = all.reduce((n, r) => n + r.sales, 0);
  for (const r of all) {
    r.conversion = r.views > 0 ? r.sales / r.views : null;
    r.costPerSaleCents = r.sales > 0 && r.costCents !== null ? Math.round(r.costCents / r.sales) : null;
    r.share = totalSales > 0 ? r.sales / totalSales : 0;
  }

  // Ranking: most sales first, then most money kept, then the cheaper channel.
  const ranked = [...all].sort(
    (a, b) =>
      b.sales - a.sales ||
      b.netCents - (b.costCents ?? 0) - (a.netCents - (a.costCents ?? 0)) ||
      Number(b.listed) - Number(a.listed) ||
      a.channelName.localeCompare(b.channelName),
  );
  const best = ranked[0] && ranked[0].sales > 0 ? ranked[0] : null;

  const sum = (f: (r: ChannelRow) => number) => all.reduce((n, r) => n + f(r), 0);
  const costUnknown = all.some((r) => r.costCents === null);
  const totals = {
    sales: totalSales,
    items: sum((r) => r.items),
    grossCents: sum((r) => r.grossCents),
    refundedCents: sum((r) => r.refundedCents),
    netCents: sum((r) => r.netCents),
    feeCents: sum((r) => r.feeCents),
    costCents: costUnknown ? null : sum((r) => r.costCents ?? 0),
    costPerSaleCents: null as number | null,
    views: sum((r) => r.views),
    likes: sum((r) => r.likes),
    messages: sum((r) => r.messages),
    conversion: null as number | null,
  };
  totals.costPerSaleCents = totals.sales > 0 && totals.costCents !== null ? Math.round(totals.costCents / totals.sales) : null;
  totals.conversion = totals.views > 0 ? totals.sales / totals.views : null;

  const verdict = verdictFor({ sales: totals.sales, views: totals.views, rule, ended, elapsedDays });
  const anyListed = input.placements.some((p) => p.listed);

  // Cumulative paid sales per day.
  const labels = Array.from({ length: day }, (_, i) => `Day ${i + 1}`);
  const byChannel: Record<string, number[]> = {};
  const total = new Array(day).fill(0);
  for (const r of ranked) byChannel[r.channelName] = new Array(day).fill(0);
  for (const o of input.orders) {
    if (!isPaid(o)) continue;
    const d = Math.min(day, dayOfTest(input.startAt, o.soldAt)) - 1;
    const name = (o.placementId && rows.get(o.placementId)?.channelName) || direct.channelName;
    for (let i = Math.max(0, d); i < day; i++) {
      total[i] += 1;
      if (byChannel[name]) byChannel[name][i] += 1;
    }
  }

  return {
    day,
    daysLeft,
    ended,
    totals,
    rows: ranked,
    best,
    verdict,
    stars: starsFor({ anyListed, views: totals.views, sales: totals.sales, minViews: rule.minViews }),
    cityLights: cityLightsFor(totals.sales, rule.minSales),
    daily: { labels, total, byChannel },
    summary: summarize({ input, ranked, best, totals, verdict, day, ended, currency }),
  };
}

function summarize(ctx: {
  input: ReportInput;
  ranked: ChannelRow[];
  best: ChannelRow | null;
  totals: Report['totals'];
  verdict: Report['verdict'];
  day: number;
  ended: boolean;
  currency: string;
}): Report['summary'] {
  const { input, ranked, best, totals, verdict, day, ended, currency } = ctx;
  const m = (c: number) => money(c, currency);
  const when = ended ? 'Final result' : `Day ${day}`;

  const headline =
    totals.sales === 0
      ? `${when}: no sales yet.`
      : `${when}: ${plural(totals.sales, 'sale')}${best ? `, most on ${best.channelName} (${best.sales})` : ''}.`;

  const lines: string[] = [];
  for (const r of ranked) {
    if (!r.listed && r.sales === 0) {
      lines.push(`${r.channelName}: not listed yet.`);
      continue;
    }
    const reach = r.views > 0 ? ` from ${plural(r.views, 'view')}` : '';
    if (r.sales === 0) {
      lines.push(`${r.channelName}: listed${reach}, no sales.`);
      continue;
    }
    const cost =
      r.costCents === null
        ? 'cost unknown'
        : r.costCents === 0
          ? 'no fees'
          : `${m(r.costCents)} in fees and costs, ${m(r.costPerSaleCents ?? 0)} per sale`;
    lines.push(`${r.channelName} brought ${plural(r.sales, 'sale')}${reach} (${m(r.netCents)} kept before costs, ${cost}).`);
  }

  const rule = input.rule;
  const pace = `Your rule: at least ${plural(rule.minSales, 'sale')}${rule.minViews ? ` after ${plural(rule.minViews, 'view')}` : ''} in ${plural(rule.days, 'day')}. ${verdict.label}: ${verdict.detail}`;

  // One limitation that matters for the decision.
  let limitation: string;
  const top = ranked.filter((r) => r.sales > 0);
  if (!ended && day <= 1) {
    limitation = 'One day is a small sample: marketplaces often show new listings more in the first days, so early numbers can fade or grow.';
  } else if (top.length >= 2 && top[0].sales === top[1].sales) {
    limitation = `${top[0].channelName} and ${top[1].channelName} are tied, so there is no clear winner yet.`;
  } else if (totals.views === 0) {
    limitation = 'No views are logged, so the report cannot tell a reach problem from an offer problem.';
  } else if (totals.sales > 0 && totals.sales < 5) {
    limitation = `${plural(totals.sales, 'sale')} is a small number; one more or less changes the ranking.`;
  } else {
    limitation = 'Views come from each marketplace and are copied in by you; marketplaces count them differently.';
  }

  // One specific next step.
  let nextStep: string;
  const unlisted = ranked.filter((r) => !r.listed && r.placementId);
  const seenNoSale = ranked.filter((r) => r.listed && r.sales === 0 && r.views >= 30).sort((a, b) => b.views - a.views)[0];
  if (unlisted.length) {
    nextStep = `List it on ${unlisted.map((r) => r.channelName).join(', ')} too, so every channel gets a fair chance.`;
  } else if (totals.views === 0 && totals.sales === 0) {
    nextStep = 'Copy the views from each marketplace into the test, so you can see whether people find the listing at all.';
  } else if (ended && verdict.kind === 'TARGET_MET' && best) {
    nextStep = `Run a follow-up on ${best.channelName} at a slightly higher price to see whether the result repeats.`;
  } else if (ended && verdict.kind === 'INSUFFICIENT_REACH') {
    nextStep = 'Run the same offer again with more reach: add a channel or relist with clearer photos, before judging the product.';
  } else if (ended && verdict.kind === 'TARGET_MISSED') {
    nextStep = best
      ? `Change one thing only, for example the price, and test again on ${best.channelName}, where it sold best.`
      : 'People saw it but nobody paid: change the price or the promise and test again.';
  } else if (seenNoSale) {
    nextStep = `${seenNoSale.channelName} had ${plural(seenNoSale.views, 'view')} and no sale: try a clearer first photo or a lower price there, and compare again tomorrow.`;
  } else if (best) {
    nextStep = `Keep going and watch whether ${best.channelName} stays on top. Don't change the price mid-test.`;
  } else {
    nextStep = 'Wait for more views before changing anything, then compare the channels again tomorrow.';
  }

  return { headline, lines, pace, limitation, nextStep };
}
