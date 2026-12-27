import { PlayerProgress } from '../types';
import { generateFriendCode } from './engine';

const PROGRESS_KEY = 'hah_player_progress_v1';
const SETTINGS_KEY = 'hah_settings_v1';
const THEME_KEY = 'hah_theme';
const LOCAL_LEADERBOARD_KEY = 'hah_local_leaderboard_v1';

export interface AppSettings {
  theme: 'light' | 'dark';
  soundEnabled: boolean;
  musicEnabled: boolean;
  animationsEnabled: boolean;
  vibrationEnabled: boolean;
  language: 'id' | 'en';
  dailyReminder: boolean;
  uiStyle?: 'classic' | 'modern';
  tvLayout?: boolean;
  textScale?: 'normal' | 'large' | 'tv';
  highContrast?: boolean;
  reducedMotion?: boolean;
  musicTrack?: 'chill' | 'arcade' | 'lofi' | 'focus' | 'energic' | 'custom';
  musicVolume?: number;
  customMusicName?: string;
}

export interface LocalScoreRow {
  id: string;
  displayName: string;
  avatarId: string;
  mode: 'solo' | 'daily' | 'survival' | 'trap' | 'speed' | 'mix' | 'world' | 'practice';
  score: number;
  correctCount: number;
  totalQuestions: number;
  maxCombo: number;
  durationSec: number;
  dailyKey?: string;
  playedAt: string;
}

export function createDefaultProgress(): PlayerProgress {
  return {
    displayName: 'Pemain Tamu',
    avatarId: 'petir',
    friendCode: generateFriendCode(),
    xp: 0,
    bestScore: 0,
    bestByMode: {
      solo: 0,
      daily: 0,
      survival: 0,
      trap: 0,
      speed: 0,
      mix: 0,
      world: 0,
      practice: 0,
    },
    gamesPlayed: 0,
    totalCorrect: 0,
    totalAnswered: 0,
    bestCombo: 0,
    dailyStreak: 0,
    lastDailyKey: null,
    lastDailyScore: null,
    unlockedAchievements: [],
    categoriesPlayed: [],
    bookmarkedIds: [],
    recentQuestionIds: [],
    dailyHistory: [],
    history: [],
    pendingSyncEntries: [],
    tutorialSeen: false,
  };
}

export function loadProgress(): PlayerProgress {
  if (typeof window === 'undefined') return createDefaultProgress();
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const base = createDefaultProgress();
    return {
      ...base,
      ...parsed,
      bestByMode: {
        ...base.bestByMode,
        ...(parsed.bestByMode || {}),
      },
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
      categoriesPlayed: Array.isArray(parsed.categoriesPlayed) ? parsed.categoriesPlayed : [],
      bookmarkedIds: Array.isArray(parsed.bookmarkedIds) ? parsed.bookmarkedIds.slice(0, 200) : [],
      recentQuestionIds: Array.isArray(parsed.recentQuestionIds) ? parsed.recentQuestionIds.slice(-120) : [],
      dailyHistory: Array.isArray(parsed.dailyHistory) ? parsed.dailyHistory.slice(0, 30) : [],
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 40) : [],
      pendingSyncEntries: Array.isArray(parsed.pendingSyncEntries)
        ? parsed.pendingSyncEntries.slice(0, 20)
        : [],
      tutorialSeen: Boolean(parsed.tutorialSeen),
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearProgress(): PlayerProgress {
  const fresh = createDefaultProgress();
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(PROGRESS_KEY);
      window.localStorage.removeItem(LOCAL_LEADERBOARD_KEY);
    } catch {
      // Ignore
    }
  }
  return fresh;
}

export function loadSettings(): AppSettings {
  const defaults: AppSettings = {
    theme: 'light',
    soundEnabled: true,
    musicEnabled: false,
    animationsEnabled: true,
    vibrationEnabled: true,
    language: 'id',
    dailyReminder: false,
    uiStyle: 'classic',
    tvLayout: false,
    textScale: 'normal',
    highContrast: false,
    reducedMotion: false,
    musicTrack: 'chill',
    musicVolume: 65,
    customMusicName: '',
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const savedTheme = window.localStorage.getItem(THEME_KEY);
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    const prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const defaultTheme: 'light' | 'dark' =
      savedTheme === 'dark' || savedTheme === 'light'
        ? savedTheme
        : prefersDark
          ? 'dark'
          : 'light';

    if (!raw) {
      return { ...defaults, theme: defaultTheme };
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : defaultTheme,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : false,
      animationsEnabled:
        typeof parsed.animationsEnabled === 'boolean' ? parsed.animationsEnabled : true,
      vibrationEnabled:
        typeof parsed.vibrationEnabled === 'boolean' ? parsed.vibrationEnabled : true,
      language: parsed.language === 'en' ? 'en' : 'id',
      dailyReminder: Boolean(parsed.dailyReminder),
      uiStyle: parsed.uiStyle === 'modern' ? 'modern' : 'classic',
      tvLayout: Boolean(parsed.tvLayout),
      textScale: parsed.textScale === 'large' || parsed.textScale === 'tv' ? parsed.textScale : 'normal',
      highContrast: Boolean(parsed.highContrast),
      reducedMotion: Boolean(parsed.reducedMotion),
      musicTrack:
        parsed.musicTrack === 'arcade' ||
        parsed.musicTrack === 'lofi' ||
        parsed.musicTrack === 'focus' ||
        parsed.musicTrack === 'energic' ||
        parsed.musicTrack === 'custom'
          ? parsed.musicTrack
          : 'chill',
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? Math.max(0, Math.min(100, Math.round(parsed.musicVolume)))
          : 65,
      customMusicName: typeof parsed.customMusicName === 'string' ? parsed.customMusicName.slice(0, 80) : '',
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: AppSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    window.localStorage.setItem(THEME_KEY, settings.theme);
  } catch {
    // Ignore
  }
}

export function applyThemeToDom(theme: 'light' | 'dark'): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

export function applyDisplayPrefsToDom(settings: AppSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.uiStyle = settings.uiStyle === 'modern' ? 'modern' : 'classic';
  root.dataset.tvLayout = settings.tvLayout ? 'clean' : 'off';
  root.dataset.textScale =
    settings.textScale === 'large' || settings.textScale === 'tv' ? settings.textScale : 'normal';
  root.dataset.contrast = settings.highContrast ? 'high' : 'normal';
  root.dataset.reducedMotion = settings.reducedMotion ? 'true' : 'false';
}

export function loadLocalLeaderboard(): LocalScoreRow[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 80) : [];
  } catch {
    return [];
  }
}

export function addLocalLeaderboardRow(row: LocalScoreRow): LocalScoreRow[] {
  const existing = loadLocalLeaderboard();
  const keyOf = (r: LocalScoreRow) =>
    `${(r.displayName || 'pemain').trim().toLowerCase()}__${r.mode}__${r.mode === 'daily' ? r.dailyKey || '' : 'all'}`;

  const map = new Map<string, LocalScoreRow>();
  for (const r of [...existing, row]) {
    const k = keyOf(r);
    const prev = map.get(k);
    if (
      !prev ||
      r.score > prev.score ||
      (r.score === prev.score && Date.parse(r.playedAt) < Date.parse(prev.playedAt))
    ) {
      map.set(k, r);
    }
  }

  const next = Array.from(map.values())
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return Date.parse(a.playedAt) - Date.parse(b.playedAt);
    })
    .slice(0, 80);

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}
