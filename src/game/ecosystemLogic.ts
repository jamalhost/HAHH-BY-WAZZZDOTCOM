import type { AdminRole } from '../types/social';
import type { ArcadeGameId, ArcadePlayMode } from '../types/arcade';
import type { PlayroomControllerType, PlayroomGameId } from '../playroom/types/playroom';

// ── 1. Unified Categories (10 requested categories + 'all') ──
export type UnifiedGameCategory =
  | 'party'
  | 'arcade'
  | 'racing'
  | 'strategy'
  | 'puzzle'
  | 'brain'
  | 'casual'
  | 'rhythm'
  | 'family'
  | 'multiplayer';

export const UNIFIED_CATEGORY_LIST: Array<{ id: UnifiedGameCategory | 'all'; label: string; color: string }> = [
  { id: 'all', label: 'Semua', color: '#111827' },
  { id: 'party', label: 'Party', color: '#FF5C8A' },
  { id: 'arcade', label: 'Arcade', color: '#A855F7' },
  { id: 'racing', label: 'Racing', color: '#FACC15' },
  { id: 'strategy', label: 'Strategy', color: '#2563EB' },
  { id: 'puzzle', label: 'Puzzle', color: '#059669' },
  { id: 'brain', label: 'Brain', color: '#0284C7' },
  { id: 'casual', label: 'Casual', color: '#EA580C' },
  { id: 'rhythm', label: 'Rhythm', color: '#DB2777' },
  { id: 'family', label: 'Family', color: '#10B981' },
  { id: 'multiplayer', label: 'Multiplayer', color: '#7C3AED' },
];

export type UnifiedGameEngine = 'arcade' | 'playroom_live' | 'family' | 'coming_soon';
export type UnifiedGameAvailability = 'live' | 'coming_soon' | 'maintenance';

export interface UnifiedGameEntry {
  id: string;
  name: string;
  tagline: string;
  description: string;
  primaryCategory: UnifiedGameCategory;
  categories: UnifiedGameCategory[];
  modes: Array<ArcadePlayMode | 'family'>;
  minPlayers: number;
  maxPlayers: number;
  controllers: PlayroomControllerType[];
  supportsTv: boolean;
  supportsAi: boolean;
  rated: boolean;
  availability: UnifiedGameAvailability;
  engine: UnifiedGameEngine;
  arcadeGameId?: ArcadeGameId;
  playroomGameId?: PlayroomGameId;
  accent: string;
  gradientFrom: string;
  gradientTo: string;
  coverEmoji: string;
  featured?: boolean;
  popular?: boolean;
  isNew?: boolean;
}

// ── 2. QR Code Ecosystem Types & Pure Helpers ──
export type QrTokenKind = 'player' | 'room' | 'match' | 'tv_controller';

export interface QrTokenPayload {
  tokenId: string;
  kind: QrTokenKind;
  targetId: string;
  ownerUid: string;
  displayLabel: string;
  expiresAtMs: number; // 0 = non-expiring (only allowed for revocable player QR)
  revoked: boolean;
  createdAtMs: number;
}

