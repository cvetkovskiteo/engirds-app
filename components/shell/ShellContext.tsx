'use client';
import { usePathname, useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import { sound } from '@/lib/effects';
import { motion } from '@/lib/tokens';
import { introIsPlaying } from '@/lib/intro';
import { isTypingTarget, modalIsOpen } from '@/lib/keys';
import { homeRowForPath, isHomePath, sectionForPath, sectionsForHome, type SceneId, type Section } from '@/lib/routes';
import type { ZoomApi } from './ZoomLayer';

export type ZoomPhase = 'idle' | 'covering';

type ShellValue = {
  /** Last focused tile index on a home row, so coming back lands on the same tile. */
  homeFocus: (homePath: string) => number;
  setHomeFocus: (homePath: string, index: number) => void;
  /** Big scene behind the home row (the focused tile's scene). */
  homeScene: SceneId | null;
  setHomeScene: (scene: SceneId | null) => void;
  /** Open a section from its tile: FLIP zoom in, then the section fades up. */
  openSection: (section: Section, from?: HTMLElement | null) => void;
  /** Back to the home row (Esc, Home button): reverse zoom into the tile. */
  goHome: () => void;
  /** 'covering' while the zoom layer hides the page (sections wait to animate in). */
  zoomPhase: ZoomPhase;
  zoomRef: MutableRefObject<ZoomApi | null>;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
};

const ShellContext = createContext<ShellValue | null>(null);

export function useShell(): ShellValue {
  const v = useContext(ShellContext);
  if (!v) throw new Error('useShell must be used inside <ShellProvider>');
  return v;
}

function waitFor(check: () => boolean, timeoutMs: number): Promise<boolean> {
  return new Promise((resolve) => {
    const start = performance.now();
    const step = () => {
      if (check()) return resolve(true);
      if (performance.now() - start > timeoutMs) return resolve(false);
      requestAnimationFrame(step);
    };
    step();
  });
}

export function ShellProvider({ signedIn, children }: { signedIn: boolean; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const focusRef = useRef<Record<string, number>>({});
  const zoomRef = useRef<ZoomApi | null>(null);
  const pathRef = useRef(pathname);
  const prevPathRef = useRef<string | null>(null);
  const busyRef = useRef(false);
  /** One zoom at a time. Mirrored on <html data-zoom> so tests can wait for the end of a zoom. */
  const setBusy = useCallback((busy: boolean) => {
    busyRef.current = busy;
    document.documentElement.dataset.zoom = busy ? 'busy' : 'idle';
  }, []);
  /** The section the user entered from its home row (so Esc can use history Back). */
  const enteredRef = useRef<string | null>(null);
  const [homeScene, setHomeScene] = useState<SceneId | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [zoomPhase, setZoomPhase] = useState<ZoomPhase>('idle');

  const homeFocus = useCallback((homePath: string) => focusRef.current[homePath] ?? 0, []);
  const setHomeFocus = useCallback((homePath: string, index: number) => {
    focusRef.current[homePath] = index;
  }, []);

  const openSection = useCallback(
    async (section: Section, from?: HTMLElement | null) => {
      if (busyRef.current) return;
      setBusy(true);
      sound('select');
      const rect = from?.getBoundingClientRect() ?? null;
      enteredRef.current = section.href;
      setZoomPhase('covering');
      router.push(section.href);
      sound('whoosh');
      await zoomRef.current?.grow(rect, section.scene);
      await waitFor(() => pathRef.current === section.href, 6000);
      setZoomPhase('idle');
      await zoomRef.current?.dissolve();
      setBusy(false);
    },
    [router, setBusy],
  );

  const goHome = useCallback(async () => {
    const path = pathRef.current;
    const section = sectionForPath(path);
    const home = homeRowForPath(path);
    if (!section || !home) {
      router.push(signedIn ? '/' : '/login');
      return;
    }
    if (busyRef.current) return;
    setBusy(true);
    sound('whoosh');
    await zoomRef.current?.cover(section.scene, 220);
    if (enteredRef.current === path) router.back();
    else router.push(home);
    // The pathname effect below shrinks the scene into the tile and frees the lock.
    window.setTimeout(() => {
      // Safety: never stay locked if the navigation did not happen.
      if (pathRef.current === path) {
        setBusy(false);
        void zoomRef.current?.dissolve(motion.base);
      }
    }, 6000);
  }, [router, signedIn, setBusy]);

  // Route changes: remember the tile for each section, run the reverse zoom on the way home.
  useLayoutEffect(() => {
    const prev = prevPathRef.current;
    prevPathRef.current = pathname;
    pathRef.current = pathname;

    const section = sectionForPath(pathname);
    const home = homeRowForPath(pathname);
    if (section && home) focusRef.current[home] = Math.max(0, sectionsForHome(home).findIndex((s) => s.id === section.id));
    if (enteredRef.current && enteredRef.current !== pathname && !isHomePath(pathname)) enteredRef.current = null;

    if (prev === null || prev === pathname) return;
    const zoom = zoomRef.current;
    const prevSection = sectionForPath(prev);
    if (zoom && prevSection && isHomePath(pathname) && homeRowForPath(prev) === pathname) {
      if (!zoom.isCovering()) {
        sound('whoosh');
        zoom.showNow(prevSection.scene);
      }
      enteredRef.current = null;
      setBusy(true);
      const tile = document.querySelector<HTMLElement>(`[data-tile="${prevSection.id}"]`);
      void zoom.shrink(tile?.getBoundingClientRect() ?? null).then(() => {
        setBusy(false);
      });
      return;
    }
    // Browser Forward into a section (not started from a tile): dissolve from its scene.
    if (zoom && section && isHomePath(prev) && !busyRef.current) {
      zoom.showNow(section.scene);
      void zoom.dissolve();
    }
  }, [pathname, setBusy]);

  // G: style guide (ignored while typing, in dialogs and during the intro).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (e.key !== 'g' && e.key !== 'G') return;
      if (isTypingTarget(e.target) || modalIsOpen() || introIsPlaying()) return;
      if (pathRef.current === '/style-guide') return;
      sound('select');
      router.push('/style-guide');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [router]);

  // Esc: a modal closes first (it handles its own Esc), otherwise go home.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (modalIsOpen() || introIsPlaying()) return;
      if (isTypingTarget(e.target)) {
        (e.target as HTMLElement).blur();
        return;
      }
      const path = pathRef.current;
      if (isHomePath(path) || path === '/login' || path === '/signup') return;
      e.preventDefault();
      goHome();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goHome]);

  const value = useMemo(
    () => ({
      homeFocus,
      setHomeFocus,
      homeScene,
      setHomeScene,
      openSection,
      goHome,
      zoomPhase,
      zoomRef,
      settingsOpen,
      setSettingsOpen,
    }),
    [homeFocus, setHomeFocus, homeScene, openSection, goHome, zoomPhase, settingsOpen],
  );
  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}
