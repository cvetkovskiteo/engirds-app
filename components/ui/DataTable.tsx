'use client';
import { useMemo, useState, type ReactNode } from 'react';
import { sound } from '@/lib/effects';
import { Icon } from './Icon';
import styles from './DataTable.module.css';

export type Column<T> = {
  key: string;
  header: string;
  align?: 'left' | 'right';
  /** Cell content; defaults to row[key]. */
  render?: (row: T) => ReactNode;
  /** Value used for sorting; leave out to make the column unsortable. */
  sortValue?: (row: T) => number | string;
  /** Footer cell (totals). */
  footer?: ReactNode;
};

type Props<T> = {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  caption: string;
  /** Show the caption on screen (otherwise it is for screen readers only). */
  showCaption?: boolean;
  empty?: ReactNode;
  initialSort?: { key: string; dir: 'asc' | 'desc' };
};

/** Glass table with sortable columns (click a header), tabular numbers and an optional totals row. */
export function DataTable<T>({ columns, rows, rowKey, caption, showCaption, empty, initialSort }: Props<T>) {
  const [sort, setSort] = useState(initialSort ?? null);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sortValue) return rows;
    const get = col.sortValue;
    return [...rows].sort((a, b) => {
      const x = get(a);
      const y = get(b);
      const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
      return sort.dir === 'asc' ? r : -r;
    });
  }, [rows, columns, sort]);

  const hasFooter = columns.some((c) => c.footer !== undefined);
  if (!rows.length && empty) return <>{empty}</>;

  return (
    <div className={['glass', styles.wrap].join(' ')}>
      <table className={styles.table}>
        <caption className={showCaption ? styles.caption : 'visually-hidden'}>{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => {
              const active = sort?.key === c.key;
              const ariaSort = active ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : c.sortValue ? 'none' : undefined;
              return (
                <th key={c.key} scope="col" aria-sort={ariaSort} className={c.align === 'right' ? styles.right : undefined}>
                  {c.sortValue ? (
                    <button
                      type="button"
                      className={[styles.sort, active ? styles.sortActive : ''].join(' ')}
                      onClick={() => {
                        sound('tick');
                        setSort((s) => (s?.key === c.key ? { key: c.key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key: c.key, dir: 'desc' }));
                      }}
                    >
                      {c.header}
                      <Icon name={active ? (sort!.dir === 'asc' ? 'sort-asc' : 'sort-desc') : 'sort'} size={14} />
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((c, i) => {
                const content = c.render ? c.render(row) : String((row as Record<string, unknown>)[c.key] ?? '');
                return i === 0 ? (
                  <th key={c.key} scope="row" className={c.align === 'right' ? styles.right : undefined}>
                    {content}
                  </th>
                ) : (
                  <td key={c.key} className={c.align === 'right' ? styles.right : undefined}>
                    {content}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        {hasFooter ? (
          <tfoot>
            <tr>
              {columns.map((c) => (
                <td key={c.key} className={c.align === 'right' ? styles.right : undefined}>
                  {c.footer ?? null}
                </td>
              ))}
            </tr>
          </tfoot>
        ) : null}
      </table>
    </div>
  );
}
