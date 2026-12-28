import { CategoryId, Difficulty, PlayerHistoryEntry, Question } from '../types';
import {
  CosmeticItem,
  CosmeticSlot,
  CosmeticWallet,
  getAllCosmetics,
} from './upgradeStore';

// ---------------------------------------------------------------------------
// DAILY SPIN WHEEL (Koin)
// ---------------------------------------------------------------------------
export interface SpinSegment {
  id: string;
  label: string;
  coins: number;
  color: string;
  textColor: string;
  weight: number;
  isJackpot?: boolean;
}

export const DAILY_SPIN_SEGMENTS: SpinSegment[] = [
  { id: 's25', label: '25', coins: 25, color: '#334155', textColor: '#FFFFFF', weight: 22 },
  { id: 's50', label: '50', coins: 50, color: '#2563EB', textColor: '#FFFFFF', weight: 22 },
  { id: 's75', label: '75', coins: 75, color: '#0EA5E9', textColor: '#FFFFFF', weight: 18 },
  { id: 's100', label: '100', coins: 100, color: '#10B981', textColor: '#052E16', weight: 14 },
  { id: 's150', label: '150', coins: 150, color: '#A855F7', textColor: '#FFFFFF', weight: 10 },
  { id: 's200', label: '200', coins: 200, color: '#EC4899', textColor: '#FFFFFF', weight: 7 },
  { id: 's300', label: '300', coins: 300, color: '#F97316', textColor: '#FFFFFF', weight: 5 },
  { id: 's500', label: '500 ★', coins: 500, color: '#FACC15', textColor: '#111827', weight: 2, isJackpot: true },
];

export interface DailySpinState {
  lastSpinDateKey: string | null;
  totalSpins: number;
  totalCoinsWon: number;
  lastRewardCoins: number;
  lastSpinAtMs: number;
}

const DAILY_SPIN_KEY = 'hah_daily_spin_v1';

