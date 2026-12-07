import { describe, expect, it } from 'vitest';
import { computeReport, dayOfTest, verdictFor, type ReportInput, type ReportOrder } from '@/server/reports/compute';

const start = new Date('2026-12-01T10:00:00Z');
const hours = (h: number) => new Date(start.getTime() + h * 3600_000);

function input(over: Partial<ReportInput> = {}): ReportInput {
  return {
    name: 'Planner test',
    productName: 'Finals planner',
    priceCents: 900,
    currency: 'EUR',
    rule: { minSales: 5, minViews: 100, days: 7 },
    startAt: start,
    endAt: hours(7 * 24),
    closed: false,
    now: hours(25),
    placements: [
      { id: 'vin', channelKey: 'vinted', channelName: 'Vinted', listed: true, listedAt: hours(1), costCents: 0, costKnown: true },
      { id: 'fbm', channelKey: 'facebook-marketplace', channelName: 'Facebook Marketplace', listed: true, listedAt: hours(1), costCents: 0, costKnown: true },
      { id: 'temu', channelKey: 'temu', channelName: 'Temu', listed: false, listedAt: null, costCents: 0, costKnown: true },
    ],
    orders: [],
    stats: [],
    ...over,
  };
}

const sale = (placementId: string | null, at = hours(5), extra: Partial<ReportOrder> = {}): ReportOrder => ({
  placementId,
  quantity: 1,
  amountCents: 900,
  feeCents: 0,
  refundedCents: 0,
  soldAt: at,
  ...extra,
});

describe('market test report', () => {
  it('names the channel that sold most after day 1', () => {
    const r = computeReport(
      input({
        orders: [sale('vin'), sale('vin', hours(8)), sale('fbm', hours(20))],
        stats: [
          { placementId: 'vin', views: 60, likes: 4, messages: 2, at: hours(24) },
          { placementId: 'fbm', views: 40, likes: 0, messages: 5, at: hours(24) },
        ],
      }),
    );
    expect(r.day).toBe(2);
    expect(r.best?.channelName).toBe('Vinted');
    expect(r.rows.map((x) => x.channelName)).toEqual(['Vinted', 'Facebook Marketplace', 'Temu']);
    expect(r.rows[0].share).toBeCloseTo(2 / 3);
    expect(r.summary.headline).toBe('Day 2: 3 sales, most on Vinted (2).');
    expect(r.summary.nextStep).toContain('List it on Temu');
    expect(r.stars).toBe(4);
  });

  it('reports conversion, cost per sale and gross sales (80 views, 6 buyers, €18 cost, €9 price)', () => {
    const orders = Array.from({ length: 6 }, (_, i) => sale('vin', hours(2 + i)));
    const r = computeReport(
      input({
        placements: [{ id: 'vin', channelKey: 'newsletter', channelName: 'Campus newsletter', listed: true, listedAt: hours(1), costCents: 1800, costKnown: true }],
        orders,
        stats: [{ placementId: 'vin', views: 80, likes: 0, messages: 0, at: hours(24) }],
      }),
    );
    expect(r.totals.conversion).toBeCloseTo(0.075);
    expect(r.totals.costPerSaleCents).toBe(300);
    expect(r.totals.grossCents).toBe(5400);
  });

  it('stops counting a buyer after a full refund and keeps the refund visible', () => {
    const r = computeReport(input({ orders: [sale('vin'), sale('vin', hours(6), { refundedCents: 900 })] }));
    expect(r.totals.sales).toBe(1);
    expect(r.totals.grossCents).toBe(1800);
    expect(r.totals.refundedCents).toBe(900);
    expect(r.totals.netCents).toBe(900);
  });

  it('counts marketplace fees in the cost per sale, and unknown cost as unavailable', () => {
    const r = computeReport(
      input({
        placements: [
          { id: 'vin', channelKey: 'ebay', channelName: 'eBay', listed: true, listedAt: hours(1), costCents: 0, costKnown: true },
          { id: 'fbm', channelKey: 'amazon', channelName: 'Amazon', listed: true, listedAt: hours(1), costCents: 0, costKnown: false },
        ],
        orders: [sale('vin', hours(3), { feeCents: 120 }), sale('vin', hours(4), { feeCents: 120 }), sale('fbm')],
      }),
    );
    const ebay = r.rows.find((x) => x.channelName === 'eBay')!;
    expect(ebay.costPerSaleCents).toBe(120);
    const amazon = r.rows.find((x) => x.channelName === 'Amazon')!;
    expect(amazon.costCents).toBeNull();
    expect(amazon.costPerSaleCents).toBeNull();
    expect(r.totals.costCents).toBeNull();
  });

  it('puts sales without a channel under "Direct or unknown"', () => {
    const r = computeReport(input({ orders: [sale(null)] }));
    expect(r.rows.find((x) => x.channelName === 'Direct or unknown')?.sales).toBe(1);
  });

  it('builds cumulative sales per day', () => {
    const r = computeReport(input({ now: hours(60), orders: [sale('vin', hours(2)), sale('fbm', hours(30)), sale('vin', hours(50))] }));
    expect(r.daily.labels).toEqual(['Day 1', 'Day 2', 'Day 3']);
    expect(r.daily.total).toEqual([1, 2, 3]);
    expect(r.daily.byChannel.Vinted).toEqual([1, 1, 2]);
  });

  it('never lets likes or messages change the verdict', () => {
    const base = input({ closed: true, orders: [sale('vin'), sale('vin')], stats: [{ placementId: 'vin', views: 100, likes: 0, messages: 0, at: hours(24) }] });
    const loud = input({ ...base, stats: [{ placementId: 'vin', views: 100, likes: 5000, messages: 900, at: hours(24) }] });
    expect(computeReport(base).verdict.kind).toBe('TARGET_MISSED');
    expect(computeReport(loud).verdict.kind).toBe('TARGET_MISSED');
  });
});

describe('verdict (5 sales after at least 100 views)', () => {
  const rule = { minSales: 5, minViews: 100, days: 7 };
  it('says "Insufficient reach" at 20 views and 0 sales', () => {
    expect(verdictFor({ sales: 0, views: 20, rule, ended: true, elapsedDays: 7 }).kind).toBe('INSUFFICIENT_REACH');
  });
  it('says "Target missed" at 100 views and 2 sales', () => {
    expect(verdictFor({ sales: 2, views: 100, rule, ended: true, elapsedDays: 7 }).kind).toBe('TARGET_MISSED');
  });
  it('says "Target met" at 100 views and 5 sales', () => {
    expect(verdictFor({ sales: 5, views: 100, rule, ended: true, elapsedDays: 7 }).kind).toBe('TARGET_MET');
  });
  it('gives pace feedback while the test runs', () => {
    expect(verdictFor({ sales: 0, views: 10, rule, ended: false, elapsedDays: 1 }).kind).toBe('NO_SALES_YET');
    expect(verdictFor({ sales: 1, views: 10, rule, ended: false, elapsedDays: 1 }).kind).toBe('ON_TRACK');
    expect(verdictFor({ sales: 1, views: 10, rule, ended: false, elapsedDays: 5 }).kind).toBe('BEHIND');
  });
  it('counts test days from launch', () => {
    expect(dayOfTest(start, hours(1))).toBe(1);
    expect(dayOfTest(start, hours(24))).toBe(2);
  });
});
