'use client';
/**
 * Small SVG charts on glass. One axis, thin marks (2px lines, bars ≤ 24px with a 4px rounded
 * end), recessive hairline grid, text in text colours, a hover tooltip, and a screen-reader
 * table for every chart. Series 1 is cyan; a comparison series is dashed white.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { formatCount, formatPercent, niceMax } from '@/lib/format';
import styles from './charts.module.css';

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    setWidth(Math.round(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

function SrTable({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <table className="visually-hidden">
      <caption>{caption}</caption>
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h} scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ---------------------------------------------------------------- Line chart

export type LineSeries = { id: string; label: string; values: number[]; comparison?: boolean };

type LineProps = {
  title: string;
  labels: string[];
  series: LineSeries[];
  format?: (n: number) => string;
  height?: number;
};

export function LineChart({ title, labels, series, format = formatCount, height = 220 }: LineProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const gid = useId().replace(/:/g, '');
  const pad = { top: 16, right: 56, bottom: 28, left: 40 };
  const w = Math.max(0, width - pad.left - pad.right);
  const h = height - pad.top - pad.bottom;
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
  // Whole-number ticks for counts: quarters when they are whole, otherwise halves.
  const ticks = (Number.isInteger(max / 4) || !Number.isInteger(max / 2) ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1]).map((t) => t * max);
  const n = labels.length;
  const x = (i: number) => pad.left + (n <= 1 ? w / 2 : (i / (n - 1)) * w);
  const y = (v: number) => pad.top + h - (v / max) * h;
  const path = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const xLabelEvery = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(w / 72))));

  const onMove = (clientX: number) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || n < 1) return;
    const rel = clientX - rect.left - pad.left;
    setHover(Math.max(0, Math.min(n - 1, Math.round((rel / Math.max(1, w)) * (n - 1)))));
  };

  return (
    <figure className={styles.figure}>
      <figcaption className={styles.title}>{title}</figcaption>
      {series.length > 1 ? (
        <ul className={styles.legend}>
          {series.map((s) => (
            <li key={s.id}>
              <span className={s.comparison ? styles.keyDashed : styles.keyLine} aria-hidden="true" />
              {s.label}
            </li>
          ))}
        </ul>
      ) : null}
      <div
        ref={ref}
        className={styles.plot}
        style={{ height }}
        onPointerMove={(e) => onMove(e.clientX)}
        onPointerLeave={() => setHover(null)}
      >
        {width > 0 ? (
          <svg width={width} height={height} aria-hidden="true">
            <defs>
              <linearGradient id={`a${gid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" className={styles.areaStop} stopOpacity="0.14" />
                <stop offset="1" className={styles.areaStop} stopOpacity="0" />
              </linearGradient>
            </defs>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={pad.left} x2={pad.left + w} y1={y(t)} y2={y(t)} className={t === 0 ? styles.baseline : styles.grid} />
                <text x={pad.left - 8} y={y(t)} className={styles.tick} textAnchor="end" dominantBaseline="middle">
                  {format(t)}
                </text>
              </g>
            ))}
            {labels.map((l, i) =>
              i % xLabelEvery === 0 || i === n - 1 ? (
                <text key={l + i} x={x(i)} y={height - 8} className={styles.tick} textAnchor="middle">
                  {l}
                </text>
              ) : null,
            )}
            {series[0] && !series[0].comparison ? (
              <path d={`${path(series[0].values)}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill={`url(#a${gid})`} />
            ) : null}
            {series.map((s) => (
              <path key={s.id} d={path(s.values)} className={s.comparison ? styles.lineComparison : styles.line} />
            ))}
            {series.map((s) => {
              const last = s.values.length - 1;
              return (
                <g key={`${s.id}-end`}>
                  <circle cx={x(last)} cy={y(s.values[last])} r={4} className={s.comparison ? styles.dotComparison : styles.dot} />
                  <text x={x(last) + 10} y={y(s.values[last])} className={styles.endLabel} dominantBaseline="middle">
                    {format(s.values[last])}
                  </text>
                </g>
              );
            })}
            {hover !== null ? (
              <g>
                <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + h} className={styles.crosshair} />
                {series.map((s) => (
                  <circle key={s.id} cx={x(hover)} cy={y(s.values[hover])} r={4} className={s.comparison ? styles.dotComparison : styles.dot} />
                ))}
              </g>
            ) : null}
          </svg>
        ) : null}
        {hover !== null && width > 0 ? (
          <div className={styles.tooltip} style={{ left: Math.min(width - 150, Math.max(0, x(hover) - 75)), top: 0 }}>
            <strong>{labels[hover]}</strong>
            {series.map((s) => (
              <span key={s.id} className={styles.tipRow}>
                <span className={s.comparison ? styles.keyDashed : styles.keyLine} aria-hidden="true" />
                {s.label}
                <b className="tabular">{format(s.values[hover])}</b>
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <SrTable caption={title} head={['', ...series.map((s) => s.label)]} rows={labels.map((l, i) => [l, ...series.map((s) => format(s.values[i]))])} />
    </figure>
  );
}

// ---------------------------------------------------------------- Bar chart (horizontal)

export type Bar = { id: string; label: string; value: number; note?: string };

type BarProps = { title: string; bars: Bar[]; format?: (n: number) => string; highlight?: string; footnote?: ReactNode };

/** Horizontal bars, one hue, value at the tip. Good for comparing channels. */
export function BarChart({ title, bars, format = formatCount, highlight, footnote }: BarProps) {
  const max = niceMax(Math.max(1, ...bars.map((b) => b.value)));
  return (
    <figure className={styles.figure}>
      <figcaption className={styles.title}>{title}</figcaption>
      <ul className={styles.bars}>
        {bars.map((b) => {
          const pct = (b.value / max) * 100;
          return (
            <li key={b.id} className={[styles.barRow, highlight && highlight !== b.id ? styles.dim : ''].join(' ')} title={b.note ? `${b.label}: ${format(b.value)} (${b.note})` : `${b.label}: ${format(b.value)}`}>
              <span className={styles.barLabel}>{b.label}</span>
              <span className={styles.barTrack}>
                <span className={styles.bar} style={{ width: `${pct}%` }} />
                <span className={`${styles.barValue} tabular`} style={{ left: `${pct}%` }}>
                  {format(b.value)}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      {footnote ? <p className={styles.footnote}>{footnote}</p> : null}
      <SrTable caption={title} head={['', 'Value']} rows={bars.map((b) => [b.label, format(b.value)])} />
    </figure>
  );
}

// ---------------------------------------------------------------- Funnel

export type FunnelStep = { id: string; label: string; value: number };

/** Steps from first visit to payment, with the share that made it to each next step. */
export function FunnelChart({ title, steps }: { title: string; steps: FunnelStep[] }) {
  const top = Math.max(1, steps[0]?.value ?? 1);
  return (
    <figure className={styles.figure}>
      <figcaption className={styles.title}>{title}</figcaption>
      <ol className={styles.funnel}>
        {steps.map((s, i) => {
          const prev = steps[i - 1];
          const rate = prev && prev.value ? s.value / prev.value : null;
          return (
            <li key={s.id} className={styles.funnelRow}>
              <span className={styles.funnelHead}>
                <span>{s.label}</span>
                <span className="tabular">
                  <b>{formatCount(s.value)}</b>
                  {rate !== null ? <span className={styles.rate}> {formatPercent(rate)} of previous step</span> : null}
                </span>
              </span>
              <span className={styles.funnelTrack}>
                <span className={styles.funnelBar} style={{ width: `${Math.max(1.5, (s.value / top) * 100)}%` }} />
              </span>
            </li>
          );
        })}
      </ol>
      <SrTable caption={title} head={['Step', 'Count']} rows={steps.map((s) => [s.label, s.value])} />
    </figure>
  );
}
