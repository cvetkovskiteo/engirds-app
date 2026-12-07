import type { IconName } from '@/components/ui/Icon';

export type SceneId = 'skyline' | 'street' | 'beach' | 'tower' | 'ocean' | 'streak';
export type WorldMode = 'sunset' | 'night';

export type Section = {
  id: string;
  title: string;
  href: string;
  scene: SceneId;
  icon: IconName;
  description: string;
  /** Other paths that belong to this section (zoom target, backdrop, Esc goes home). */
  aliases?: string[];
};

/** Founder home row, in order. */
export const founderSections: Section[] = [
  { id: 'command', title: 'Command Center', href: '/app', scene: 'skyline', icon: 'radar', description: 'Your live experiment at a glance: visitors, buyers and what each buyer cost.' },
  { id: 'offers', title: 'Offers', href: '/app/offers', scene: 'street', icon: 'store', description: 'Describe each product once. Every channel, page and checkout uses it.' },
  { id: 'launch', title: 'Launch', href: '/app/start', scene: 'beach', icon: 'flag', description: 'Add an idea, choose where to test it and set a clear target.', aliases: ['/app/experiments', '/app/tests'] },
  { id: 'channels', title: 'Channels', href: '/app/channels', scene: 'tower', icon: 'broadcast', description: 'Newsletters, groups and feeds where your offer gets seen, with their fees.' },
  { id: 'reports', title: 'Reports', href: '/app/reports', scene: 'ocean', icon: 'report', description: 'Who paid, through which channel, and the cost of each buyer.' },
  { id: 'strategy', title: 'Strategy Lab', href: '/app/strategy', scene: 'streak', icon: 'compass', description: 'Six strategy tools. Each one ends in an experiment you can run.' },
];

/** Partner home row, in order. */
export const partnerSections: Section[] = [
  { id: 'requests', title: 'Requests', href: '/partner/requests', scene: 'street', icon: 'inbox', description: 'Placement requests from founders, waiting for your answer.' },
  { id: 'published', title: 'Published', href: '/partner/published', scene: 'tower', icon: 'send', description: 'Placements you have run, with dates and references.' },
  { id: 'results', title: 'Results', href: '/partner/results', scene: 'ocean', icon: 'chart-bar', description: 'How your placements performed, as totals only.' },
];

export const HOME_PATHS = ['/home', '/partner'] as const;

export function isHomePath(pathname: string): boolean {
  return pathname === '/home' || pathname === '/partner';
}

/** The section (tile) a path belongs to, or null for home rows and other pages. */
export function sectionForPath(pathname: string): Section | null {
  if (pathname === '/app') return founderSections[0];
  const all = [...founderSections.slice(1), ...partnerSections];
  const under = (base: string) => pathname === base || pathname.startsWith(`${base}/`);
  return all.find((s) => under(s.href) || (s.aliases ?? []).some(under)) ?? null;
}

/** Which home row a section returns to. */
export function homeRowForPath(pathname: string): string | null {
  if (pathname === '/app' || pathname.startsWith('/app/')) return '/home';
  if (pathname.startsWith('/partner/')) return '/partner';
  return null;
}

export function sectionsForHome(homePath: string): Section[] {
  return homePath === '/partner' ? partnerSections : founderSections;
}

/** SUNSET on home rows, auth pages and the Command Center; NEON NIGHT everywhere else. */
export function modeForPath(pathname: string): WorldMode {
  if (['/', '/login', '/signup', '/home', '/partner', '/app'].includes(pathname)) return 'sunset';
  return 'night';
}