export function loadDailySpinState(): DailySpinState {
  const empty: DailySpinState = {
    lastSpinDateKey: null,
    totalSpins: 0,
    totalCoinsWon: 0,
    lastRewardCoins: 0,
    lastSpinAtMs: 0,
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(DAILY_SPIN_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<DailySpinState>;
    return {
      lastSpinDateKey: typeof parsed.lastSpinDateKey === 'string' ? parsed.lastSpinDateKey : null,
      totalSpins: typeof parsed.totalSpins === 'number' ? Math.max(0, Math.floor(parsed.totalSpins)) : 0,
      totalCoinsWon: typeof parsed.totalCoinsWon === 'number' ? Math.max(0, Math.floor(parsed.totalCoinsWon)) : 0,
      lastRewardCoins: typeof parsed.lastRewardCoins === 'number' ? Math.max(0, Math.floor(parsed.lastRewardCoins)) : 0,
      lastSpinAtMs: typeof parsed.lastSpinAtMs === 'number' ? parsed.lastSpinAtMs : 0,
    };
  } catch {
    return empty;
  }
}

export function saveDailySpinState(state: DailySpinState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DAILY_SPIN_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function canSpinToday(state: DailySpinState, todayKey: string): boolean {
  return state.lastSpinDateKey !== todayKey;
}

export function pickSpinSegment(randomFn: () => number = Math.random): {
  index: number;
  segment: SpinSegment;
} {
  const totalWeight = DAILY_SPIN_SEGMENTS.reduce((sum, s) => sum + s.weight, 0);
  const r = Math.max(0, Math.min(0.999999, randomFn())) * totalWeight;
  let acc = 0;
  for (let i = 0; i < DAILY_SPIN_SEGMENTS.length; i++) {
    acc += DAILY_SPIN_SEGMENTS[i].weight;
    if (r < acc) return { index: i, segment: DAILY_SPIN_SEGMENTS[i] };
  }
  return { index: 0, segment: DAILY_SPIN_SEGMENTS[0] };
}

export function applyDailySpinResult(
  state: DailySpinState,
  wallet: CosmeticWallet,
  segment: SpinSegment,
  todayKey: string,
  nowMs: number = Date.now()
): { nextState: DailySpinState; nextWallet: CosmeticWallet } {
  const nextState: DailySpinState = {
    lastSpinDateKey: todayKey,
    totalSpins: state.totalSpins + 1,
    totalCoinsWon: state.totalCoinsWon + segment.coins,
    lastRewardCoins: segment.coins,
    lastSpinAtMs: nowMs,
  };
  const nextWallet: CosmeticWallet = {
    ...wallet,
    coins: Math.min(1_000_000, wallet.coins + segment.coins),
  };
  return { nextState, nextWallet };
}

// ---------------------------------------------------------------------------
// #2 MYSTERY BOX / GACHA KOSMETIK
// ---------------------------------------------------------------------------
export type MysteryBoxTierId = 'silver' | 'gold' | 'mythic';
export type CosmeticRarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';

export interface MysteryBoxTier {
  id: MysteryBoxTierId;
  name: string;
  price: number;
  tagline: string;
  gradientClass: string;
  accentHex: string;
  guaranteedAnimated: boolean;
  rarityWeights: Record<CosmeticRarity, number>;
}

export const MYSTERY_BOX_TIERS: MysteryBoxTier[] = [
  {
    id: 'silver',
    name: 'Peti Perak',
    price: 180,
    tagline: 'Peluang kosmetik Rare & Epic dengan harga hemat.',
    gradientClass: 'from-slate-600 via-slate-500 to-slate-700',
    accentHex: '#94A3B8',
    guaranteedAnimated: false,
    rarityWeights: { COMMON: 50, RARE: 32, EPIC: 15, LEGENDARY: 3 },
  },
  {
    id: 'gold',
    name: 'Peti Emas',
    price: 380,
    tagline: 'Peluang tinggi item beranimasi & koleksi Epic!',
    gradientClass: 'from-amber-500 via-yellow-400 to-orange-500',
    accentHex: '#FACC15',
    guaranteedAnimated: false,
    rarityWeights: { COMMON: 15, RARE: 38, EPIC: 33, LEGENDARY: 14 },
  },
  {
    id: 'mythic',
    name: 'Peti Mythic',
    price: 650,
    tagline: 'Dijamin item beranimasi Epic atau Legendary!',
    gradientClass: 'from-fuchsia-600 via-purple-600 to-cyan-500',
    accentHex: '#C084FC',
    guaranteedAnimated: true,
    rarityWeights: { COMMON: 0, RARE: 15, EPIC: 50, LEGENDARY: 35 },
  },
];

export function getCosmeticRarity(item: CosmeticItem): CosmeticRarity {
  if (item.price >= 750) return 'LEGENDARY';
  if (item.isAnimated || item.price >= 450) return 'EPIC';
  if (item.price >= 240) return 'RARE';
  return 'COMMON';
}

export interface GachaOpenResult {
  ok: boolean;
  reason?: string;
  item?: CosmeticItem;
  rarity?: CosmeticRarity;
  isDuplicate?: boolean;
  refundCoins?: number;
  wallet: CosmeticWallet;
}

export function openMysteryBox(
  wallet: CosmeticWallet,
  tierId: MysteryBoxTierId,
  adminCosmetics: CosmeticItem[] = [],
  randomFn: () => number = Math.random
): GachaOpenResult {
  const tier = MYSTERY_BOX_TIERS.find((t) => t.id === tierId);
  if (!tier) return { ok: false, reason: 'Peti tidak ditemukan.', wallet };
  if (wallet.coins < tier.price) {
    return { ok: false, reason: `Koin belum cukup (butuh ${tier.price} koin).`, wallet };
  }

  const all = getAllCosmetics(adminCosmetics).filter((c) => c.price > 0);
  const candidates = tier.guaranteedAnimated ? all.filter((c) => Boolean(c.isAnimated)) : all;
  const pool = candidates.length > 0 ? candidates : all;
  if (pool.length === 0) return { ok: false, reason: 'Stok kosmetik kosong.', wallet };

  const byRarity: Record<CosmeticRarity, CosmeticItem[]> = {
    COMMON: [],
    RARE: [],
    EPIC: [],
    LEGENDARY: [],
  };
  for (const item of pool) byRarity[getCosmeticRarity(item)].push(item);

  const weights: Array<[CosmeticRarity, number]> = (
    ['COMMON', 'RARE', 'EPIC', 'LEGENDARY'] as CosmeticRarity[]
  )
    .filter((r) => byRarity[r].length > 0 && tier.rarityWeights[r] > 0)
    .map((r) => [r, tier.rarityWeights[r]]);

  const sumW = weights.reduce((s, [, w]) => s + w, 0);
  let pickRarity: CosmeticRarity = weights[0]?.[0] || 'RARE';
  if (sumW > 0) {
    let roll = Math.max(0, Math.min(0.999999, randomFn())) * sumW;
    for (const [r, w] of weights) {
      if (roll < w) {
        pickRarity = r;
        break;
      }
      roll -= w;
    }
  }

  const rarityPool = byRarity[pickRarity].length > 0 ? byRarity[pickRarity] : pool;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, randomFn())) * rarityPool.length);
  const wonItem = rarityPool[idx];
  const isDuplicate = wallet.ownedIds.includes(wonItem.id);
  const refundCoins = isDuplicate ? Math.max(40, Math.round(tier.price * 0.45)) : 0;

  const nextWallet: CosmeticWallet = {
    ...wallet,
    coins: Math.min(1_000_000, wallet.coins - tier.price + refundCoins),
    ownedIds: isDuplicate ? wallet.ownedIds : [...wallet.ownedIds, wonItem.id],
  };

  return {
    ok: true,
    item: wonItem,
    rarity: getCosmeticRarity(wonItem),
    isDuplicate,
    refundCoins,
    wallet: nextWallet,
  };
}

