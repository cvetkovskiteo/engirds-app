import { db } from '@/lib/db';
import type { Preferences } from '@/lib/prefs';

export type { Preferences } from '@/lib/prefs';

export async function getPreferences(userId: string): Promise<Preferences> {
  const p = await db.userPreference.upsert({ where: { userId }, update: {}, create: { userId } });
  return { muted: p.muted, volume: p.volume, liteMode: p.liteMode, dataMode: p.dataMode, activeView: p.activeView };
}

export async function updatePreferences(userId: string, patch: Partial<Preferences>): Promise<Preferences> {
  const data: Partial<Preferences> = {};
  if (typeof patch.muted === 'boolean') data.muted = patch.muted;
  if (typeof patch.volume === 'number' && Number.isFinite(patch.volume)) data.volume = Math.min(1, Math.max(0, patch.volume));
  if (typeof patch.liteMode === 'boolean') data.liteMode = patch.liteMode;
  if (patch.dataMode === 'DEMO' || patch.dataMode === 'LIVE') data.dataMode = patch.dataMode;
  if (patch.activeView === 'FOUNDER' || patch.activeView === 'PARTNER' || patch.activeView === null) data.activeView = patch.activeView;
  const p = await db.userPreference.upsert({ where: { userId }, update: data, create: { userId, ...data } });
  return { muted: p.muted, volume: p.volume, liteMode: p.liteMode, dataMode: p.dataMode, activeView: p.activeView };
}
