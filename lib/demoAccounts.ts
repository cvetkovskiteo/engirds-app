/** Demo profiles shown only when a local-only password is configured. */
export const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? '';

export const demoProfiles = [
  { email: 'mila@demo.test', name: 'Mila', role: 'Founder' },
  { email: 'jonas@demo.test', name: 'Jonas', role: 'Partner' },
  { email: 'alex@demo.test', name: 'Alex', role: 'Founder + partner' },
  { email: 'admin@demo.test', name: 'Admin', role: 'Admin' },
];

export function showDemoLogins(): boolean {
  return Boolean(DEMO_PASSWORD) && process.env.SHOW_DEMO_LOGINS !== 'false';
}