// ---------------------------------------------------------------------------
// #6 EFEK NAMA BERANIMASI, ENTRANCE EFFECT, & GELAR KUSTOM
// ---------------------------------------------------------------------------
export interface NameStyleDef {
  id: string;
  name: string;
  price: number;
  className: string;
  previewColor: string;
  isAnimated?: boolean;
}

export const NAME_STYLES: NameStyleDef[] = [
  { id: 'name_default', name: 'Normal', price: 0, className: '', previewColor: '#64748B' },
  { id: 'name_gold_shine', name: 'Emas Kilau', price: 320, className: 'cos-name-gold', previewColor: '#FACC15', isAnimated: true },
  { id: 'name_rgb', name: 'Pelangi RGB', price: 480, className: 'cos-name-rgb', previewColor: '#EC4899', isAnimated: true },
  { id: 'name_cyber', name: 'Cyber Cyan', price: 360, className: 'cos-name-cyber', previewColor: '#06B6D4', isAnimated: true },
  { id: 'name_violet', name: 'Neon Violet', price: 390, className: 'cos-name-violet', previewColor: '#A855F7', isAnimated: true },
  { id: 'name_fire', name: 'Api Inferno', price: 420, className: 'cos-name-fire', previewColor: '#F97316', isAnimated: true },
  { id: 'name_emerald', name: 'Emerald Pulse', price: 340, className: 'cos-name-emerald', previewColor: '#10B981', isAnimated: true },
  { id: 'name_ice', name: 'Kristal Es', price: 370, className: 'cos-name-ice', previewColor: '#38BDF8', isAnimated: true },
];

export interface EntranceEffectDef {
  id: string;
  name: string;
  price: number;
  emoji: string;
  bannerClass: string;
  label: string;
}

