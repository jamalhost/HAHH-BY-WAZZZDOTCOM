export type BestRecordPeriodType = 'all' | 'daily' | 'weekly' | 'monthly';
export type BestRecordMetricType = 'score' | 'rating' | 'wins';

export interface BestRecordDoc {
  id: string;
  userId: string;
  username: string;
  avatarId: string;
  gameId: string; // 'quiz' | 'world' | 'chess' | 'xo' | 'connect' | 'checkers' | ...
  mode: string; // 'solo' | 'daily' | 'survival' | 'trap' | 'speed' | 'mix' | 'world' | 'ranked' | 'duel'
  categoryId: string; // 'semua' or specific category id
  periodType: BestRecordPeriodType;
  periodKey: string; // 'all' | 'YYYY-MM-DD' | 'YYYY-Www' | 'YYYY-MM'
  metricType: BestRecordMetricType;
  bestScore: number; // Score for score-games, Elo rating for Chess/rated games, wins for win-based games
  correctCount?: number;
  totalQuestions?: number;
  maxCombo?: number;
  durationSec?: number;
  gamesCount?: number;
  winsCount?: number;
  achievedAtMs: number;
  updatedAtMs: number;
  createdAtMs: number;
  sourceMatchId?: string;
}

export interface PeriodKeys {
  dailyKey: string;
  weeklyKey: string;
  monthlyKey: string;
  allKey: 'all';
}

