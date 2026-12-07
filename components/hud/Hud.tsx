'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { bus } from '@/lib/events';
import { sound } from '@/lib/effects';
import type { SessionUser } from '@/server/auth';
import { switchViewAction } from '@/app/(cinematic)/actions';
import { Icon } from '@/components/ui/Icon';
import { usePrefs } from '@/components/shell/PrefsProvider';
import { MiniMap } from './MiniMap';
import styles from './Hud.module.css';

type View = 'FOUNDER' | 'PARTNER' | 'ADMIN';

function viewForPath(pathname: string): View {
  if (pathname === '/partner' || pathname.startsWith('/partner/')) return 'PARTNER';
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return 'ADMIN';
  return 'FOUNDER';
}

/** Heads-up display: clock, active experiment, evidence stars, view, data mode, sound, radar. */
export function Hud({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const view = viewForPath(pathname);
  const { dataMode, muted, update } = usePrefs();
  const experiment = useSticky('activeExperiment', null);
  const founderView = view === 'FOUNDER';
  const scrolled = useScrolled();

  return (
    <header className={[styles.hud, scrolled ? styles.scrolled : ''].join(' ')} data-testid="hud">
      <div className={styles.left}>
        <span className={styles.brand}>Test Market</span>
        {founderView && experiment ? (
          <span className={styles.experiment} title="Active experiment">
            <span className={styles.live} aria-hidden="true" />
            {experiment}
          </span>
        ) : null}
      </div>
      <div className={styles.right}>
        <Clock />
        {founderView ? <Stars /> : null}
        <ViewPills roles={user.roles} view={view} />
        <button
          type="button"
          className={[styles.pill, dataMode === 'DEMO' ? styles.demo : styles.liveMode].join(' ')}
          onClick={() => {
            sound('select');
            update({ dataMode: dataMode === 'DEMO' ? 'LIVE' : 'DEMO' });
          }}
          aria-label={dataMode === 'DEMO' ? 'Showing demo numbers. Switch to live data' : 'Showing live data. Switch to demo numbers'}
          title={dataMode === 'DEMO' ? 'Demo numbers' : 'Live data'}
        >
          <span className={styles.modeDot} aria-hidden="true" />
          {dataMode === 'DEMO' ? 'Demo' : 'Live'}
        </button>
        <button
          type="button"
          className={styles.pill}
          onClick={() => update({ muted: !muted })}
          aria-pressed={!muted}
          aria-label={muted ? 'Sound is off. Turn sound on' : 'Sound is on. Turn sound off'}
        >
          <Icon name={muted ? 'sound-off' : 'sound-on'} size={16} />
          {muted ? 'Muted' : 'Sound'}
        </button>
        {founderView ? <MiniMap /> : null}
      </div>
    </header>
  );
}

/** True once the page scrolls under the HUD, so the HUD gets a solid band behind it. */
function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return scrolled;
}

function useSticky<K extends 'activeExperiment' | 'stars'>(key: K, fallback: K extends 'stars' ? number : string | null) {
  const [value, setValue] = useState(fallback);
  useEffect(() => bus.on(key, (v) => setValue(v as typeof fallback)), [key]);
  return value;
}

function Clock() {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = window.setInterval(tick, 10_000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <time className={`${styles.clock} tabular`} suppressHydrationWarning>
      {time ?? '--:--'}
    </time>
  );
}

/** 0–5 evidence stars. On change: three white/cyan flashes, then the new fill, plus a blip. */
function Stars() {
  const [n, setN] = useState(0);
  const [flash, setFlash] = useState(0);
  const prev = useRef<number | null>(null);
  useEffect(
    () =>
      bus.on('stars', (v) => {
        const before = prev.current;
        prev.current = v;
        setN(v);
        if (before !== null && before !== v) {
          setFlash((k) => k + 1);
          sound('blip');
        }
      }),
    [],
  );
  return (
    <span
      key={flash}
      className={[styles.stars, flash ? styles.flash : ''].join(' ')}
      role="img"
      aria-label={`Evidence: ${n} of 5 stars`}
      title="Evidence stars"
      data-stars={n}
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className={[styles.star, i < n ? styles.on : ''].join(' ')}>
          <Icon name="star" size={15} />
        </span>
      ))}
    </span>
  );
}

function ViewPills({ roles, view }: { roles: SessionUser['roles']; view: View }) {
  const [pending, start] = useTransition();
  const both = roles.includes('FOUNDER') && roles.includes('PARTNER');
  if (!both) {
    const label = view === 'PARTNER' ? 'Partner' : view === 'ADMIN' ? 'Admin' : 'Founder';
    return <span className={[styles.pill, styles.static].join(' ')}>{label}</span>;
  }
  const pick = (v: 'FOUNDER' | 'PARTNER') => {
    if (v === view || pending) return;
    sound('select');
    start(() => switchViewAction(v));
  };
  return (
    <span className={styles.segment} role="group" aria-label="View">
      {(['FOUNDER', 'PARTNER'] as const).map((v) => (
        <button
          key={v}
          type="button"
          className={[styles.segmentItem, view === v ? styles.segmentOn : ''].join(' ')}
          aria-pressed={view === v}
          onClick={() => pick(v)}
          disabled={pending}
        >
          {v === 'FOUNDER' ? 'Founder' : 'Partner'}
        </button>
      ))}
    </span>
  );
}
