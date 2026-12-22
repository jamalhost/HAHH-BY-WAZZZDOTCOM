export type LockStatus = 'open' | 'maintenance' | 'closed';

export interface FeatureLockConfig {
  status: LockStatus;
  message: string;
}

export interface AdminControlSettingsDoc {
  website: {
    status: 'open' | 'maintenance';
    message: string;
  };
  pages: Record<string, FeatureLockConfig>;
  modes: Record<string, FeatureLockConfig>;
  arcadeGames: Record<string, FeatureLockConfig>;
  playroomGames: Record<string, FeatureLockConfig>;
  updatedBy?: string;
  updatedAtMs: number;
}

export interface BannedUserDoc {
  uid: string;
  displayName: string;
  reason: string;
  permanent: boolean;
  expiresAtMs: number; // 0 when permanent
  bannedBy: string;
  createdAt?: unknown;
}

export interface KickedUserDoc {
  uid: string;
  displayName: string;
  reason: string;
  kickedBy: string;
  kickedAtMs: number;
  createdAt?: unknown;
}

export type TitleIconKey =
  | 'crown'
  | 'shield'
  | 'star'
  | 'flame'
  | 'zap'
  | 'sparkles'
  | 'trophy'
  | 'none';

export interface UserTitleDoc {
  uid: string;
  title: string;
  color: string;
  bgColor: string;
  icon: TitleIconKey;
  visible: boolean;
  updatedBy: string;
  updatedAtMs: number;
}

export const CONTROLLABLE_PAGES: Array<{ id: string; label: string }> = [
  { id: 'modes', label: 'Halaman Mode Kuis' },
  { id: 'world', label: 'World Challenge' },
  { id: 'multiplayer', label: 'Multiplayer Duel / Party' },
  { id: 'family', label: 'Mode Keluarga TV' },
  { id: 'arcade', label: 'HAH?! Arcade' },
  { id: 'playroom', label: 'HAH?! Playroom (TV + HP)' },
  { id: 'tv', label: 'HAH?! TV Live' },
  { id: 'watch', label: 'Watch / Penonton Room' },
  { id: 'leaderboard', label: 'Leaderboard' },
  { id: 'community', label: 'Komunitas & Chat' },
  { id: 'messages', label: 'Pesan Pribadi (DM)' },
  { id: 'tournaments', label: 'Turnamen' },
  { id: 'friends', label: 'Teman' },
  { id: 'bookmarks', label: 'Soal Tersimpan' },
];

export const CONTROLLABLE_MODES: Array<{ id: string; label: string }> = [
  { id: 'solo', label: 'Solo Quiz' },
  { id: 'daily', label: 'Daily Challenge' },
  { id: 'survival', label: 'Survival' },
  { id: 'trap', label: 'Mode Jebakan' },
  { id: 'speed', label: 'Speed Quiz' },
  { id: 'mix', label: 'Campuran (Mix)' },
  { id: 'practice', label: 'Latihan Santai' },
  { id: 'world', label: 'World Challenge' },
  { id: 'duel', label: 'Duel 1v1' },
  { id: 'party', label: 'Room Party' },
  { id: 'family', label: 'Mode Keluarga TV' },
];

export const DEFAULT_CONTROL_SETTINGS: AdminControlSettingsDoc = {
  website: {
    status: 'open',
    message: 'Website HAH?! sedang dalam pemeliharaan sebentar. Silakan coba lagi beberapa saat lagi!',
  },
  pages: {},
  modes: {},
  arcadeGames: {},
  playroomGames: {},
  updatedAtMs: 0,
};

export const TITLE_PRESETS: Array<{
  label: string;
  title: string;
  color: string;
  bgColor: string;
  icon: TitleIconKey;
}> = [
  { label: 'Founder', title: 'FOUNDER', color: '#111827', bgColor: '#FACC15', icon: 'crown' },
  { label: 'Admin', title: 'ADMIN', color: '#FFFFFF', bgColor: '#DC2626', icon: 'shield' },
  { label: 'Moderator', title: 'MOD', color: '#FFFFFF', bgColor: '#2563EB', icon: 'shield' },
  { label: 'VIP', title: 'VIP', color: '#FFFFFF', bgColor: '#A855F7', icon: 'sparkles' },
  { label: 'Pro Player', title: 'PRO', color: '#FFFFFF', bgColor: '#059669', icon: 'trophy' },
  { label: 'Sultan Kuis', title: 'SULTAN', color: '#111827', bgColor: '#FB923C', icon: 'flame' },
  { label: 'Top Rank', title: 'CHAMPION', color: '#FFFFFF', bgColor: '#DB2777', icon: 'star' },
  { label: 'OG Player', title: 'OG', color: '#FFFFFF', bgColor: '#0F172A', icon: 'zap' },
];

export function isLockBlocking(cfg?: FeatureLockConfig | null): boolean {
  return Boolean(cfg && cfg.status !== 'open');
}

export function isBanCurrentlyActive(ban?: BannedUserDoc | null, nowMs = Date.now()): boolean {
  if (!ban) return false;
  if (ban.permanent) return true;
  return ban.expiresAtMs > nowMs;
}
