import { AnswerResult, CategoryId, GameSessionSummary, PlayerProgress, Question } from '../types';
import { INDONESIA_PROVINCES } from '../data/atlasNusantara';

// ---------------------------------------------------------------------------
// #3 Toko Koin & Kosmetik (Non-Pay-to-Win)
// ---------------------------------------------------------------------------
export type CosmeticSlot = 'frame' | 'tv_theme' | 'profile_theme' | 'chat_badge';

export interface CosmeticItem {
  id: string;
  slot: CosmeticSlot;
  name: string;
  description: string;
  price: number;
  previewClass: string;
  accentHex: string;
  badgeText?: string;
}

export const COSMETIC_CATALOG: CosmeticItem[] = [
  // Avatar Frames
  { id: 'frame_default', slot: 'frame', name: 'Klasik HAH?!', description: 'Bingkai standar bersih.', price: 0, previewClass: 'ring-2 ring-slate-900 dark:ring-slate-600', accentHex: '#111827' },
  { id: 'frame_electric', slot: 'frame', name: 'Biru Elektrik', description: 'Cincin neon biru penuh energi.', price: 120, previewClass: 'ring-4 ring-[#2563EB] shadow-[0_0_16px_rgba(37,99,235,0.55)]', accentHex: '#2563EB' },
  { id: 'frame_gold', slot: 'frame', name: 'Emas Juara', description: 'Kilau emas untuk sang penakluk kuis.', price: 250, previewClass: 'ring-4 ring-[#FACC15] shadow-[0_0_18px_rgba(250,204,21,0.65)]', accentHex: '#FACC15' },
  { id: 'frame_pink', slot: 'frame', name: 'Neon Magenta', description: 'Aksen merah muda arcade retro.', price: 180, previewClass: 'ring-4 ring-[#FF5C8A] shadow-[0_0_16px_rgba(255,92,138,0.55)]', accentHex: '#FF5C8A' },
  { id: 'frame_purple', slot: 'frame', name: 'Aura Kosmik', description: 'Bingkai ungu misterius penuh gaya.', price: 200, previewClass: 'ring-4 ring-[#A855F7] shadow-[0_0_18px_rgba(168,85,247,0.55)]', accentHex: '#A855F7' },

  // TV Scoreboard Themes
  { id: 'tv_default', slot: 'tv_theme', name: 'Arena Gelap', description: 'Tema papan skor TV bawaan.', price: 0, previewClass: 'bg-[#111827] text-white', accentHex: '#111827' },
  { id: 'tv_emerald', slot: 'tv_theme', name: 'Stadion Hijau', description: 'Nuansa turnamen olahraga malam.', price: 220, previewClass: 'bg-gradient-to-br from-emerald-950 to-slate-950 text-emerald-100', accentHex: '#10B981' },
  { id: 'tv_royal', slot: 'tv_theme', name: 'Studio Royal', description: 'Biru tua & emas bergaya game show TV.', price: 320, previewClass: 'bg-gradient-to-br from-blue-950 via-indigo-950 to-slate-950 text-yellow-200', accentHex: '#3B82F6' },
  { id: 'tv_sunset', slot: 'tv_theme', name: 'Festival Senja', description: 'Gradasi ungu-pink hangat untuk acara keluarga.', price: 280, previewClass: 'bg-gradient-to-br from-purple-950 via-fuchsia-950 to-slate-950 text-pink-100', accentHex: '#EC4899' },

  // Profile Card Themes
  { id: 'prof_default', slot: 'profile_theme', name: 'Polos Bersih', description: 'Kartu profil standar.', price: 0, previewClass: 'bg-white dark:bg-slate-900', accentHex: '#64748B' },
  { id: 'prof_sky', slot: 'profile_theme', name: 'Langit Cerah', description: 'Gradasi biru halus di kartu profil.', price: 150, previewClass: 'bg-gradient-to-r from-blue-50 via-white to-cyan-50 dark:from-blue-950/60 dark:via-slate-900 dark:to-cyan-950/40', accentHex: '#0EA5E9' },
  { id: 'prof_amber', slot: 'profile_theme', name: 'Emas Hangat', description: 'Sentuhan kuning hangat penuh prestasi.', price: 240, previewClass: 'bg-gradient-to-r from-amber-50 via-white to-yellow-50 dark:from-amber-950/50 dark:via-slate-900 dark:to-yellow-950/30', accentHex: '#F59E0B' },
  { id: 'prof_violet', slot: 'profile_theme', name: 'Galaksi Ungu', description: 'Nuansa futuristik modern di profil.', price: 260, previewClass: 'bg-gradient-to-r from-purple-50 via-white to-pink-50 dark:from-purple-950/60 dark:via-slate-900 dark:to-pink-950/40', accentHex: '#A855F7' },

  // Chat Badges
  { id: 'badge_none', slot: 'chat_badge', name: 'Tanpa Badge', description: 'Tampilan nama polos di obrolan.', price: 0, previewClass: 'bg-slate-100 text-slate-600', accentHex: '#94A3B8', badgeText: '' },
  { id: 'badge_kilat', slot: 'chat_badge', name: 'Badge Kilat', description: 'Penanda pemain super cepat.', price: 140, previewClass: 'bg-[#2563EB] text-[#FACC15]', accentHex: '#2563EB', badgeText: 'KILAT' },
  { id: 'badge_jenius', slot: 'chat_badge', name: 'Badge Jenius', description: 'Tampil cerdas di ruang obrolan.', price: 220, previewClass: 'bg-[#A855F7] text-white', accentHex: '#A855F7', badgeText: 'JENIUS' },
  { id: 'badge_sultan', slot: 'chat_badge', name: 'Badge Kolektor', description: 'Kolektor koin murni dari bermain!', price: 450, previewClass: 'bg-[#FACC15] text-[#111827]', accentHex: '#FACC15', badgeText: 'KOLEKTOR' },
  { id: 'badge_kontributor', slot: 'chat_badge', name: 'Badge Kontributor', description: 'Untuk pembuat soal komunitas terpilih.', price: 300, previewClass: 'bg-emerald-600 text-white', accentHex: '#059669', badgeText: 'KONTRIBUTOR' },
];

