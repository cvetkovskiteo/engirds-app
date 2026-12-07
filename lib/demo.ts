/**
 * Demo numbers shown in Demo mode (the Demo/Live pill). One believable student experiment:
 * StudyStack, a €9 exam-prep template pack, tested across four channels.
 * Part 2 replaces these with real data; Live mode shows empty states until then.
 */
import type { MiniMapData } from '@/lib/events';

export const demoOffer = { name: 'StudyStack', price: 9, currency: 'EUR', slug: 'studystack' };

export const demoRule = { minBuyers: 12, maxCostPerBuyer: 5, days: 14 };

export type DemoPlacement = {
  id: string;
  channel: string;
  visitors: number;
  buyers: number;
  fee: number;
  status: 'PUBLISHED' | 'SCHEDULED' | 'PENDING';
};

export const demoPlacements: DemoPlacement[] = [
  { id: 'newsletter', channel: 'Campus newsletter', visitors: 80, buyers: 6, fee: 18, status: 'PUBLISHED' },
  { id: 'deals', channel: 'Student deals page', visitors: 120, buyers: 2, fee: 20, status: 'PUBLISHED' },
  { id: 'telegram', channel: 'Telegram study group', visitors: 45, buyers: 1, fee: 0, status: 'PUBLISHED' },
  { id: 'direct', channel: 'Direct link', visitors: 30, buyers: 1, fee: 0, status: 'PUBLISHED' },
];

export const demoExperiment = {
  name: 'Experiment A: StudyStack at €9',
  day: 6,
  visitors: demoPlacements.reduce((n, p) => n + p.visitors, 0),
  buyers: demoPlacements.reduce((n, p) => n + p.buyers, 0),
  spend: demoPlacements.reduce((n, p) => n + p.fee, 0),
  stars: 3,
};

/** City lights for a test: min(100, buyers / minBuyers × 100), never below 8. */
export function cityLightsFor(buyers: number, minBuyers: number): number {
  if (minBuyers <= 0) return 8;
  return Math.max(8, Math.min(100, Math.round((buyers / minBuyers) * 100)));
}

export const demoMiniMap: MiniMapData = {
  offer: { label: demoOffer.name },
  placements: demoPlacements.map((p) => ({ id: p.id, label: p.channel, visitors: p.visitors, buyers: p.buyers, status: p.status })),
};

export const emptyMiniMap: MiniMapData = { offer: { label: 'No offer yet' }, placements: [] };

/** Buyers so far, day by day (cumulative), for Experiment A and the €12 comparison. */
export const demoDays = ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6'];
export const demoBuyersA = [1, 1, 3, 5, 7, 10];
export const demoBuyersB = [0, 1, 1, 2, 3, 4];

export const demoFunnel = [
  { id: 'visit', label: 'Visited the offer page', value: 275 },
  { id: 'checkout', label: 'Opened checkout', value: 41 },
  { id: 'paid', label: 'Paid', value: 10 },
];

export const demoChannels = [
  { id: 'newsletter', name: 'Campus newsletter', kind: 'Newsletter', audience: 4200, fee: 18, publishing: 'Partner publishes' },
  { id: 'deals', name: 'Student deals page', kind: 'Deals page', audience: 9000, fee: 20, publishing: 'Partner publishes' },
  { id: 'telegram', name: 'Telegram study group', kind: 'Group chat', audience: 600, fee: 0, publishing: 'You post it' },
  { id: 'direct', name: 'Direct link', kind: 'Your own link', audience: 0, fee: 0, publishing: 'You share it' },
];

export const demoOffers = [
  { id: 'studystack', name: 'StudyStack', price: 9, status: 'LIVE', note: 'In Experiment A', slug: 'studystack' },
  { id: 'studystack-plus', name: 'StudyStack Plus', price: 12, status: 'DRAFT', note: 'Planned for Experiment B', slug: null },
];

export const demoRequests = [
  { id: 'r1', founder: 'Mila Novak', offer: 'StudyStack', date: 'Mon 14 Dec, 09:00', fee: 18 },
  { id: 'r2', founder: 'Alex Weber', offer: 'Flatmate Finder', date: 'Wed 16 Dec, 12:00', fee: 18 },
];

export const demoPublished = [
  { id: 'p1', offer: 'StudyStack', date: '1 Dec 2026', reference: 'Issue 48, page 2', visitors: 80, buyers: 6, status: 'PUBLISHED' },
  { id: 'p2', offer: 'Mensa Meal Plan', date: '24 Nov 2026', reference: 'Issue 47, page 3', visitors: 64, buyers: 3, status: 'PUBLISHED' },
  { id: 'p3', offer: 'Bike Repair Kit', date: '17 Nov 2026', reference: 'Issue 46, page 2', visitors: 41, buyers: 0, status: 'PUBLISHED' },
];
