'use client';
import Link from 'next/link';
import { useActionState, useRef } from 'react';
import { loginAction, signupAction, type AuthState } from '@/app/(cinematic)/actions';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import styles from './AuthScreen.module.css';

export type DemoProfile = { email: string; name: string; role: string };

export function AuthScreen({
  mode,
  next,
  demoProfiles = [],
  demoPassword,
}: {
  mode: 'login' | 'signup';
  next?: string | null;
  demoProfiles?: DemoProfile[];
  demoPassword?: string;
}) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === 'login' ? loginAction : signupAction, {});
  const formRef = useRef<HTMLFormElement>(null);

  function signInAs(profile: DemoProfile) {
    const form = formRef.current;
    if (!form || !demoPassword) return;
    (form.elements.namedItem('email') as HTMLInputElement).value = profile.email;
    (form.elements.namedItem('password') as HTMLInputElement).value = demoPassword;
    form.requestSubmit();
  }

  return (
    <div className={styles.screen}>
      <section className={styles.intro} aria-labelledby="auth-title">
        <p className={styles.wordmark}>Test Market</p>
        <h1 id="auth-title" className={styles.headline}>
          {mode === 'login' ? 'Find out who actually pays.' : 'Set the rule before the result.'}
        </h1>
        <p className={styles.lede}>
          Put one offer in front of a few communities for a week. Lock the success rule first, then let payments decide what you build next.
        </p>
      </section>

      <section className={`glass ${styles.panel}`} aria-label={mode === 'login' ? 'Sign in' : 'Create a founder account'}>
        <h2 className={styles.panelTitle}>{mode === 'login' ? 'Sign in' : 'Create a founder account'}</h2>
        <form ref={formRef} action={action} className={styles.form} noValidate>
          {next ? <input type="hidden" name="next" value={next} /> : null}
          {mode === 'signup' ? (
            <Input
              label="Your name"
              name="name"
              autoComplete="name"
              defaultValue={state.values?.name}
              error={state.fieldErrors?.name}
              required
            />
          ) : null}
          <Input
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            defaultValue={state.values?.email}
            error={state.fieldErrors?.email}
            required
          />
          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            hint={mode === 'signup' ? 'At least 8 characters.' : undefined}
            error={state.fieldErrors?.password}
            required
          />
          {state.error ? (
            <p className={styles.error} role="alert">
              {state.error}
            </p>
          ) : null}
          <Button type="submit" variant="primary" size="lg" loading={pending} className={styles.submit}>
            {mode === 'login' ? 'Sign in' : 'Create account'}
          </Button>
        </form>
        <p className={styles.switch}>
          {mode === 'login' ? (
            <>
              New here? <Link href="/signup">Create a founder account</Link>
            </>
          ) : (
            <>
              Already have an account? <Link href="/login">Sign in</Link>
            </>
          )}
        </p>

        {mode === 'login' && demoProfiles.length ? (
          <div className={styles.demo}>
            <p className="label">Demo profiles</p>
            <ul className={styles.profiles}>
              {demoProfiles.map((p) => (
                <li key={p.email}>
                  <button type="button" className={styles.profile} onClick={() => signInAs(p)} disabled={pending}>
                    <span className={styles.avatar} aria-hidden>
                      {p.name.slice(0, 1)}
                    </span>
                    <span className={styles.profileText}>
                      <span className={styles.profileName}>{p.name}</span>
                      <span className={styles.profileRole}>{p.role}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>
    </div>
  );
}