export function generateSecureTokenId(prefix: string, randomBytesHex?: string): string {
  const cleanPrefix = prefix.replace(/[^a-z0-9]/gi, '').slice(0, 6).toLowerCase() || 'qr';
  let rand = randomBytesHex || '';
  if (!rand) {
    const arr = new Uint8Array(9);
    if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
      globalThis.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    rand = Array.from(arr)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `${cleanPrefix}_${rand.slice(0, 18)}`;
}

export function isQrTokenValid(token: Partial<QrTokenPayload> | null | undefined, nowMs = Date.now()): {
  valid: boolean;
  reason?: string;
} {
  if (!token || !token.tokenId || !token.kind || !token.targetId) {
    return { valid: false, reason: 'Kode QR tidak valid atau tidak ditemukan.' };
  }
  if (token.revoked) {
    return { valid: false, reason: 'Kode QR sudah dinonaktifkan atau dibuat ulang.' };
  }
  if (token.kind !== 'player' && (!token.expiresAtMs || token.expiresAtMs <= nowMs)) {
    return { valid: false, reason: 'Kode QR sudah kedaluwarsa. Minta kode baru.' };
  }
  if (token.kind === 'player' && token.expiresAtMs && token.expiresAtMs > 0 && token.expiresAtMs <= nowMs) {
    return { valid: false, reason: 'Kode QR profil sudah kedaluwarsa.' };
  }
  return { valid: true };
}

export function buildQrUrl(origin: string, kind: QrTokenKind, targetId: string, tokenId?: string): string {
  const safeOrigin = origin.replace(/\/$/, '');
  const cleanTarget = encodeURIComponent(targetId.trim().slice(0, 64));
  const cleanToken = tokenId ? encodeURIComponent(tokenId.trim().slice(0, 64)) : '';
  if (kind === 'player') {
    return `${safeOrigin}/profile/${cleanTarget}${cleanToken ? `?qr=${cleanToken}` : ''}`;
  }
  if (kind === 'tv_controller') {
    return `${safeOrigin}/arcade/controller/${cleanTarget}${cleanToken ? `?t=${cleanToken}` : ''}`;
  }
  if (kind === 'match') {
    return `${safeOrigin}/arcade/join?match=${cleanTarget}${cleanToken ? `&t=${cleanToken}` : ''}`;
  }
  return `${safeOrigin}/arcade/join?room=${cleanTarget}${cleanToken ? `&t=${cleanToken}` : ''}`;
}

export function sanitizeQrTarget(raw: string): string {
  return raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
}

// ── 3. Granular Profile Privacy Helpers ──
export type FieldPrivacyLevel = 'public' | 'friends' | 'private';

export interface GranularPrivacySettings {
  avatar: FieldPrivacyLevel;
  bio: FieldPrivacyLevel;
  socialLinks: FieldPrivacyLevel;
  onlineStatus: FieldPrivacyLevel;
  matchHistory: FieldPrivacyLevel;
  stats: FieldPrivacyLevel;
}

export const DEFAULT_GRANULAR_PRIVACY: GranularPrivacySettings = {
  avatar: 'public',
  bio: 'public',
  socialLinks: 'public',
  onlineStatus: 'friends',
  matchHistory: 'public',
  stats: 'public',
};

export function canViewPrivacyField(
  level: FieldPrivacyLevel | undefined,
  viewerRelation: 'self' | 'friend' | 'stranger' | 'admin'
): boolean {
  if (viewerRelation === 'self' || viewerRelation === 'admin') return true;
  const effective: FieldPrivacyLevel = level || 'public';
  if (effective === 'public') return true;
  if (effective === 'friends') return viewerRelation === 'friend';
  return false;
}

export function sanitizeUsernameSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 24);
}

export function validateAvatarUploadMeta(file: { name: string; type: string; size: number }): {
  valid: boolean;
  error?: string;
} {
  const MAX_BYTES = 5 * 1024 * 1024;
  const ALLOWED_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
  const ALLOWED_EXTS = /\.(jpe?g|png|webp)$/i;
  const HAS_EXT = /\.[a-z0-9]{2,5}$/i;

  if (!file || file.size <= 0) {
    return { valid: false, error: 'File gambar kosong atau tidak valid.' };
  }
  if (file.size > MAX_BYTES) {
    return { valid: false, error: 'Ukuran foto maksimal 5 MB.' };
  }
  const mime = (file.type || '').toLowerCase().trim();
  const name = (file.name || '').trim();
  if (mime && !ALLOWED_MIMES.has(mime)) {
    return { valid: false, error: 'Format harus JPG, JPEG, PNG, atau WEBP.' };
  }
  if (HAS_EXT.test(name) && !ALLOWED_EXTS.test(name)) {
    return { valid: false, error: 'Ekstensi file tidak didukung. Gunakan .jpg, .png, atau .webp.' };
  }
  if (!mime && !ALLOWED_EXTS.test(name)) {
    return { valid: false, error: 'Format harus JPG, JPEG, PNG, atau WEBP.' };
  }
  return { valid: true };
}

// ── 4. Unified Inbox Helpers ──
export type InboxCategory = 'notification' | 'admin_message' | 'invite';
export type InboxPriority = 'normal' | 'high' | 'urgent';
export type InboxInviteKind = 'duel' | 'party' | 'family' | 'tournament' | 'room';

export interface InboxItemDoc {
  id: string;
  recipientUid: string; // uid or 'ALL' for global admin broadcasts
  category: InboxCategory;
  title: string;
  body: string;
  senderUid?: string;
  senderName: string;
  senderOfficial?: boolean;
  priority: InboxPriority;
  inviteKind?: InboxInviteKind;
  targetCode?: string;
  targetRoute?: string;
  attachmentUrl?: string;
  expiresAtMs?: number;
  readByUids?: string[];
  deletedByUids?: string[];
  archivedByUids?: string[];
  acceptedByUids?: string[];
  declinedByUids?: string[];
  createdAtMs: number;
}