export interface CosmeticWallet {
  coins: number;
  ownedIds: string[];
  equipped: Record<CosmeticSlot, string>;
}

const COSMETICS_KEY = 'hah_cosmetics_v1';

export function createDefaultWallet(): CosmeticWallet {
  return {
    coins: 200, // Starter welcome coins earned purely in-game
    ownedIds: ['frame_default', 'tv_default', 'prof_default', 'badge_none'],
    equipped: {
      frame: 'frame_default',
      tv_theme: 'tv_default',
      profile_theme: 'prof_default',
      chat_badge: 'badge_none',
    },
  };
}

export function loadCosmeticWallet(): CosmeticWallet {
  if (typeof window === 'undefined') return createDefaultWallet();
  try {
    const raw = window.localStorage.getItem(COSMETICS_KEY);
    if (!raw) return createDefaultWallet();
    const parsed = JSON.parse(raw) as Partial<CosmeticWallet>;
    const base = createDefaultWallet();
    return {
      coins: typeof parsed.coins === 'number' && parsed.coins >= 0 ? Math.floor(parsed.coins) : base.coins,
      ownedIds: Array.isArray(parsed.ownedIds)
        ? Array.from(new Set([...base.ownedIds, ...parsed.ownedIds]))
        : base.ownedIds,
      equipped: {
        ...base.equipped,
        ...(parsed.equipped || {}),
      },
    };
  } catch {
    return createDefaultWallet();
  }
}

export function saveCosmeticWallet(wallet: CosmeticWallet): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COSMETICS_KEY, JSON.stringify(wallet));
  } catch {
    // ignore quota error
  }
}

export function calculateCoinsEarned(correctCount: number, totalQuestions: number, isNewBest = false): number {
  const safeCorrect = Math.max(0, Math.floor(correctCount));
  const safeTotal = Math.max(1, Math.floor(totalQuestions));
  const accuracyBonus = safeCorrect / safeTotal >= 0.8 ? 20 : 0;
  const bestBonus = isNewBest ? 30 : 0;
  return 10 + safeCorrect * 5 + accuracyBonus + bestBonus;
}

