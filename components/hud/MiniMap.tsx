'use client';
import { useEffect, useState } from 'react';
import { bus, type MiniMapData } from '@/lib/events';
import { sound } from '@/lib/effects';
import { Modal } from '@/components/ui/Modal';
import styles from './MiniMap.module.css';

const EMPTY: MiniMapData = { offer: { label: '' }, placements: [] };

/** Dot positions: spread around the radar, closer to the centre the better they convert. */
function dots(data: MiniMapData) {
  const n = data.placements.length;
  const maxVisitors = Math.max(1, ...data.placements.map((p) => p.visitors));
  return data.placements.map((p, i) => {
    const angle = (i / Math.max(1, n)) * Math.PI * 2 - Math.PI / 2 + 0.5;
    const conversion = p.visitors ? p.buyers / p.visitors : 0;
    const r = 0.82 - Math.min(0.55, conversion * 6);
    return {
      ...p,
      x: 50 + Math.cos(angle) * r * 46,
      y: 50 + Math.sin(angle) * r * 46,
      size: 2.6 + (p.visitors / maxVisitors) * 3.4,
      hot: p.buyers > 0,
    };
  });
}

function Radar({ data, big = false }: { data: MiniMapData; big?: boolean }) {
  return (
    <span className={[styles.radar, big ? styles.big : ''].join(' ')}>
      <span className={styles.sweep} />
      <svg viewBox="0 0 100 100" className={styles.svg} aria-hidden="true">
        <circle cx="50" cy="50" r="46" className={styles.ring} />
        <circle cx="50" cy="50" r="30" className={styles.ring} />
        <circle cx="50" cy="50" r="14" className={styles.ring} />
        <line x1="50" y1="4" x2="50" y2="96" className={styles.axis} />
        <line x1="4" y1="50" x2="96" y2="50" className={styles.axis} />
        <circle cx="50" cy="50" r="2.4" className={styles.core} />
        {dots(data).map((d) => (
          <g key={d.id}>
            <circle cx={d.x} cy={d.y} r={d.size} className={d.hot ? styles.dotHot : styles.dot} />
            {big ? (
              <text x={d.x} y={d.y - d.size - 3} className={styles.dotLabel} textAnchor="middle">
                {d.label}
              </text>
            ) : null}
          </g>
        ))}
      </svg>
    </span>
  );
}

/** HUD radar: each dot is a channel placement. Click for the bigger view. */
export function MiniMap() {
  const [data, setData] = useState<MiniMapData>(EMPTY);
  const [open, setOpen] = useState(false);
  useEffect(() => bus.on('minimap', setData), []);
  const total = data.placements.reduce((a, p) => ({ v: a.v + p.visitors, b: a.b + p.buyers }), { v: 0, b: 0 });

  return (
    <>
      <button
        type="button"
        className={styles.button}
        onClick={() => {
          sound('select');
          setOpen(true);
        }}
        aria-label={`Radar: ${data.placements.length} placements, ${total.b} buyers. Open the radar`}
        title="Radar"
      >
        <Radar data={data} />
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Radar"
        description={
          data.placements.length
            ? `${data.offer.label}: ${total.v} visitors and ${total.b} buyers across ${data.placements.length} channels. Dots closer to the centre convert better.`
            : 'No placements yet. Launch an experiment and each channel shows up here as a dot.'
        }
        size="md"
      >
        <div className={styles.modalBody}>
          <Radar data={data} big />
          {data.placements.length ? (
            <ul className={styles.list}>
              {data.placements.map((p) => (
                <li key={p.id} className={styles.item}>
                  <span className={p.buyers ? styles.keyHot : styles.key} aria-hidden="true" />
                  <span className={styles.itemLabel}>{p.label}</span>
                  <span className="tabular">
                    {p.visitors} visitors, {p.buyers} {p.buyers === 1 ? 'buyer' : 'buyers'}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Modal>
    </>
  );
}
