'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_PREFERENCES, PREFS_STORAGE_KEY, type Preferences } from '@/lib/prefs';
import { savePreferencesAction } from '@/app/(cinematic)/actions';
import { soundEngine } from '@/lib/sound';

type PrefsValue = Preferences & {
  /** True when the OS asks for reduced motion. Turns Lite mode on automatically. */
  reducedMotion: boolean;
  /** Lite mode as applied: the user's choice or reduced motion. */
  lite: boolean;
  update: (patch: Partial<Preferences>) => void;
};

const PrefsContext = createContext<PrefsValue | null>(null);

export function usePrefs(): PrefsValue {
  const v = useContext(PrefsContext);
  if (!v) throw new Error('usePrefs must be used inside <PrefsProvider>');
  return v;
}

/** Optional variant for components that also render outside the cinematic shell. */
export function usePrefsOptional(): PrefsValue | null {
  return useContext(PrefsContext);
}

export function PrefsProvider({ initial, signedIn, children }: { initial: Preferences | null; signedIn: boolean; children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(initial ?? DEFAULT_PREFERENCES);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Signed-out visitors keep their settings in localStorage only.
  useEffect(() => {
    if (signedIn) {
      try {
        localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(initial ?? DEFAULT_PREFERENCES));
      } catch {}
      return;
    }
    try {
      const raw = localStorage.getItem(PREFS_STORAGE_KEY);
      if (raw) setPrefs((p) => ({ ...p, ...JSON.parse(raw), activeView: null }));
    } catch {}
  }, [signedIn, initial]);

  // Server prefs change after sign-in / sign-out (layout re-render).
  useEffect(() => {
    if (initial) setPrefs(initial);
  }, [initial]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // The AudioContext is created on the first pointer, key or touch gesture.
  useEffect(() => {
    soundEngine.installUnlock();
  }, []);

  useEffect(() => {
    soundEngine.setMuted(prefs.muted);
    soundEngine.setVolume(prefs.volume);
  }, [prefs.muted, prefs.volume]);

  const update = useCallback(
    (patch: Partial<Preferences>) => {
      setPrefs((p) => {
        const next = { ...p, ...patch };
        try {
          localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
      if (signedIn) void savePreferencesAction(patch).catch(() => undefined);
    },
    [signedIn],
  );

  const value = useMemo<PrefsValue>(
    () => ({ ...prefs, reducedMotion, lite: prefs.liteMode || reducedMotion, update }),
    [prefs, reducedMotion, update],
  );
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}
