import type { Settings } from '../types';
import { kv } from './db';

export const DEFAULT_SETTINGS: Settings = { currentUserId: null, testRole: null, notation: 'americana', coroSize: 2 };

export const settingsService = {
  get: async () => ({ ...DEFAULT_SETTINGS, ...(await kv.get<Partial<Settings>>('settings', {})) }),
  save: (s: Settings) => kv.set('settings', s),
};
