'use client';
import { useEffect, useRef, useState } from 'react';
import { sound } from '@/lib/effects';
import { INTRO_TIPS, introCookieValue } from '@/lib/intro';
import { soundEngine } from '@/lib/sound';
import { ease } from '@/lib/tokens';
import { getWorld } from '@/components/world/worldRef';
import styles from './LoadingScreen.module.css';

const DURATION = 5000;
const DURATION_REDUCED = 2400;
const SKIP_MS = 450;
const TIP_MS = 2000;

type Phase = 'playing' | 'leaving' | 'gone';

/**
 * About 5 seconds over the living world: the camera pans in from the left at 1.6×,
 * the title fades in halfway with a cyan sweep, a loading bar counts to 100%.
 * Enter, Space or a click skips. At the end it fades while the page slides up (no hard cut).
 * Mounted only when the server says this browser session has not seen it yet.
 * `onRelease` hands the page back (the shell drops data-intro="play").
 */
export function LoadingScreen({ onRelease, onGone }: { onRelease: () => void; onGone: () => void }) {
  const [phase, setPhase] = useState<Phase>('playing');
  const releaseRef = useRef(onRelease);
  releaseRef.current = onRelease;
  const goneRef = useRef(onGone);
  goneRef.current = onGone;
  const [titleIn, setTitleIn] = useState(false);
  const [tip, setTip] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const meterRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<() => void>(() => {});

  useEffect(() => {
    document.cookie = introCookieValue;
    setTip(Math.floor(Math.random() * INTRO_TIPS.length));

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reduced ? DURATION_REDUCED : DURATION;
    void getWorld()?.playIntro(duration);

    const start = performance.now();
    let progress = 0;
    let skipped: { t: number; from: number } | null = null;
    let raf = 0;
    let finished = false;
    let shownTitle = false;

    const write = (p: number) => {
      const pct = Math.round(p * 100);
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      if (pctRef.current) pctRef.current.textContent = `${pct}%`;
      meterRef.current?.setAttribute('aria-valuenow', String(pct));
    };

    const frame = (now: number) => {
      if (skipped) {
        progress = skipped.from + (1 - skipped.from) * ease.out((now - skipped.t) / SKIP_MS);
      } else {
        progress = ease.inOut((now - start) / duration);
      }
      write(progress);
      if (!shownTitle && progress >= 0.5) {
        shownTitle = true;
        setTitleIn(true);
      }
      if (progress >= 1) {
        finished = true;
        sound('whoosh');
        setPhase('leaving');
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const skip = () => {
      if (skipped || finished) return;
      skipped = { t: performance.now(), from: progress };
      soundEngine.unlock();
      getWorld()?.finishIntro();
    };
    skipRef.current = skip;

    // Capture phase on window: Enter/Space skip the intro and never reach the page underneath.
    const onKey = (e: KeyboardEvent) => {
      if (finished) return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        skip();
      }
    };
    window.addEventListener('keydown', onKey, true);
    const tips = window.setInterval(() => setTip((t) => (t + 1) % INTRO_TIPS.length), TIP_MS);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true);
      window.clearInterval(tips);
    };
  }, []);

  // Leaving: release the page (it slides up while this layer fades), then unmount.
  useEffect(() => {
    if (phase !== 'leaving') return;
    const raf = requestAnimationFrame(() => releaseRef.current());
    const t = window.setTimeout(() => {
      setPhase('gone');
      goneRef.current();
    }, 700);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [phase]);

  if (phase === 'gone') return null;

  return (
    <div
      className={[styles.screen, phase === 'leaving' ? styles.leaving : ''].join(' ')}
      onPointerDown={() => skipRef.current()}
      aria-label="Loading Test Market"
      data-testid="loading-screen"
    >
      <div className={styles.veil} />
      <div className={[styles.center, titleIn ? styles.titleIn : ''].join(' ')}>
        <h1 className={styles.title}>Test Market</h1>
        <p className={styles.tagline}>Find out who actually pays.</p>
      </div>
      <div className={styles.bottom}>
        <p className={styles.tip} key={tip} aria-live="off">
          <span className="label">Tip</span>
          <span>{INTRO_TIPS[tip]}</span>
        </p>
        <div
          ref={meterRef}
          className={styles.meter}
          role="progressbar"
          aria-label="Loading"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
        >
          <div className={styles.track}>
            <div ref={barRef} className={styles.bar} />
          </div>
          <span ref={pctRef} className={`${styles.pct} tabular`}>
            0%
          </span>
        </div>
        <p className={styles.skip}>Press Enter or click to skip</p>
      </div>
    </div>
  );
}