export function buyCosmeticItem(
  wallet: CosmeticWallet,
  itemId: string
): { ok: boolean; reason?: string; wallet: CosmeticWallet } {
  const item = COSMETIC_CATALOG.find((c) => c.id === itemId);
  if (!item) return { ok: false, reason: 'Item tidak ditemukan.', wallet };
  if (wallet.ownedIds.includes(item.id)) return { ok: false, reason: 'Item sudah dimiliki.', wallet };
  if (wallet.coins < item.price) return { ok: false, reason: 'Koin belum cukup.', wallet };
  return {
    ok: true,
    wallet: {
      ...wallet,
      coins: wallet.coins - item.price,
      ownedIds: [...wallet.ownedIds, item.id],
      equipped: { ...wallet.equipped, [item.slot]: item.id },
    },
  };
}

export function equipCosmeticItem(wallet: CosmeticWallet, itemId: string): CosmeticWallet {
  const item = COSMETIC_CATALOG.find((c) => c.id === itemId);
  if (!item || !wallet.ownedIds.includes(item.id)) return wallet;
  return {
    ...wallet,
    equipped: {
      ...wallet.equipped,
      [item.slot]: item.id,
    },
  };
}

export function getCosmeticById(id: string | undefined): CosmeticItem | undefined {
  if (!id) return undefined;
  return COSMETIC_CATALOG.find((c) => c.id === id);
}

// ---------------------------------------------------------------------------
// #4 Latihan Cerdas / Review Salah (Spaced Repetition)
// ---------------------------------------------------------------------------
export interface WrongQuestionRecord {
  questionId: string;
  category: CategoryId;
  missCount: number;
  streakCorrect: number;
  lastMissedAtMs: number;
  nextReviewAtMs: number;
}

export interface SmartReviewState {
  records: Record<string, WrongQuestionRecord>;
  categoryStats: Record<string, { answered: number; correct: number; totalTimeUsedMs: number; fastestMs: number }>;
}

const SMART_REVIEW_KEY = 'hah_smart_review_v1';

export function createEmptySmartReview(): SmartReviewState {
  return { records: {}, categoryStats: {} };
}

export function loadSmartReview(): SmartReviewState {
  if (typeof window === 'undefined') return createEmptySmartReview();
  try {
    const raw = window.localStorage.getItem(SMART_REVIEW_KEY);
    if (!raw) return createEmptySmartReview();
    const parsed = JSON.parse(raw) as Partial<SmartReviewState>;
    return {
      records: parsed.records && typeof parsed.records === 'object' ? parsed.records : {},
      categoryStats:
        parsed.categoryStats && typeof parsed.categoryStats === 'object' ? parsed.categoryStats : {},
    };
  } catch {
    return createEmptySmartReview();
  }
}

export function saveSmartReview(state: SmartReviewState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SMART_REVIEW_KEY, JSON.stringify(state));
  } catch {
    // ignore quota error
  }
}

export function applyAnswersToSmartReview(
  prev: SmartReviewState,
  answers: AnswerResult[],
  nowMs = Date.now()
): SmartReviewState {
  const nextRecords: Record<string, WrongQuestionRecord> = { ...prev.records };
  const nextCatStats: SmartReviewState['categoryStats'] = { ...prev.categoryStats };

  for (const ans of answers) {
    const catKey = ans.category || 'umum';
    const currentCat = nextCatStats[catKey] || {
      answered: 0,
      correct: 0,
      totalTimeUsedMs: 0,
      fastestMs: 999999,
    };
    const usedMs = Math.max(200, Math.round((ans.timeLimit - ans.remainingTime) * 1000));
    nextCatStats[catKey] = {
      answered: currentCat.answered + 1,
      correct: currentCat.correct + (ans.isCorrect ? 1 : 0),
      totalTimeUsedMs: currentCat.totalTimeUsedMs + usedMs,
      fastestMs: ans.isCorrect ? Math.min(currentCat.fastestMs, usedMs) : currentCat.fastestMs,
    };

    if (!ans.isCorrect) {
      const existing = nextRecords[ans.questionId];
      nextRecords[ans.questionId] = {
        questionId: ans.questionId,
        category: ans.category,
        missCount: (existing?.missCount || 0) + 1,
        streakCorrect: 0,
        lastMissedAtMs: nowMs,
        nextReviewAtMs: nowMs, // immediately due
      };
    } else if (nextRecords[ans.questionId]) {
      const existing = nextRecords[ans.questionId];
      const newStreak = existing.streakCorrect + 1;
      if (newStreak >= 2) {
        delete nextRecords[ans.questionId]; // mastered after 2 consecutive correct reviews!
      } else {
        nextRecords[ans.questionId] = {
          ...existing,
          streakCorrect: newStreak,
          nextReviewAtMs: nowMs + 6 * 60 * 60 * 1000, // 6 hours spaced repetition
        };
      }
    }
  }

  return {
    records: nextRecords,
    categoryStats: nextCatStats,
  };
}