export function isInboxItemVisible(item: InboxItemDoc, uid: string, archivedView: boolean): boolean {
  if (!uid) return false;
  if (item.recipientUid !== 'ALL' && item.recipientUid !== uid) return false;
  if (item.deletedByUids?.includes(uid)) return false;
  const isArchived = Boolean(item.archivedByUids?.includes(uid));
  return archivedView ? isArchived : !isArchived;
}

export function isInboxItemRead(item: InboxItemDoc, uid: string): boolean {
  return Boolean(uid && item.readByUids?.includes(uid));
}

export function isInviteExpired(item: Pick<InboxItemDoc, 'expiresAtMs'>, nowMs = Date.now()): boolean {
  return Boolean(item.expiresAtMs && item.expiresAtMs > 0 && item.expiresAtMs <= nowMs);
}

export function countUnreadInbox(
  items: InboxItemDoc[],
  uid: string,
  privateChatUnread = 0
): number {
  const itemUnread = items.filter(
    (item) => isInboxItemVisible(item, uid, false) && !isInboxItemRead(item, uid)
  ).length;
  return itemUnread + Math.max(0, privateChatUnread);
}

export function filterInboxItems(
  items: InboxItemDoc[],
  uid: string,
  opts: {
    tab: 'all' | InboxCategory;
    unreadOnly: boolean;
    archived: boolean;
    search: string;
  }
): InboxItemDoc[] {
  const q = opts.search.trim().toLowerCase();
  return items
    .filter((item) => {
      if (!isInboxItemVisible(item, uid, opts.archived)) return false;
      if (opts.tab !== 'all' && item.category !== opts.tab) return false;
      if (opts.unreadOnly && isInboxItemRead(item, uid)) return false;
      if (q) {
        const hay = `${item.title} ${item.body} ${item.senderName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
}

// ── 5. Admin Roles & Granular Permission Matrix (6 requested roles + legacy event_admin) ──
export type ExtendedAdminRole =
  | 'super_admin'
  | 'admin'
  | 'moderator'
  | 'game_manager'
  | 'content_manager'
  | 'support'
  | 'event_admin'
  | 'user';

export type AdminPermission =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'publish'
  | 'moderate'
  | 'manage_users'
  | 'manage_settings';

export const ADMIN_ROLE_LABELS: Record<ExtendedAdminRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  moderator: 'Moderator',
  game_manager: 'Game Manager',
  content_manager: 'Content Manager',
  support: 'Support',
  event_admin: 'Event Admin',
  user: 'Pemain',
};

export const ROLE_PERMISSIONS: Record<ExtendedAdminRole, AdminPermission[]> = {
  super_admin: ['view', 'create', 'edit', 'delete', 'publish', 'moderate', 'manage_users', 'manage_settings'],
  admin: ['view', 'create', 'edit', 'delete', 'publish', 'moderate', 'manage_users'],
  moderator: ['view', 'moderate'],
  game_manager: ['view', 'create', 'edit', 'publish'],
  content_manager: ['view', 'create', 'edit', 'publish'],
  support: ['view'],
  event_admin: ['view', 'create', 'edit', 'publish'],
  user: [],
};

export function hasAdminPermission(
  role: ExtendedAdminRole | AdminRole | undefined,
  perm: AdminPermission
): boolean {
  if (!role) return false;
  const list = ROLE_PERMISSIONS[role as ExtendedAdminRole];
  return Boolean(list && list.includes(perm));
}

export function canAccessAdminDashboard(role: ExtendedAdminRole | AdminRole | undefined): boolean {
  return Boolean(role && role !== 'user');
}

// ── 6. CMS Draft / Version History / Safe Undo Helpers ──
export interface CmsContentDoc {
  heroHeadline: string;
  heroSubtitle: string;
  bannerText: string;
  bannerActive: boolean;
  aboutText: string;
  faqItems: Array<{ q: string; a: string }>;
  tosText: string;
  privacyText: string;
  footerText: string;
  socialInstagram: string;
  socialTiktok: string;
  socialYoutube: string;
  version: number;
  updatedAtMs: number;
  updatedBy: string;
}

export interface CmsVersionSnapshot {
  id: string;
  version: number;
  label: string;
  snapshot: CmsContentDoc;
  savedBy: string;
  savedAtMs: number;
}

export const DEFAULT_CMS_CONTENT: CmsContentDoc = {
  heroHeadline: 'HAH?! THINK. GUESS. WHAT?!',
  heroSubtitle: 'Platform kuis, arcade multiplayer, Smart TV Playroom, dan komunitas Gen Z dalam satu ekosistem.',
  bannerText: 'Soal & fitur terus diperbarui! Maaf jika masih ada bug — laporkan lewat menu Bantuan.',
  bannerActive: true,
  aboutText: 'HAH?! adalah platform hiburan dan permainan kompetitif berbahasa Indonesia untuk bermain Solo, Duel, Party, hingga Smart TV bersama teman & keluarga.',
  faqItems: [
    { q: 'Bagaimana cara bermain di Smart TV?', a: 'Buka menu Arcade → Playroom TV untuk membuat room 16:9, lalu scan QR Code dari smartphone.' },
    { q: 'Apakah bisa bermain tanpa login?', a: 'Bisa! Mode Solo dan beberapa game lokal bisa langsung dimainkan. Login Google untuk menyimpan progres, Inbox, dan peringkat.' },
    { q: 'Bagaimana sistem Leaderboard bekerja?', a: 'Setiap akun hanya menampilkan SATU rekor terbaik per game, mode, dan periode.' },
  ],
  tosText: 'Dilarang mengirim spam, pelecehan, cheat skor, atau konten tidak pantas. Tim moderasi berhak melakukan mute, kick, atau ban.',
  privacyText: 'Data sensitif tidak pernah ditampilkan di profil publik atau QR Code. Kamu bebas mengatur privasi tiap bagian profil di Pengaturan Profil.',
  footerText: 'HAH?! · PLAY TOGETHER. ANYWHERE.',
  socialInstagram: 'https://instagram.com/wazzz.dotcom',
  socialTiktok: '',
  socialYoutube: '',
  version: 1,
  updatedAtMs: 0,
  updatedBy: 'system',
};

export function createNextCmsVersion(
  current: CmsContentDoc,
  draft: Partial<CmsContentDoc>,
  actorEmail: string,
  nowMs = Date.now()
): CmsContentDoc {
  return {
    ...current,
    ...draft,
    heroHeadline: String(draft.heroHeadline ?? current.heroHeadline).trim().slice(0, 120),
    heroSubtitle: String(draft.heroSubtitle ?? current.heroSubtitle).trim().slice(0, 260),
    bannerText: String(draft.bannerText ?? current.bannerText).trim().slice(0, 220),
    aboutText: String(draft.aboutText ?? current.aboutText).trim().slice(0, 1200),
    tosText: String(draft.tosText ?? current.tosText).trim().slice(0, 2000),
    privacyText: String(draft.privacyText ?? current.privacyText).trim().slice(0, 2000),
    footerText: String(draft.footerText ?? current.footerText).trim().slice(0, 120),
    version: (current.version || 0) + 1,
    updatedAtMs: nowMs,
    updatedBy: actorEmail.slice(0, 120),
  };
}

export function canRestoreCmsVersion(snapshot: CmsVersionSnapshot | null | undefined): boolean {
  return Boolean(snapshot && snapshot.snapshot && typeof snapshot.snapshot.heroHeadline === 'string');
}

// ── 7. Anti-Farming XP Guard ──
export function computeGuardedMatchXp(input: {
  matchId: string;
  baseXp: number;
  durationSec: number;
  recentMatchIds: string[];
  dailyXpEarned: number;
  dailyCap?: number;
  doubleXpActive?: boolean;
}): { awardXp: number; skippedReason?: string } {
  const cap = input.dailyCap ?? 5000;
  if (!input.matchId || input.recentMatchIds.includes(input.matchId)) {
    return { awardXp: 0, skippedReason: 'duplicate_match' };
  }
  if (input.durationSec < 5) {
    return { awardXp: 0, skippedReason: 'too_short' };
  }
  const safeBase = Math.max(0, Math.min(400, Math.round(input.baseXp)));
  const multiplied = input.doubleXpActive ? safeBase * 2 : safeBase;
  const remaining = Math.max(0, cap - Math.max(0, input.dailyXpEarned));
  if (remaining <= 0) {
    return { awardXp: 0, skippedReason: 'daily_cap' };
  }
  return { awardXp: Math.min(multiplied, remaining) };
}