export const ENTRANCE_EFFECTS: EntranceEffectDef[] = [
  { id: 'ent_none', name: 'Polos', price: 0, emoji: '👋', bannerClass: 'bg-slate-900 text-white border-slate-700', label: 'telah bergabung' },
  { id: 'ent_lightning', name: 'Petir Masuk', price: 280, emoji: '⚡', bannerClass: 'bg-gradient-to-r from-sky-600 via-blue-700 to-indigo-800 text-white border-cyan-300 cos-entrance-pop', label: 'menyambar masuk ke arena!' },
  { id: 'ent_gold', name: 'Bintang Emas', price: 420, emoji: '🌟', bannerClass: 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 border-white cos-entrance-pop', label: 'tiba bak sang juara!' },
  { id: 'ent_aurora', name: 'Aurora Wave', price: 380, emoji: '🌈', bannerClass: 'cos-tv-aurora text-white border-cyan-200 cos-entrance-pop', label: 'hadir penuh aura!' },
  { id: 'ent_fire', name: 'Api Arena', price: 460, emoji: '🔥', bannerClass: 'bg-gradient-to-r from-red-700 via-orange-600 to-amber-500 text-white border-yellow-300 cos-entrance-pop', label: 'memanaskan panggung!' },
  { id: 'ent_royal', name: 'Royal VIP', price: 620, emoji: '👑', bannerClass: 'bg-gradient-to-r from-slate-950 via-purple-900 to-amber-600 text-yellow-200 border-amber-400 cos-entrance-pop', label: 'sang VIP telah tiba!' },
];

export const ACTIVITY_STATUS_PRESETS = [
  'Siap Mabar 🎮',
  'Lagi di YouTube Quiz TV 📺',
  'Cari Lawan Catur ♟️',
  'Ngejar Peringkat 🏆',
  'Santai Dulu ☕',
  'Buka Room Keluarga 👨‍👩‍👧‍👦',
];

export interface TournamentMedal {
  id: string;
  tournamentName: string;
  rank: 1 | 2 | 3;
  awardedAtMs: number;
}

export interface ExtraAppearancePrefs {
  nameStyle: string;
  ownedNameStyles: string[];
  entranceEffect: string;
  ownedEntranceEffects: string[];
  customTitle: string;
  activityStatus: string;
  medals: TournamentMedal[];
}

const EXTRA_APPEARANCE_KEY = 'hah_extra_appearance_v1';

export function createDefaultExtraAppearance(): ExtraAppearancePrefs {
  return {
    nameStyle: 'name_default',
    ownedNameStyles: ['name_default'],
    entranceEffect: 'ent_none',
    ownedEntranceEffects: ['ent_none'],
    customTitle: '',
    activityStatus: 'Siap Mabar 🎮',
    medals: [],
  };
}

export function loadExtraAppearance(): ExtraAppearancePrefs {
  const base = createDefaultExtraAppearance();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(EXTRA_APPEARANCE_KEY);
    if (!raw) return base;
    const p = JSON.parse(raw) as Partial<ExtraAppearancePrefs>;
    return {
      nameStyle: typeof p.nameStyle === 'string' ? p.nameStyle : base.nameStyle,
      ownedNameStyles: Array.isArray(p.ownedNameStyles)
        ? Array.from(new Set(['name_default', ...p.ownedNameStyles]))
        : base.ownedNameStyles,
      entranceEffect: typeof p.entranceEffect === 'string' ? p.entranceEffect : base.entranceEffect,
      ownedEntranceEffects: Array.isArray(p.ownedEntranceEffects)
        ? Array.from(new Set(['ent_none', ...p.ownedEntranceEffects]))
        : base.ownedEntranceEffects,
      customTitle: typeof p.customTitle === 'string' ? p.customTitle.slice(0, 20) : '',
      activityStatus: typeof p.activityStatus === 'string' ? p.activityStatus.slice(0, 48) : base.activityStatus,
      medals: Array.isArray(p.medals) ? p.medals.slice(0, 24) : [],
    };
  } catch {
    return base;
  }
}

export function saveExtraAppearance(prefs: ExtraAppearancePrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(EXTRA_APPEARANCE_KEY, JSON.stringify(prefs));
    window.dispatchEvent(new CustomEvent('hah-extra-appearance-changed', { detail: prefs }));
  } catch {
    // ignore storage failures
  }
}

export function getNameStyleClass(styleId?: string | null): string {
  if (!styleId || styleId === 'name_default') return '';
  return NAME_STYLES.find((n) => n.id === styleId)?.className || '';
}

export function getEntranceEffect(effectId?: string | null): EntranceEffectDef {
  return ENTRANCE_EFFECTS.find((e) => e.id === effectId) || ENTRANCE_EFFECTS[0];
}