export function getDueReviewQuestionIds(state: SmartReviewState, limitCount = 15): string[] {
  return Object.values(state.records)
    .sort((a, b) => {
      if (b.missCount !== a.missCount) return b.missCount - a.missCount;
      return a.lastMissedAtMs - b.lastMissedAtMs;
    })
    .slice(0, Math.max(1, limitCount))
    .map((r) => r.questionId);
}

// ---------------------------------------------------------------------------
// #9 Deep Profile Stats
// ---------------------------------------------------------------------------
export interface CategoryAccuracyRow {
  category: string;
  answered: number;
  correct: number;
  accuracy: number;
  fastestSec: number | null;
}

export function computeCategoryAccuracyStats(
  review: SmartReviewState,
  progress?: Pick<PlayerProgress, 'history'>
): CategoryAccuracyRow[] {
  const rows: CategoryAccuracyRow[] = [];
  const seen = new Set<string>();

  for (const [category, s] of Object.entries(review.categoryStats)) {
    if (s.answered <= 0) continue;
    seen.add(category);
    rows.push({
      category,
      answered: s.answered,
      correct: s.correct,
      accuracy: Math.round((s.correct / s.answered) * 100),
      fastestSec: s.fastestMs < 999999 ? Number((s.fastestMs / 1000).toFixed(1)) : null,
    });
  }

  // Fallback enrichment from history when smart review doesn't yet have per-question logs
  if (progress?.history && progress.history.length > 0) {
    const agg = new Map<string, { answered: number; correct: number }>();
    for (const h of progress.history) {
      const cat = h.category && h.category !== 'semua' ? h.category : 'umum';
      if (seen.has(cat)) continue;
      const cur = agg.get(cat) || { answered: 0, correct: 0 };
      cur.answered += h.totalQuestions;
      cur.correct += h.correctCount;
      agg.set(cat, cur);
    }
    for (const [category, s] of agg.entries()) {
      if (s.answered <= 0) continue;
      rows.push({
        category,
        answered: s.answered,
        correct: s.correct,
        accuracy: Math.round((s.correct / s.answered) * 100),
        fastestSec: null,
      });
    }
  }

  return rows.sort((a, b) => b.accuracy - a.accuracy || b.answered - a.answered);
}

