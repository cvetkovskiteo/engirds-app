'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { cityLightsFor, demoExperiment, demoMiniMap, demoRule, emptyMiniMap } from '@/lib/demo';
import * as effects from '@/lib/effects';
import { getWorld } from '@/components/world/worldRef';
import type { SessionUser } from '@/server/auth';
import type { Preferences } from '@/lib/prefs';
import { isHomePath, modeForPath, sectionForPath } from '@/lib/routes';
import { World } from '@/components/world/World';
import { Backdrop } from '@/components/world/Backdrop';
import { Overlays } from '@/components/world/Overlays';
import { LoadingScreen } from '@/components/home/LoadingScreen';
import { PrefsProvider, usePrefs } from './PrefsProvider';
import { Hud } from '@/components/hud/Hud';
import { ShellProvider, useShell } from './ShellContext';
import { ZoomLayer } from './ZoomLayer';
import { SettingsModal } from './SettingsModal';
import { EffectHosts } from './EffectHosts';
import { FpsCounter } from './FpsCounter';
import { renderSound, soundEngine } from '@/lib/sound';
import styles from './CinematicShell.module.css';

export function CinematicShell({ user, prefs, introPlay, children }: { user: SessionUser | null; prefs: Preferences | null; introPlay: boolean; children: ReactNode }) {
  return (
    <PrefsProvider initial={prefs} signedIn={Boolean(user)}>
      <ShellProvider signedIn={Boolean(user)}>
        <Stage user={user} introPlay={introPlay}>
          {children}
        </Stage>
      </ShellProvider>
    </PrefsProvider>
  );
}

function Stage({ user, introPlay, children }: { user: SessionUser | null; introPlay: boolean; children: ReactNode }) {
  const pathname = usePathname();
  // Decided once by the server for this page load; later layout renders do not restart it.
  const [intro, setIntro] = useState<'play' | 'done'>(introPlay ? 'play' : 'done');
  const [loader, setLoader] = useState(introPlay);
  const { lite, reducedMotion, dataMode } = usePrefs();
  const { homeScene, zoomRef } = useShell();
  const mode = modeForPath(pathname);
  useExposeEffects();
  useLiteOnRoot(lite);
  useHudData(Boolean(user), dataMode);
  const home = isHomePath(pathname);
  const auth = pathname === '/login' || pathname === '/signup';
  const scrim = auth ? 'auth' : home ? 'home' : 'section';
  const backdrop = home ? homeScene : (sectionForPath(pathname)?.scene ?? null);
  return (
    <div className={styles.shell} data-lite={lite ? 'true' : 'false'} data-signed-in={user ? 'true' : 'false'} data-intro={intro}>
      <World mode={mode} lite={lite} reducedMotion={reducedMotion} />
      <Backdrop scene={backdrop} lite={lite} />
      <Overlays lite={lite} scrim={scrim} />
      <main className={styles.main}>{children}</main>
      <ZoomLayer apiRef={zoomRef} reducedMotion={reducedMotion} />
      {user && !auth ? <Hud user={user} /> : null}
      <SettingsModal signedIn={Boolean(user)} />
      <EffectHosts />
      <FpsCounter />
      {loader ? <LoadingScreen onRelease={() => setIntro('done')} onGone={() => setLoader(false)} /> : null}
    </div>
  );
}

declare global {
  interface Window {
    testMarket?: typeof effects & { world: typeof getWorld; soundEngine: typeof soundEngine; renderSound: typeof renderSound };
  }
}

/** The effect API on window.testMarket, for quick checks in the browser console and for tests. */
function useExposeEffects() {
  useEffect(() => {
    window.testMarket = { ...effects, world: getWorld, soundEngine, renderSound };
    return () => {
      delete window.testMarket;
    };
  }, []);
}

/** Lite mode also on <html>, so portals (modals, toasts) get the solid surfaces too. */
function useLiteOnRoot(lite: boolean) {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.lite = lite ? 'true' : 'false';
    return () => {
      delete root.dataset.lite;
    };
  }, [lite]);
}

/**
 * HUD and world state for the current data mode. Demo mode shows the sample experiment;
 * Live mode starts empty. Part 2 replaces this with the founder's real active experiment.
 */
function useHudData(signedIn: boolean, dataMode: 'DEMO' | 'LIVE') {
  useEffect(() => {
    if (!signedIn) return;
    if (dataMode === 'DEMO') {
      effects.setActiveExperiment(demoExperiment.name);
      effects.setStars(demoExperiment.stars);
      effects.setMiniMap(demoMiniMap);
      effects.setCityLights(cityLightsFor(demoExperiment.buyers, demoRule.minBuyers));
    } else {
      effects.setActiveExperiment(null);
      effects.setStars(0);
      effects.setMiniMap(emptyMiniMap);
      effects.setCityLights(8);
    }
  }, [signedIn, dataMode]);
}