export function awardTournamentMedal(
  prefs: ExtraAppearancePrefs,
  tournamentName: string,
  rank: 1 | 2 | 3
): ExtraAppearancePrefs {
  const medal: TournamentMedal = {
    id: `mdl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    tournamentName: tournamentName.trim().slice(0, 48) || 'Turnamen HAH?!',
    rank,
    awardedAtMs: Date.now(),
  };
  return {
    ...prefs,
    medals: [medal, ...prefs.medals].slice(0, 24),
  };
}

// ---------------------------------------------------------------------------
// #4 PLAYLIST SOAL KUSTOM & KODE SHARE
// ---------------------------------------------------------------------------
export interface PlaylistQuestionItem {
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation?: string;
}

export interface CustomPlaylist {
  code: string;
  title: string;
  description: string;
  category: CategoryId;
  difficulty: Difficulty;
  authorUid?: string;
  authorName: string;
  questions: PlaylistQuestionItem[];
  createdAtMs: number;
  updatedAtMs: number;
}

const PLAYLISTS_KEY = 'hah_custom_playlists_v1';

export function generatePlaylistCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'PL';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function sanitizePlaylistCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function validateCustomPlaylist(input: {
  title: string;
  questions: PlaylistQuestionItem[];
}): { valid: boolean; error?: string } {
  const title = input.title.trim();
  if (title.length < 3 || title.length > 60) {
    return { valid: false, error: 'Judul playlist harus 3–60 karakter.' };
  }
  if (!Array.isArray(input.questions) || input.questions.length < 2) {
    return { valid: false, error: 'Minimal 2 soal dalam satu playlist.' };
  }
  if (input.questions.length > 20) {
    return { valid: false, error: 'Maksimal 20 soal per playlist.' };
  }
  for (let i = 0; i < input.questions.length; i++) {
    const q = input.questions[i];
    if (!q.question || q.question.trim().length < 5) {
      return { valid: false, error: `Soal #${i + 1} minimal 5 karakter.` };
    }
    const opts = q.options.map((o) => (o || '').trim());
    if (opts.some((o) => o.length === 0)) {
      return { valid: false, error: `Semua 4 opsi di soal #${i + 1} wajib diisi.` };
    }
    if (q.correctIndex < 0 || q.correctIndex > 3) {
      return { valid: false, error: `Kunci jawaban soal #${i + 1} tidak valid.` };
    }
  }
  return { valid: true };
}

export function loadLocalPlaylists(): CustomPlaylist[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PLAYLISTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalPlaylists(items: CustomPlaylist[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PLAYLISTS_KEY, JSON.stringify(items.slice(0, 30)));
  } catch {
    // ignore storage errors
  }
}

export function playlistToQuizQuestions(playlist: CustomPlaylist): Question[] {
  return playlist.questions.map((item, idx) => ({
    id: `pl_${playlist.code}_${idx}`,
    question: item.question.trim(),
    options: [
      item.options[0].trim(),
      item.options[1].trim(),
      item.options[2].trim(),
      item.options[3].trim(),
    ],
    correctIndex: item.correctIndex,
    explanation: item.explanation?.trim() || `Dari playlist "${playlist.title}".`,
    category: playlist.category,
    difficulty: playlist.difficulty,
    timeLimit: 15,
  }));
}

// ---------------------------------------------------------------------------
// #5 MODE TIM (2v2 / 3v3 / Keluarga A vs B) dengan Kapten
// ---------------------------------------------------------------------------
export type TeamColorId = 'merah' | 'biru' | 'hijau' | 'kuning';

export interface TeamMemberSlot {
  id: string;
  name: string;
  teamId: TeamColorId;
  isCaptain: boolean;
}

export const TEAM_META: Record<
  TeamColorId,
  { name: string; badgeCls: string; borderCls: string; bgCls: string; hex: string }