// ---------------------------------------------------------------------------
// #8 Kartu Hasil "Share ke Story" (PNG 9:16 - 1080x1920)
// ---------------------------------------------------------------------------
export function renderStoryCardCanvas(
  canvas: HTMLCanvasElement,
  params: {
    summary: GameSessionSummary;
    playerName: string;
    level: number;
    titleLabel?: string;
    rankLabel?: string;
  }
): void {
  const W = 1080;
  const H = 1920;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#0F172A');
  grad.addColorStop(0.5, '#1E3A8A');
  grad.addColorStop(1, '#581C87');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Decorative circles
  ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
  ctx.beginPath();
  ctx.arc(920, 220, 240, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 92, 138, 0.18)';
  ctx.beginPath();
  ctx.arc(140, 1680, 280, 0, Math.PI * 2);
  ctx.fill();

  // Brand badge
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.roundRect(350, 130, 380, 108, 28);
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = '#111827';
  ctx.font = '800 68px Poppins, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HAH?!', W / 2, 208);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 32px Inter, sans-serif';
  ctx.fillText('THINK. GUESS. WHAT?!', W / 2, 305);

  // Main card container
  ctx.fillStyle = 'rgba(17, 24, 39, 0.88)';
  ctx.beginPath();
  ctx.roundRect(80, 370, 920, 1180, 48);
  ctx.fill();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Player avatar circle
  ctx.fillStyle = '#2563EB';
  ctx.beginPath();
  ctx.arc(W / 2, 540, 104, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 8;
  ctx.stroke();

  const initials = (params.playerName || 'P')
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 76px Poppins, sans-serif';
  ctx.fillText(initials || 'H', W / 2, 566);

  // Name & Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 54px Poppins, sans-serif';
  ctx.fillText((params.playerName || 'Pemain').slice(0, 22), W / 2, 725);

  ctx.fillStyle = '#FACC15';
  ctx.font = '700 32px Inter, sans-serif';
  const badgeStr = params.titleLabel
    ? `Level ${params.level} · ${params.titleLabel}`
    : `Level ${params.level} · ${params.rankLabel || 'Penakluk Kuis'}`;
  ctx.fillText(badgeStr, W / 2, 782);

  // Mode pill
  ctx.fillStyle = '#A855F7';
  ctx.beginPath();
  ctx.roundRect(270, 835, 540, 74, 24);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 34px Inter, sans-serif';
  ctx.fillText(`MODE: ${params.summary.mode.toUpperCase()}`, W / 2, 884);

  // Score hero box
  ctx.fillStyle = '#2563EB';
  ctx.beginPath();
  ctx.roundRect(140, 960, 800, 260, 36);
  ctx.fill();
  ctx.fillStyle = '#DBEAFE';
  ctx.font = '700 32px Inter, sans-serif';
  ctx.fillText('TOTAL SKOR', W / 2, 1028);
  ctx.fillStyle = '#FACC15';
  ctx.font = '800 128px Poppins, sans-serif';
  ctx.fillText(params.summary.score.toLocaleString('id-ID'), W / 2, 1168);

  // 3 stats grid
  const stats = [
    { label: 'BENAR', value: `${params.summary.correctCount}/${params.summary.totalQuestions}` },
    { label: 'AKURASI', value: `${params.summary.accuracy}%` },
    { label: 'COMBO', value: `${params.summary.maxCombo}x` },
  ];
  stats.forEach((st, i) => {
    const x = 140 + i * 276;
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.roundRect(x, 1270, 248, 170, 28);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 26px Inter, sans-serif';
    ctx.fillText(st.label, x + 124, 1326);
    ctx.fillStyle = i === 2 ? '#FF5C8A' : '#FFFFFF';
    ctx.font = '800 54px Poppins, sans-serif';
    ctx.fillText(st.value, x + 124, 1396);
  });

  // Footer CTA
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 42px Poppins, sans-serif';
  ctx.fillText('Berani kalahin skorku?', W / 2, 1665);
  ctx.fillStyle = '#FACC15';
  ctx.font = '600 32px Inter, sans-serif';
  ctx.fillText('Main sekarang di HAH?! Quiz & Arcade', W / 2, 1725);
}

// ---------------------------------------------------------------------------
// #10 Global Search Helper
// ---------------------------------------------------------------------------
export interface GlobalSearchItem {
  id: string;
  group: 'Halaman & Mode' | 'Atlas Nusantara' | 'Bank Soal';
  title: string;
  subtitle: string;
  route: string;
}

const STATIC_SEARCH_ROUTES: GlobalSearchItem[] = [
  { id: 'r_home', group: 'Halaman & Mode', title: 'Beranda', subtitle: 'Menu utama HAH?!', route: 'home' },
  { id: 'r_modes', group: 'Halaman & Mode', title: 'Mode Permainan', subtitle: 'Solo, Daily, Speed, Jebakan, Survival, Mix', route: 'modes' },
  { id: 'r_family', group: 'Halaman & Mode', title: 'Mode Keluarga TV', subtitle: 'TV + HP tanpa login, 12+ fitur keluarga', route: 'family' },
  { id: 'r_arcade', group: 'Halaman & Mode', title: 'HAH?! Arcade', subtitle: 'Mini-game multiplayer & turnamen', route: 'arcade' },
  { id: 'r_playroom', group: 'Halaman & Mode', title: 'Playroom TV + HP', subtitle: 'Stik HP & layar Smart TV', route: 'playroom' },
  { id: 'r_world', group: 'Halaman & Mode', title: 'World Challenge', subtitle: '195 negara, bendera & ibu kota dunia', route: 'world' },
  { id: 'r_nusantara', group: 'Halaman & Mode', title: 'Atlas Nusantara (38 Provinsi)', subtitle: 'Eksplorasi & kuis budaya Indonesia', route: 'nusantara' },
  { id: 'r_media', group: 'Halaman & Mode', title: 'Tebak Emoji, Siluet & Audio', subtitle: 'Kuis visual & melodi Web Audio', route: 'media_quiz' },
  { id: 'r_review', group: 'Halaman & Mode', title: 'Latihan Cerdas (Review Salah)', subtitle: 'Ulangi soal salah secara terarah', route: 'smart_review' },
  { id: 'r_shop', group: 'Halaman & Mode', title: 'Toko Koin & Kosmetik', subtitle: 'Bingkai avatar, tema TV, badge chat', route: 'shop' },
  { id: 'r_squads', group: 'Halaman & Mode', title: 'Klan / Squad Keluarga', subtitle: 'Tim, kode gabung, chat & leaderboard', route: 'squads' },
  { id: 'r_creator', group: 'Halaman & Mode', title: 'Kirim Soal Komunitas', subtitle: 'Ajukan soal baru + moderasi admin', route: 'creator' },
  { id: 'r_friends', group: 'Halaman & Mode', title: 'Teman & Invite', subtitle: 'Cari teman & kirim undangan duel/party', route: 'friends' },
  { id: 'r_leaderboard', group: 'Halaman & Mode', title: 'Peringkat / Leaderboard', subtitle: 'Skor terbaik lokal & global', route: 'leaderboard' },
  { id: 'r_profile', group: 'Halaman & Mode', title: 'Profil & Statistik Mendalam', subtitle: 'Grafik akurasi, pencapaian & koin', route: 'profile' },
  { id: 'r_settings', group: 'Halaman & Mode', title: 'Pengaturan (Klasik/Modern & TV Rapi)', subtitle: 'Tema, ukuran teks, kontras, suara', route: 'settings' },
];

