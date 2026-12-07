import { describe, expect, it } from 'vitest';
import { parseCsv, parseDate, parseMoney, readSalesCsv } from '@/server/reports/csv';

describe('marketplace sales CSV', () => {
  it('reads quoted cells, commas inside quotes and escaped quotes', () => {
    expect(parseCsv('a,b\n"x, y","say ""hi"""\n')).toEqual([
      ['a', 'b'],
      ['x, y', 'say "hi"'],
    ]);
  });

  it('detects semicolon files (common in European exports)', () => {
    expect(parseCsv('Date;Total\n01.12.2026;9,00')).toEqual([
      ['Date', 'Total'],
      ['01.12.2026', '9,00'],
    ]);
  });

  it('parses money in both number styles', () => {
    expect(parseMoney('€12,50')).toBe(1250);
    expect(parseMoney('12.50')).toBe(1250);
    expect(parseMoney('1.234,56')).toBe(123456);
    expect(parseMoney('1,234.56')).toBe(123456);
    expect(parseMoney('1,234')).toBe(123400);
    expect(parseMoney('abc')).toBeNull();
  });

  it('parses day-first and ISO dates', () => {
    expect(parseDate('07/12/2026')?.getMonth()).toBe(11);
    expect(parseDate('2026-12-07 14:05')?.getHours()).toBe(14);
    expect(parseDate('not a date')).toBeNull();
  });

  it('imports an orders export and skips bad rows', () => {
    const csv = [
      'Order ID,Sale Date,Item,Quantity,Item Price,Order Total,Transaction fee,Currency',
      'A100,2026-12-01,Planner,1,9.00,9.00,0.65,EUR',
      'A101,2026-12-01,Planner,2,9.00,18.00,1.30,EUR',
      'A102,,Planner,1,9.00,9.00,0.65,EUR',
    ].join('\n');
    const r = readSalesCsv(csv);
    expect(r.problem).toBeNull();
    expect(r.sales).toHaveLength(2);
    expect(r.skipped).toBe(1);
    expect(r.sales[1]).toMatchObject({ externalId: 'A101', quantity: 2, amountCents: 1800, feeCents: 130 });
  });

  it('gives rows without an order id a stable key, so a second import adds nothing new', () => {
    const csv = 'Date,Amount\n2026-12-01,9\n2026-12-02,9';
    expect(readSalesCsv(csv).sales.map((s) => s.externalId)).toEqual(readSalesCsv(csv).sales.map((s) => s.externalId));
  });

  it('explains what is missing when the columns are not found', () => {
    expect(readSalesCsv('Name,Colour\nPlanner,Blue').problem).toMatch(/date column/);
  });
});
