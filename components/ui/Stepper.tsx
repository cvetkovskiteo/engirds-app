import { Icon } from './Icon';
import styles from './Stepper.module.css';

export type Step = { id: string; label: string; description?: string };

/** A sequence with one current step (e.g. offer → rule → channels → launch). */
export function Stepper({ steps, current, label = 'Progress' }: { steps: Step[]; current: number; label?: string }) {
  return (
    <ol className={styles.stepper} aria-label={label}>
      {steps.map((s, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo';
        return (
          <li key={s.id} className={[styles.step, styles[state]].join(' ')} aria-current={state === 'current' ? 'step' : undefined}>
            <span className={styles.marker} aria-hidden="true">
              {state === 'done' ? <Icon name="check" size={14} /> : i + 1}
            </span>
            <span className={styles.text}>
              <span className={styles.label}>
                {s.label}
                <span className="visually-hidden">{state === 'done' ? ' (done)' : state === 'current' ? ' (current step)' : ''}</span>
              </span>
              {s.description ? <span className={styles.description}>{s.description}</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