> = {
  merah: {
    name: 'Tim Merah',
    badgeCls: 'bg-rose-600 text-white',
    borderCls: 'border-rose-500',
    bgCls: 'bg-rose-50 dark:bg-rose-950/40',
    hex: '#E11D48',
  },
  biru: {
    name: 'Tim Biru',
    badgeCls: 'bg-blue-600 text-white',
    borderCls: 'border-blue-500',
    bgCls: 'bg-blue-50 dark:bg-blue-950/40',
    hex: '#2563EB',
  },
  hijau: {
    name: 'Tim Hijau',
    badgeCls: 'bg-emerald-600 text-white',
    borderCls: 'border-emerald-500',
    bgCls: 'bg-emerald-50 dark:bg-emerald-950/40',
    hex: '#059669',
  },
  kuning: {
    name: 'Tim Kuning',
    badgeCls: 'bg-amber-400 text-slate-950',
    borderCls: 'border-amber-400',
    bgCls: 'bg-amber-50 dark:bg-amber-950/40',
    hex: '#FACC15',
  },
};

export function assignPlayersToTeams(
  playerNames: string[],
  teamCount: 2 | 3 | 4
): TeamMemberSlot[] {
  const colors: TeamColorId[] = ['merah', 'biru', 'hijau', 'kuning'].slice(0, teamCount) as TeamColorId[];
  const captainAssigned = new Set<TeamColorId>();
  return playerNames
    .map((n) => n.trim())
    .filter(Boolean)
    .map((name, i) => {
      const teamId = colors[i % teamCount];
      const isCaptain = !captainAssigned.has(teamId);
      if (isCaptain) captainAssigned.add(teamId);
      return { id: `tm_${i}_${name}`, name, teamId, isCaptain };
    });
}

export function aggregateTeamScores(
  players: Array<{ teamId?: TeamColorId; score: number }>,
  teamCount: 2 | 3 | 4
): Array<{ teamId: TeamColorId; score: number; memberCount: number }> {
  const colors: TeamColorId[] = ['merah', 'biru', 'hijau', 'kuning'].slice(0, teamCount) as TeamColorId[];
  const map = new Map<TeamColorId, { score: number; memberCount: number }>();
  for (const c of colors) map.set(c, { score: 0, memberCount: 0 });
  for (const p of players) {
    if (!p.teamId || !map.has(p.teamId)) continue;
    const prev = map.get(p.teamId)!;
    map.set(p.teamId, { score: prev.score + (p.score || 0), memberCount: prev.memberCount + 1 });
  }
  return colors
    .map((teamId) => ({ teamId, ...(map.get(teamId)!) }))
    .sort((a, b) => b.score - a.score);
}

// ---------------------------------------------------------------------------
// #9 WEEKLY ACCURACY STATS SERIES
// ---------------------------------------------------------------------------
export interface WeeklyDayPoint {
  dateKey: string;
  label: string;
  accuracy: number;
  games: number;
  answered: number;
}

export function buildWeeklyAccuracySeries(
  history: PlayerHistoryEntry[],
  now: Date = new Date()
): WeeklyDayPoint[] {
  const DAY_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const buckets = new Map<string, { correct: number; total: number; games: number }>();

  const keys: WeeklyDayPoint[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateKey = `${y}-${m}-${day}`;
    buckets.set(dateKey, { correct: 0, total: 0, games: 0 });
    keys.push({
      dateKey,
      label: offset === 0 ? 'Hari Ini' : DAY_SHORT[d.getDay()],
      accuracy: 0,
      games: 0,
      answered: 0,
    });
  }

  for (const entry of history) {
    const key = String(entry.playedAt || '').slice(0, 10);
    const b = buckets.get(key);
    if (!b) continue;
    b.correct += Math.max(0, entry.correctCount || 0);
    b.total += Math.max(0, entry.totalQuestions || 0);
    b.games += 1;
  }

  return keys.map((k) => {
    const b = buckets.get(k.dateKey)!;
    return {
      ...k,
      games: b.games,
      answered: b.total,
      accuracy: b.total > 0 ? Math.round((b.correct / b.total) * 100) : 0,
    };
  });
}

export function cosmeticSlotLabel(slot: CosmeticSlot): string {
  switch (slot) {
    case 'frame': return 'Bingkai Avatar';
    case 'tv_theme': return 'Tema TV';
    case 'profile_theme': return 'Tema Profil';
    case 'chat_badge': return 'Badge Chat';
  }
}
