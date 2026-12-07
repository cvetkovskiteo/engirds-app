/** Number and money formatting used across the app (one locale, tabular figures in CSS). */
const LOCALE = 'en-IE';

export function formatMoney(amount: number, currency = 'EUR', opts: { cents?: boolean } = {}): string {
  const cents = opts.cents ?? !Number.isInteger(amount);
  return new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency,
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  }).format(amount);
}

export function currencySymbol(currency = 'EUR'): string {
  return new Intl.NumberFormat(LOCALE, { style: 'currency', currency }).formatToParts(0).find((p) => p.type === 'currency')?.value ?? currency;
}

/** 1,284 / 12.9K / 4.2M: full under 10,000, compact above. */
export function formatCount(n: number): string {
  if (Math.abs(n) < 10_000) return new Intl.NumberFormat(LOCALE).format(n);
  return new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

export function formatPercent(ratio: number, digits = 1): string {
  return new Intl.NumberFormat(LOCALE, { style: 'percent', maximumFractionDigits: digits }).format(ratio);
}

/** Round an axis maximum up to a clean number (1, 2, 2.5, 5, 10 × 10^n). */
export function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exp = Math.floor(Math.log10(value));
  const base = 10 ** exp;
  for (const m of [1, 2, 2.5, 5, 10]) if (value <= m * base) return m * base;
  return 10 * base;
}