export function searchGlobalItems(
  query: string,
  questions: Question[] = [],
  limitPerGroup = 6
): GlobalSearchItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return STATIC_SEARCH_ROUTES.slice(0, 10);

  const routeHits = STATIC_SEARCH_ROUTES.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q)
  ).slice(0, limitPerGroup);

  const provinceHits: GlobalSearchItem[] = INDONESIA_PROVINCES.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.capital.toLowerCase().includes(q) ||
      p.traditionalFood.toLowerCase().includes(q) ||
      p.region.toLowerCase().includes(q)
  )
    .slice(0, limitPerGroup)
    .map((p) => ({
      id: `p_${p.id}`,
      group: 'Atlas Nusantara',
      title: `${p.name} (${p.capital})`,
      subtitle: `${p.region} · ${p.traditionalFood} · ${p.traditionalHouse}`,
      route: 'nusantara',
    }));

  const questionHits: GlobalSearchItem[] = questions
    .filter((item) => item.question.toLowerCase().includes(q))
    .slice(0, 5)
    .map((item) => ({
      id: `q_${item.id}`,
      group: 'Bank Soal',
      title: item.question.slice(0, 72) + (item.question.length > 72 ? '…' : ''),
      subtitle: `${item.category.toUpperCase()} · ${item.difficulty}`,
      route: 'bookmarks',
    }));

  return [...routeHits, ...provinceHits, ...questionHits];
}

// ---------------------------------------------------------------------------
// #12 Community Question Validator
// ---------------------------------------------------------------------------
export interface CommunityQuestionDraft {
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  category: CategoryId;
  difficulty: 'mudah' | 'sedang' | 'sulit';
  formula?: string;
}

export function validateCommunityQuestion(draft: CommunityQuestionDraft): { valid: boolean; error?: string } {
  const q = draft.question.trim();
  if (q.length < 10 || q.length > 320) {
    return { valid: false, error: 'Pertanyaan harus 10–320 karakter.' };
  }
  const cleanOpts = draft.options.map((o) => o.trim());
  if (cleanOpts.some((o) => o.length < 1 || o.length > 140)) {
    return { valid: false, error: 'Semua 4 pilihan jawaban wajib diisi (maks. 140 karakter).' };
  }
  const uniqueOpts = new Set(cleanOpts.map((o) => o.toLowerCase()));
  if (uniqueOpts.size < 4) {
    return { valid: false, error: 'Keempat pilihan jawaban tidak boleh kembar.' };
  }
  if (![0, 1, 2, 3].includes(draft.correctIndex)) {
    return { valid: false, error: 'Pilih salah satu jawaban benar (A–D).' };
  }
  const exp = draft.explanation.trim();
  if (exp.length < 5 || exp.length > 360) {
    return { valid: false, error: 'Penjelasan harus 5–360 karakter.' };
  }
  if (draft.formula && draft.formula.trim().length > 140) {
    return { valid: false, error: 'Rumus opsional maksimal 140 karakter.' };
  }
  return { valid: true };
}
