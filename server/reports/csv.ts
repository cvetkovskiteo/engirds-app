/**
 * Reads a marketplace sales export (CSV). Pure functions, unit-tested.
 * Columns are found by their header names, because every marketplace names them differently.
 */

export type CsvColumns = { date: number; amount: number; quantity: number | null; fee: number | null; id: number | null };
export type CsvSale = { externalId: string; soldAt: Date; quantity: number; amountCents: number; feeCents: number };
export type CsvResult = { columns: CsvColumns | null; headers: string[]; sales: CsvSale[]; skipped: number; problem: string | null };

/** Splits CSV text into rows, handling quotes, escaped quotes, commas, semicolons and tabs. */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^﻿/, '');
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? '';
  const counts = { ',': 0, ';': 0, '\t': 0 } as Record<string, number>;
  let quoted = false;
  for (const ch of firstLine) {
    if (ch === '"') quoted = !quoted;
    else if (!quoted && ch in counts) counts[ch] += 1;
  }
  const [bestSep, bestCount] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  const sep = bestCount > 0 ? bestSep : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === sep) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i += 1;
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

const find = (headers: string[], patterns: RegExp[], exclude: RegExp[] = []): number | null => {
  for (const p of patterns) {
    const i = headers.findIndex((h) => p.test(h) && !exclude.some((x) => x.test(h)));
    if (i >= 0) return i;
  }
  return null;
};

/** Finds the useful columns from the header row. */
export function detectColumns(headerRow: string[]): CsvColumns | null {
  const h = headerRow.map((x) => x.toLowerCase().trim());
  const date = find(h, [/^date$/, /sale date|order date|date sold|sold on|created|paid/, /date|time/]);
  const amount = find(
    h,
    [/^(order )?total$/, /total|amount|revenue|gross|sale price|item price|^price$/, /price/],
    [/fee|tax|shipping|discount|currency|refund/],
  );
  const quantity = find(h, [/^(qty|quantity)$/, /quantity|qty|units|items/], [/price|total/]);
  const fee = find(h, [/fee|commission/], [/shipping/]);
  const id = find(h, [/^(order|transaction|sale) ?(id|number|no\.?|#)$/, /order (id|number)|transaction id|reference|^id$/]);
  if (date === null || amount === null) return null;
  return { date, amount, quantity, fee, id };
}

/** "€12,50", "12.50", "1.234,56", "1,234.56", "-3.20" → cents. */
export function parseMoney(raw: string): number | null {
  let s = raw.replace(/[^\d.,-]/g, '');
  if (!s || !/\d/.test(s)) return null;
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma > -1 && lastDot > -1) {
    // The later separator is the decimal one.
    s = lastComma > lastDot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (lastComma > -1) {
    // Several commas, or one followed by exactly 3 digits: thousands. Otherwise a decimal comma.
    const decimals = s.length - lastComma - 1;
    s = s.indexOf(',') !== lastComma || decimals === 3 ? s.replace(/,/g, '') : s.replace(',', '.');
  } else if (lastDot > -1 && s.indexOf('.') !== lastDot) {
    s = s.replace(/\./g, '');
  }
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

/** ISO dates, "2026-12-07 14:05", "07/12/2026" (day first) and "07.12.2026". */
export function parseDate(raw: string): Date | null {
  const s = raw.trim();
  const dmy = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (dmy) {
    const [, d, mo, y, hh = '12', mm = '00'] = dmy;
    const date = new Date(Number(y), Number(mo) - 1, Number(d), Number(hh), Number(mm));
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const iso = Date.parse(s.replace(' ', 'T'));
  return Number.isNaN(iso) ? null : new Date(iso);
}

/** Stable id for a row without an order id, so importing the same file twice adds nothing. */
function rowKey(cells: string[]): string {
  let h = 2166136261;
  for (const ch of cells.join('\u0001')) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return `row-${(h >>> 0).toString(36)}`;
}

export function readSalesCsv(text: string): CsvResult {
  const rows = parseCsv(text);
  if (rows.length < 2) return { columns: null, headers: rows[0] ?? [], sales: [], skipped: 0, problem: 'The file needs a header row and at least one sale.' };
  const headers = rows[0];
  const columns = detectColumns(headers);
  if (!columns) {
    return { columns: null, headers, sales: [], skipped: rows.length - 1, problem: 'Could not find a date column and a total or price column in the header row.' };
  }
  const sales: CsvSale[] = [];
  let skipped = 0;
  for (const cells of rows.slice(1)) {
    const soldAt = parseDate(cells[columns.date] ?? '');
    const amountCents = parseMoney(cells[columns.amount] ?? '');
    if (!soldAt || amountCents === null || amountCents <= 0) {
      skipped += 1;
      continue;
    }
    const qty = columns.quantity !== null ? Math.round(Number((cells[columns.quantity] ?? '').replace(',', '.'))) : 1;
    const fee = columns.fee !== null ? parseMoney(cells[columns.fee] ?? '') : 0;
    const id = columns.id !== null ? (cells[columns.id] ?? '').trim() : '';
    sales.push({
      externalId: id || rowKey(cells),
      soldAt,
      quantity: Number.isFinite(qty) && qty > 0 ? qty : 1,
      amountCents,
      feeCents: Math.abs(fee ?? 0),
    });
  }
  return { columns, headers, sales, skipped, problem: sales.length ? null : 'No rows with a valid date and amount.' };
}
