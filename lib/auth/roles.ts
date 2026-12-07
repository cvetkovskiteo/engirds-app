export const ROLES = ['FOUNDER', 'PARTNER', 'ADMIN'] as const;
export type AppRole = (typeof ROLES)[number];

/** The home screen for a set of roles: founders first, then partners, then admins. */
export function homeFor(roles: readonly AppRole[], preferred?: AppRole | null): string {
  if (preferred && roles.includes(preferred)) return homeForRole(preferred);
  if (roles.includes('FOUNDER')) return '/home';
  if (roles.includes('PARTNER')) return '/partner';
  if (roles.includes('ADMIN')) return '/admin';
  return '/login';
}

export function homeForRole(role: AppRole): string {
  return role === 'FOUNDER' ? '/home' : role === 'PARTNER' ? '/partner' : '/admin';
}

/** Only allow same-site relative redirects after login (no open redirects). */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next) return null;
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return null;
  if (next.startsWith('/login') || next.startsWith('/signup')) return null;
  return next;
}

/** Which role a path needs, or null if it is open. */
export function roleForPath(pathname: string): AppRole | null {
  const is = (p: string) => pathname === p || pathname.startsWith(`${p}/`);
  if (is('/home') || is('/app')) return 'FOUNDER';
  if (is('/partner')) return 'PARTNER';
  if (is('/admin')) return 'ADMIN';
  return null;
}
