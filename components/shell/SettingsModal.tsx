'use client';
import { logoutAction } from '@/app/(cinematic)/actions';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Toggle } from '@/components/ui/Toggle';
import { usePrefs } from './PrefsProvider';
import { useShell } from './ShellContext';
import styles from './SettingsModal.module.css';

const KEYS: [string, string][] = [
  ['Left and right arrows', 'Move along the home row'],
  ['Enter', 'Open the focused tile'],
  ['Esc', 'Close a dialog, otherwise go home'],
  ['G', 'Style guide'],
  ['F', 'Frame-rate counter'],
];

export function SettingsModal({ signedIn }: { signedIn: boolean }) {
  const { settingsOpen, setSettingsOpen } = useShell();
  const { muted, volume, liteMode, reducedMotion, dataMode, update } = usePrefs();
  return (
    <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Settings" description="Saved to your account on this and every other device.">
      <Toggle checked={!muted} onChange={(on) => update({ muted: !on })} label="Sound" description="Soft interface sounds. Off until you turn them on." />
      <div className={styles.volume}>
        <label htmlFor="tm-volume" className={styles.label}>
          Volume
        </label>
        <input
          id="tm-volume"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          disabled={muted}
          onChange={(e) => update({ volume: Number(e.target.value) })}
          className={styles.range}
        />
        <span className={`${styles.value} tabular`}>{Math.round(volume * 100)}%</span>
      </div>
      <Toggle
        checked={liteMode || reducedMotion}
        disabled={reducedMotion}
        onChange={(on) => update({ liteMode: on })}
        label="Lite mode"
        description={
          reducedMotion
            ? 'On, because your system asks for reduced motion.'
            : 'Fewer effects and no blur. Use it on older laptops or to save battery.'
        }
      />
      <Toggle
        checked={dataMode === 'DEMO'}
        onChange={(on) => update({ dataMode: on ? 'DEMO' : 'LIVE' })}
        label="Demo numbers"
        description="Fill empty screens with a sample experiment. Turn off to see only your own data."
      />
      <div>
        <p className={styles.label}>Keyboard</p>
        <dl className={styles.keys}>
          {KEYS.map(([k, v]) => (
            <div key={k} className={styles.keyRow}>
              <dt>
                <kbd className={styles.kbd}>{k}</kbd>
              </dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      {signedIn ? (
        <form action={logoutAction} className={styles.signout}>
          <Button type="submit" icon="logout" size="sm">
            Sign out
          </Button>
        </form>
      ) : null}
    </Modal>
  );
}