/**
 * Consistent timezone offset: Asia/Jakarta (WIB, UTC+7)
 * Ensures daily, weekly (ISO Monday-start), and monthly leaderboards roll over predictably.
 */
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export function getPeriodKeys(input: Date | number = Date.now()): PeriodKeys {
  const utcMs = typeof input === 'number' ? input : input.getTime();
  const wibDate = new Date(utcMs + WIB_OFFSET_MS);

  const year = wibDate.getUTCFullYear();
  const month = String(wibDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(wibDate.getUTCDate()).padStart(2, '0');

  const dailyKey = `${year}-${month}-${day}`;
  const monthlyKey = `${year}-${month}`;

  // ISO-8601 week calculation (Monday = day 1 ... Sunday = day 7)
  const tmp = new Date(Date.UTC(year, wibDate.getUTCMonth(), wibDate.getUTCDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const weekYear = tmp.getUTCFullYear();
  const yearStart = new Date(Date.UTC(weekYear, 0, 1));
  const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  const weeklyKey = `${weekYear}-W${String(weekNo).padStart(2, '0')}`;

  return {
    dailyKey,
    weeklyKey,
    monthlyKey,
    allKey: 'all',
  };
}

function sanitizeSegment(raw: string, maxLen = 24): string {
  const clean = (raw || 'all').trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
  return (clean || 'all').slice(0, maxLen);
}

/**
 * Deterministic safe Firestore document ID enforcing UNIQUE constraint:
 * (userId, gameId, mode, categoryId, periodType, periodKey) -> exactly 1 record.
 */
export function buildBestRecordId(params: {
  userId: string;
  gameId: string;
  mode: string;
  categoryId?: string;
  periodType: BestRecordPeriodType;
  periodKey: string;
}): string {
  const uid = params.userId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'anon';
  const g = sanitizeSegment(params.gameId, 16);
  const m = sanitizeSegment(params.mode, 16);
  const c = sanitizeSegment(params.categoryId || 'semua', 16);
  const pt = sanitizeSegment(params.periodType, 10);
  const pk = sanitizeSegment(params.periodKey, 16);
  return `${uid}__${g}__${m}__${c}__${pt}__${pk}`.slice(0, 128);
}

export function isRatingGame(gameId: string): boolean {
  return ['chess', 'xo', 'connect', 'checkers'].includes(gameId);
}

export function decideBestRecordUpdate(
  existing: BestRecordDoc | null,
  incoming: Pick<
    BestRecordDoc,
    'bestScore' | 'metricType' | 'achievedAtMs' | 'username' | 'avatarId'
  >
): { shouldWrite: boolean; reason: 'create' | 'new_best' | 'rating_sync' | 'keep_existing' } {
  if (!existing) {
    return { shouldWrite: true, reason: 'create' };
  }
  // Competitive Elo rating leaderboards reflect latest verified rating
  if (incoming.metricType === 'rating') {
    if (existing.bestScore !== incoming.bestScore || existing.username !== incoming.username) {
      return { shouldWrite: true, reason: 'rating_sync' };
    }
    return { shouldWrite: false, reason: 'keep_existing' };
  }
  // Score / wins leaderboards ONLY replace when strictly higher
  if (incoming.bestScore > existing.bestScore) {
    return { shouldWrite: true, reason: 'new_best' };
  }
  return { shouldWrite: false, reason: 'keep_existing' };
}

/**
 * Deterministic sorting & dense ranking (1, 2, 3, ...):
 * 1) Higher bestScore first
 * 2) Earlier achievedAtMs wins ties (first to achieve the score ranks higher)
 * 3) userId lexical order for total determinism
 * Also guarantees one entry per userId even if passed un-deduplicated input.
 */
export function sortAndRankBestRecords(records: BestRecordDoc[]): Array<BestRecordDoc & { rank: number }> {
  const bestByUser = new Map<string, BestRecordDoc>();
  for (const rec of records) {
    const prev = bestByUser.get(rec.userId);
    if (!prev) {
      bestByUser.set(rec.userId, rec);
    } else if (
      rec.bestScore > prev.bestScore ||
      (rec.bestScore === prev.bestScore && rec.achievedAtMs < prev.achievedAtMs)
    ) {
      bestByUser.set(rec.userId, rec);
    }
  }

  const sorted = Array.from(bestByUser.values()).sort((a, b) => {
    if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
    if (a.achievedAtMs !== b.achievedAtMs) return a.achievedAtMs - b.achievedAtMs;
    return a.userId.localeCompare(b.userId);
  });

  return sorted.map((rec, i) => ({
    ...rec,
    rank: i + 1,
  }));
}

export interface LegacyLeaderboardLike {
  id: string;
  uid: string;
  displayName: string;
  avatarId: string;
  mode: 'solo' | 'daily' | 'survival' | 'trap' | 'speed' | 'mix' | 'world';
  score: number;
  correctCount: number;
  totalQuestions: number;
  maxCombo: number;
  durationSec: number;
  dailyKey?: string;
  createdAt?: unknown;
}

export function extractLegacyTimestampMs(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const t = Date.parse(value);
    return Number.isNaN(t) ? 0 : t;
  }
  if (typeof value === 'object' && value !== null) {
    const maybe = value as { toMillis?: () => number; seconds?: number };
    if (typeof maybe.toMillis === 'function') return maybe.toMillis();
    if (typeof maybe.seconds === 'number') return maybe.seconds * 1000;
  }
  return 0;
}

/**
 * Pure deduplication planner for migrating legacy `leaderboardEntries` into `best_records`.
 * Generates unique best records across ALL relevant periods (all, monthly, weekly, daily)
 * and identifies exact duplicate entries without ever discarding the highest record.
 */
export function planLegacyMigration(entries: LegacyLeaderboardLike[]): {
  bestRecords: BestRecordDoc[];
  duplicateIds: string[];
  uniqueAccounts: number;
  totalEntries: number;
  duplicateCount: number;
} {
  const bestMap = new Map<string, BestRecordDoc>();
  const winningIdsByAllScope = new Map<string, { id: string; score: number; ts: number }>();
  const uniqueUsers = new Set<string>();

  for (const e of entries) {
    if (!e.uid) continue;
    uniqueUsers.add(e.uid);
    const ts = extractLegacyTimestampMs(e.createdAt) || Date.now();
    const keys = getPeriodKeys(ts);
    const gameId = e.mode === 'world' ? 'world' : 'quiz';
    const dayKey = e.dailyKey && /^\d{4}-\d{2}-\d{2}$/.test(e.dailyKey) ? e.dailyKey : keys.dailyKey;

    // Track single winning legacy entry per (uid, mode, dailyKey-if-daily) for duplicate identification
    const dedupeKey = e.mode === 'daily' ? `${e.uid}__daily__${dayKey}` : `${e.uid}__${e.mode}`;
    const prevWin = winningIdsByAllScope.get(dedupeKey);
    if (!prevWin || e.score > prevWin.score || (e.score === prevWin.score && ts < prevWin.ts)) {
      winningIdsByAllScope.set(dedupeKey, { id: e.id, score: e.score, ts });
    }

    const periods: Array<{ periodType: BestRecordPeriodType; periodKey: string }> = [
      { periodType: 'all', periodKey: 'all' },
      { periodType: 'monthly', periodKey: keys.monthlyKey },
      { periodType: 'weekly', periodKey: keys.weeklyKey },
      { periodType: 'daily', periodKey: dayKey },
    ];

    for (const p of periods) {
      const id = buildBestRecordId({
        userId: e.uid,
        gameId,
        mode: e.mode,
        categoryId: 'semua',
        periodType: p.periodType,
        periodKey: p.periodKey,
      });
      const existing = bestMap.get(id);
      if (
        !existing ||
        e.score > existing.bestScore ||
        (e.score === existing.bestScore && ts < existing.achievedAtMs)
      ) {
        bestMap.set(id, {
          id,
          userId: e.uid,
          username: (e.displayName || 'Pemain HAH').slice(0, 32),
          avatarId: (e.avatarId || 'zap').slice(0, 24),
          gameId,
          mode: e.mode,
          categoryId: 'semua',
          periodType: p.periodType,
          periodKey: p.periodKey,
          metricType: 'score',
          bestScore: Math.max(0, Math.floor(e.score)),
          correctCount: e.correctCount,
          totalQuestions: e.totalQuestions,
          maxCombo: e.maxCombo,
          durationSec: e.durationSec,
          achievedAtMs: ts,
          updatedAtMs: Date.now(),
          createdAtMs: existing?.createdAtMs || ts,
          sourceMatchId: e.id,
        });
      }
    }
  }

  const winningLegacyIds = new Set(Array.from(winningIdsByAllScope.values()).map((w) => w.id));
  const duplicateIds = entries.filter((e) => !winningLegacyIds.has(e.id)).map((e) => e.id);

  return {
    bestRecords: Array.from(bestMap.values()),
    duplicateIds,
    uniqueAccounts: uniqueUsers.size,
    totalEntries: entries.length,
    duplicateCount: duplicateIds.length,
  };
}
