'use client';
import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { sound } from '@/lib/effects';
import { introIsPlaying } from '@/lib/intro';
import { isTypingTarget, modalIsOpen } from '@/lib/keys';
import type { Section } from '@/lib/routes';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { SceneArt } from '@/components/world/scenes';
import { usePrefs } from '@/components/shell/PrefsProvider';
import { useShell } from '@/components/shell/ShellContext';
import { logoutAction } from '@/app/(cinematic)/actions';
import styles from './HomeRow.module.css';

/**
 * Console-style home row. ← → move focus (the row slides), hover focuses, Enter or click opens.
 * The focused tile grows to 1.15×, gets a cyan ring and a one-time shine, its scene animates,
 * and the big scene behind the row crossfades to match.
 */
export function HomeRow({ homePath, sections }: { homePath: string; sections: Section[] }) {
  const shell = useShell();
  const { liteMode, muted, lite, reducedMotion, update } = usePrefs();
  const [focus, setFocus] = useState(() => Math.min(shell.homeFocus(homePath), sections.length - 1));
  const focusRef = useRef(focus);
  const tileRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const firstScroll = useRef(true);
  const current = sections[focus];

  const { setHomeScene, setHomeFocus, openSection } = shell;
  useEffect(() => {
    focusRef.current = focus;
    setHomeScene(sections[focus].scene);
    setHomeFocus(homePath, focus);
  }, [focus, sections, homePath, setHomeScene, setHomeFocus]);

  const move = useCallback(
    (next: number, moveDomFocus: boolean) => {
      const i = Math.max(0, Math.min(sections.length - 1, next));
      if (moveDomFocus) tileRefs.current[i]?.focus({ preventScroll: true });
      if (i === focusRef.current) return;
      focusRef.current = i;
      setFocus(i);
      sound('tick');
    },
    [sections.length],
  );

  const open = useCallback(
    (i: number) => {
      move(i, false);
      openSection(sections[i], tileRefs.current[i]);
    },
    [move, openSection, sections],
  );

  // Keep the focused tile in view: the row slides instead of the page.
  useLayoutEffect(() => {
    const sc = scrollerRef.current;
    const el = tileRefs.current[focus];
    if (!sc || !el) return;
    const pad = parseFloat(getComputedStyle(sc).paddingLeft) || 0;
    const left = el.offsetLeft;
    const right = left + el.offsetWidth;
    let target = sc.scrollLeft;
    if (left - sc.scrollLeft < pad) target = left - pad;
    else if (right - sc.scrollLeft > sc.clientWidth - pad) target = right - sc.clientWidth + pad;
    if (target !== sc.scrollLeft) {
      sc.scrollTo({ left: target, behavior: firstScroll.current || reducedMotion ? 'auto' : 'smooth' });
    }
    firstScroll.current = false;
  }, [focus, reducedMotion]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTypingTarget(e.target) || introIsPlaying() || modalIsOpen()) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        move(focusRef.current + (e.key === 'ArrowRight' ? 1 : -1), true);
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        move(e.key === 'Home' ? 0 : sections.length - 1, true);
      } else if (e.key === 'Enter') {
        // Buttons and other controls keep their own Enter.
        const active = document.activeElement;
        const onTile = tileRefs.current.some((t) => t === active);
        if (active && active !== document.body && !onTile) return;
        e.preventDefault();
        open(focusRef.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move, open, sections.length]);

  const onTileClick = (e: MouseEvent<HTMLAnchorElement>, i: number) => {
    // Let modified clicks (new tab, new window) behave like normal links.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    open(i);
  };

  return (
    <div className={styles.home}>
      <header className={styles.header} key={current.id}>
        <h1 className={styles.title}>{current.title}</h1>
        <p className={styles.desc}>{current.description}</p>
        <button type="button" className={styles.open} onClick={() => open(focus)} onMouseEnter={() => sound('tick')}>
          Open
        </button>
      </header>

      <nav aria-label="Sections" className={styles.row}>
        <div className={styles.scroller} ref={scrollerRef}>
          {sections.map((s, i) => {
            const focused = i === focus;
            return (
              <Link
                key={s.id}
                href={s.href}
                prefetch
                ref={(el) => {
                  tileRefs.current[i] = el;
                }}
                className={[styles.tile, focused ? styles.focused : ''].join(' ')}
                tabIndex={focused ? 0 : -1}
                aria-label={s.title}
                aria-current={focused ? 'true' : undefined}
                data-tile={s.id}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') move(i, false);
                }}
                onFocus={() => move(i, false)}
                onClick={(e) => onTileClick(e, i)}
              >
                <SceneArt id={s.scene} variant="tile" active={focused && !lite} className={styles.art} />
                <span className={styles.caption}>
                  <Icon name={s.icon} size={16} />
                  {s.title}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <div className={styles.quick}>
        <IconButton icon="settings" label="Settings" onClick={() => shell.setSettingsOpen(true)} />
        <IconButton
          icon="gauge"
          label={liteMode ? 'Lite mode is on' : 'Lite mode'}
          pressed={liteMode}
          onClick={() => update({ liteMode: !liteMode })}
        />
        <IconButton
          icon={muted ? 'sound-off' : 'sound-on'}
          label={muted ? 'Sound is off' : 'Sound is on'}
          pressed={!muted}
          onClick={() => update({ muted: !muted })}
        />
        <form action={logoutAction}>
          <IconButton icon="logout" label="Sign out" type="submit" />
        </form>
        <p className={styles.hint}>Arrow keys move, Enter opens</p>
      </div>
    </div>
  );
}
