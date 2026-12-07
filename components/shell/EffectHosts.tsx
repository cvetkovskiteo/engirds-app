'use client';
import { useEffect, useRef, useState } from 'react';
import { bus, type BannerPayload, type LevelUpPayload, type ToastPayload } from '@/lib/events';
import { sound } from '@/lib/effects';
import { color } from '@/lib/tokens';
import { Icon } from '@/components/ui/Icon';
import styles from './EffectHosts.module.css';

const BANNER_MS = 3200;
const TOAST_MS = 3000;
const LEVEL_MS = 4200;

/** Renders showBanner(), toast() and levelUp() calls from anywhere in the app. */
export function EffectHosts() {
  return (
    <>
      <BannerHost />
      <ToastHost />
      <LevelUpHost />
    </>
  );
}

function BannerHost() {
  const [banner, setBanner] = useState<BannerPayload | null>(null);
  useEffect(
    () =>
      bus.on('banner', (b) => {
        sound('chime');
        setBanner(b);
      }),
    [],
  );
  useEffect(() => {
    if (!banner) return;
    const t = window.setTimeout(() => setBanner(null), BANNER_MS);
    return () => window.clearTimeout(t);
  }, [banner]);
  if (!banner) return null;
  return (
    <div key={banner.id} className={[styles.banner, styles[banner.tone]].join(' ')} role="status" aria-live="polite" data-testid="banner">
      <div className={styles.band}>
        <p className={styles.bannerTitle}>{banner.title}</p>
        {banner.subtitle ? <p className={styles.bannerSub}>{banner.subtitle}</p> : null}
      </div>
    </div>
  );
}

function ToastHost() {
  const [toasts, setToasts] = useState<ToastPayload[]>([]);
  useEffect(
    () =>
      bus.on('toast', (t) => {
        setToasts((list) => [...list.slice(-3), t]);
        window.setTimeout(() => setToasts((list) => list.filter((x) => x.id !== t.id)), TOAST_MS);
      }),
    [],
  );
  return (
    <div className={styles.toasts} aria-live="polite" role="status">
      {toasts.map((t) => (
        <div key={t.id} className={[styles.toast, styles[t.kind]].join(' ')}>
          <Icon name={t.kind === 'success' ? 'check-circle' : t.kind === 'warning' ? 'alert' : 'info'} size={18} />
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}

function LevelUpHost() {
  const [item, setItem] = useState<LevelUpPayload | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(
    () =>
      bus.on('levelUp', (l) => {
        sound('arp');
        setItem(l);
      }),
    [],
  );
  useEffect(() => {
    if (!item) return;
    const t = window.setTimeout(() => setItem(null), LEVEL_MS);
    const canvas = canvasRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lite = document.querySelector('[data-lite="true"]') !== null;
    let raf = 0;
    if (canvas && !reduced && !lite) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = 360;
      const H = 200;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      const ctx = canvas.getContext('2d')!;
      ctx.scale(dpr, dpr);
      const colors = [color.cyan400, color.cyan200, color.white, color.success];
      const parts = Array.from({ length: 46 }, (_, i) => {
        const a = (i / 46) * Math.PI * 2 + Math.random() * 0.3;
        const v = 1.6 + Math.random() * 2.8;
        return { x: W / 2, y: H / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6, r: 1 + Math.random() * 2, c: colors[i % colors.length] };
      });
      const start = performance.now();
      const frame = (now: number) => {
        const t01 = Math.min(1, (now - start) / 1100);
        ctx.clearRect(0, 0, W, H);
        ctx.globalAlpha = 1 - t01;
        for (const p of parts) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.05;
          p.vx *= 0.98;
          ctx.fillStyle = p.c;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        if (t01 < 1) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }
    return () => {
      window.clearTimeout(t);
      cancelAnimationFrame(raf);
    };
  }, [item]);
  if (!item) return null;
  return (
    <div key={item.id} className={styles.level} role="status" aria-live="polite">
      <canvas ref={canvasRef} className={styles.particles} aria-hidden="true" />
      <span className={styles.levelIcon} aria-hidden="true">
        <Icon name="sparkle" size={22} />
      </span>
      <div>
        <p className={styles.levelTitle}>{item.title}</p>
        {item.detail ? <p className={styles.levelDetail}>{item.detail}</p> : null}
      </div>
    </div>
  );
}
