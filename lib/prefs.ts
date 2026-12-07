/** Interface preferences shared by the server (stored per user) and the client (localStorage). */
export type DataMode = 'DEMO' | 'LIVE';
export type ViewRole = 'FOUNDER' | 'PARTNER' | 'ADMIN';

export type Preferences = {
  muted: boolean;
  volume: number;
  liteMode: boolean;
  dataMode: DataMode;
  activeView: ViewRole | null;
};

export const DEFAULT_PREFERENCES: Preferences = {
  muted: true,
  volume: 0.15,
  liteMode: false,
  dataMode: 'DEMO',
  activeView: null,
};

export const PREFS_STORAGE_KEY = 'tm-prefs';
