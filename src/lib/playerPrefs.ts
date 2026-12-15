import type { CardDrawMode } from '@/types/game';

export const AVATAR_EMOJIS = [
  '',
  '😎',
  '🔥',
  '🦊',
  '🐱',
  '🍕',
  '⚡',
  '🎯',
  '🚀',
  '🦄',
  '🎉',
  '👾',
] as const;

export interface SavedPlayerPrefs {
  name: string;
  avatarColor: string;
  avatarEmoji: string;
  muted: boolean;
  streamerMode: boolean;
  drawMode: CardDrawMode;
}

const STORAGE_KEY = 'ojogodoranking_prefs_v1';

const DEFAULT_PREFS: SavedPlayerPrefs = {
  name: '',
  avatarColor: '#F06EAA',
  avatarEmoji: '',
  muted: false,
  streamerMode: false,
  drawMode: 'deck',
};

export function loadPlayerPrefs(): SavedPlayerPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<SavedPlayerPrefs>;
    return {
      name: typeof parsed.name === 'string' ? parsed.name.slice(0, 18) : '',
      avatarColor:
        typeof parsed.avatarColor === 'string'
          ? parsed.avatarColor
          : DEFAULT_PREFS.avatarColor,
      avatarEmoji:
        typeof parsed.avatarEmoji === 'string' ? parsed.avatarEmoji : '',
      muted: Boolean(parsed.muted),
      streamerMode: Boolean(parsed.streamerMode),
      drawMode: parsed.drawMode === 'auto' ? 'auto' : 'deck',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePlayerPrefs(partial: Partial<SavedPlayerPrefs>): void {
  if (typeof window === 'undefined') return;
  try {
    const current = loadPlayerPrefs();
    const next: SavedPlayerPrefs = { ...current, ...partial };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota or private mode errors
  }
}
