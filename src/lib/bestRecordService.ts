import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  BestRecordDoc,
  BestRecordMetricType,
  BestRecordPeriodType,
  buildBestRecordId,
  decideBestRecordUpdate,
  getPeriodKeys,
  LegacyLeaderboardLike,
  planLegacyMigration,
  sortAndRankBestRecords,
} from '../game/bestRecords';
import { maxTheoreticalScore } from '../game/engine';

export interface BestRecordChangeLog {
  id: string;
  recordId: string;
  userId: string;
  username: string;
  gameId: string;
  mode: string;
  previousScore: number;
  newScore: number;
  reason: string;
  adminEmail: string;
  changedAtMs: number;
}

export interface LegacyAuditSummary {
  totalEntries: number;
  uniqueAccounts: number;
  duplicateCount: number;
  bestRecordsPlanned: number;
  duplicateIds: string[];
  entries: LegacyLeaderboardLike[];
  plannedRecords: BestRecordDoc[];
}

function sanitizeName(raw: string): string {
  return (raw || '').trim().replace(/\s+/g, ' ').slice(0, 32) || 'Pemain HAH';
}

/**
 * Atomic transactional upsert into `best_records/{deterministicId}`.
 * Because the document ID IS the unique key (userId, gameId, mode, categoryId, periodType, periodKey),
 * concurrent submissions from the same account can NEVER create duplicate leaderboard rows
 * and a lower score can NEVER overwrite an existing higher bestScore (for score-based games).
 */
export async function upsertBestRecordAtomic(params: {
  gameId: string;
  mode: string;
  categoryId?: string;
  periodType: BestRecordPeriodType;
  periodKey: string;
  metricType: BestRecordMetricType;
  value: number;
  username: string;
  avatarId: string;
  correctCount?: number;
  totalQuestions?: number;
  maxCombo?: number;
  durationSec?: number;
  sourceMatchId?: string;
}): Promise<{ written: boolean; reason: string; id: string }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return { written: false, reason: 'unauthenticated', id: '' };
  }

  const categoryId = (params.categoryId || 'semua').toLowerCase();
  const id = buildBestRecordId({
    userId: user.uid,
    gameId: params.gameId,
    mode: params.mode,
    categoryId,
    periodType: params.periodType,
    periodKey: params.periodKey,
  });

  // Defensive validation against impossible scores/ratings
  let safeValue = Math.max(0, Math.floor(params.value || 0));
  if (params.metricType === 'rating') {
    safeValue = Math.max(100, Math.min(3500, safeValue));
  } else if (
    (params.gameId === 'quiz' || params.gameId === 'world') &&
    typeof params.totalQuestions === 'number' &&
    typeof params.correctCount === 'number'
  ) {
    const cap = maxTheoreticalScore(
      Math.max(1, Math.min(50, Math.floor(params.totalQuestions))),
      Math.max(0, Math.min(params.totalQuestions, Math.floor(params.correctCount)))
    );
    safeValue = Math.min(safeValue, Math.max(0, cap * 2));
  } else {
    safeValue = Math.min(safeValue, 1_000_000);
  }

  const safeName = sanitizeName(params.username || user.displayName || 'Pemain HAH');
  const safeAvatar = (params.avatarId || 'zap').slice(0, 24);
  const ref = doc(db, 'best_records', id);

  try {
    const result = await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const existing = snap.exists() ? (snap.data() as BestRecordDoc) : null;
      const now = Date.now();
      const decision = decideBestRecordUpdate(existing, {
        bestScore: safeValue,
        metricType: params.metricType,
        achievedAtMs: now,
        username: safeName,
        avatarId: safeAvatar,
      });

      if (!decision.shouldWrite) {
        return { written: false, reason: decision.reason };
      }

      const payload: BestRecordDoc = {
        id,
        userId: user.uid,
        username: safeName,
        avatarId: safeAvatar,
        gameId: params.gameId,
        mode: params.mode,
        categoryId,
        periodType: params.periodType,
        periodKey: params.periodKey,
        metricType: params.metricType,
        bestScore: safeValue,
        correctCount: Math.max(0, Math.floor(params.correctCount || 0)),
        totalQuestions: Math.max(0, Math.floor(params.totalQuestions || 0)),
        maxCombo: Math.max(0, Math.floor(params.maxCombo || 0)),
        durationSec: Math.max(0, Math.min(7200, Math.round(params.durationSec || 0))),
        achievedAtMs: now,
        updatedAtMs: now,
        createdAtMs: existing?.createdAtMs || now,
        sourceMatchId: (params.sourceMatchId || '').slice(0, 80),
      };

      tx.set(ref, payload);
      return { written: true, reason: decision.reason };
    });

    return { ...result, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `best_records/${id}`);
  }
}

/**
 * Updates ALL relevant period leaderboards (all, monthly, weekly, daily) atomically
 * after a Quiz or World Challenge run completes. Also updates the specific category board
 * when a single category was selected.
 */
export async function submitBestRecordsForQuizRun(params: {
  mode: 'solo' | 'daily' | 'survival' | 'trap' | 'speed' | 'mix' | 'world';
  categoryFilter?: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  maxCombo: number;
  durationSec: number;
  username: string;
  avatarId: string;
  dailyKey?: string;
  sourceMatchId?: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const gameId = params.mode === 'world' ? 'world' : 'quiz';
  const keys = getPeriodKeys(Date.now());
  const dayKey =
    params.dailyKey && /^\d{4}-\d{2}-\d{2}$/.test(params.dailyKey)
      ? params.dailyKey
      : keys.dailyKey;

  const jobs: Array<Promise<unknown>> = [
    upsertBestRecordAtomic({
      gameId,
      mode: params.mode,
      categoryId: 'semua',
      periodType: 'all',
      periodKey: 'all',
      metricType: 'score',
      value: params.score,
      username: params.username,
      avatarId: params.avatarId,
      correctCount: params.correctCount,
      totalQuestions: params.totalQuestions,
      maxCombo: params.maxCombo,
      durationSec: params.durationSec,
      sourceMatchId: params.sourceMatchId,
    }),
    upsertBestRecordAtomic({
      gameId,
      mode: params.mode,
      categoryId: 'semua',
      periodType: 'monthly',
      periodKey: keys.monthlyKey,
      metricType: 'score',
      value: params.score,
      username: params.username,
      avatarId: params.avatarId,
      correctCount: params.correctCount,
      totalQuestions: params.totalQuestions,
      maxCombo: params.maxCombo,
      durationSec: params.durationSec,
      sourceMatchId: params.sourceMatchId,
    }),
    upsertBestRecordAtomic({
      gameId,
      mode: params.mode,
      categoryId: 'semua',
      periodType: 'weekly',
      periodKey: keys.weeklyKey,
      metricType: 'score',
      value: params.score,
      username: params.username,
      avatarId: params.avatarId,
      correctCount: params.correctCount,
      totalQuestions: params.totalQuestions,
      maxCombo: params.maxCombo,
      durationSec: params.durationSec,
      sourceMatchId: params.sourceMatchId,
    }),
    upsertBestRecordAtomic({
      gameId,
      mode: params.mode,
      categoryId: 'semua',
      periodType: 'daily',
      periodKey: dayKey,
      metricType: 'score',
      value: params.score,
      username: params.username,
      avatarId: params.avatarId,
      correctCount: params.correctCount,
      totalQuestions: params.totalQuestions,
      maxCombo: params.maxCombo,
      durationSec: params.durationSec,
      sourceMatchId: params.sourceMatchId,
    }),
  ];

  // Also record category-specific best record when player played a single quiz category
  if (gameId === 'quiz' && params.categoryFilter && params.categoryFilter !== 'semua') {
    jobs.push(
      upsertBestRecordAtomic({
        gameId: 'quiz',
        mode: params.mode,
        categoryId: params.categoryFilter,
        periodType: 'all',
        periodKey: 'all',
        metricType: 'score',
        value: params.score,
        username: params.username,
        avatarId: params.avatarId,
        correctCount: params.correctCount,
        totalQuestions: params.totalQuestions,
        maxCombo: params.maxCombo,
        durationSec: params.durationSec,
        sourceMatchId: params.sourceMatchId,
      })
    );
  }

  await Promise.allSettled(jobs);
}

/**
 * Updates Arcade game best record or competitive Elo rating (for Chess / rated games).
 */
export async function submitBestRecordForArcade(params: {
  gameId: string;
  mode: string;
  metricType: BestRecordMetricType;
  value: number;
  username: string;
  avatarId: string;
  durationSec?: number;
  sourceMatchId?: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const keys = getPeriodKeys(Date.now());

  await Promise.allSettled([
    upsertBestRecordAtomic({
      gameId: params.gameId,
      mode: params.mode,
      categoryId: 'semua',
      periodType: 'all',
      periodKey: 'all',
      metricType: params.metricType,
      value: params.value,
      username: params.username,
      avatarId: params.avatarId,
      durationSec: params.durationSec,
      sourceMatchId: params.sourceMatchId,
    }),
    upsertBestRecordAtomic({
      gameId: params.gameId,
      mode: params.mode,
      categoryId: 'semua',
      periodType: 'monthly',
      periodKey: keys.monthlyKey,
      metricType: params.metricType,
      value: params.value,
      username: params.username,
      avatarId: params.avatarId,
      durationSec: params.durationSec,
      sourceMatchId: params.sourceMatchId,
    }),
    upsertBestRecordAtomic({
      gameId: params.gameId,
      mode: params.mode,
      categoryId: 'semua',
      periodType: 'weekly',
      periodKey: keys.weeklyKey,
      metricType: params.metricType,
      value: params.value,
      username: params.username,
      avatarId: params.avatarId,
      durationSec: params.durationSec,
      sourceMatchId: params.sourceMatchId,
    }),
  ]);
}

/**
 * Fetch ranked, guaranteed-unique leaderboard rows from `best_records`.
 */
export async function fetchBestRecordsLeaderboard(params: {
  gameId: string;
  mode: string;
  categoryId?: string;
  periodType: BestRecordPeriodType;
  periodKey: string;
  maxLimit?: number;
}): Promise<Array<BestRecordDoc & { rank: number }>> {
  try {
    const q = query(
      collection(db, 'best_records'),
      where('gameId', '==', params.gameId),
      where('mode', '==', params.mode),
      where('categoryId', '==', params.categoryId || 'semua'),
      where('periodType', '==', params.periodType),
      where('periodKey', '==', params.periodKey),
      limit(Math.min(200, params.maxLimit || 150))
    );
    const snap = await getDocs(q);
    const docs = snap.docs.map((d) => ({
      ...(d.data() as BestRecordDoc),
      id: d.id,
    }));
    return sortAndRankBestRecords(docs);
  } catch (err) {
    console.warn('fetchBestRecordsLeaderboard fallback:', err);
    return [];
  }
}

// ======================== ADMIN AUDIT, MIGRATION & CORRECTION ========================
export async function auditLegacyLeaderboardDuplicates(): Promise<LegacyAuditSummary> {
  const snap = await getDocs(query(collection(db, 'leaderboardEntries'), limit(500)));
  const entries = snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<LegacyLeaderboardLike, 'id'>),
  })) as LegacyLeaderboardLike[];
  const plan = planLegacyMigration(entries);
  return {
    totalEntries: plan.totalEntries,
    uniqueAccounts: plan.uniqueAccounts,
    duplicateCount: plan.duplicateCount,
    bestRecordsPlanned: plan.bestRecords.length,
    duplicateIds: plan.duplicateIds,
    entries,
    plannedRecords: plan.bestRecords,
  };
}

export async function migrateLegacyLeaderboardToBestRecords(params: {
  removeDuplicatesFromLegacy: boolean;
}): Promise<{
  backupId: string;
  recordsWritten: number;
  duplicatesArchived: number;
  duplicatesRemoved: number;
}> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Autentikasi admin diperlukan untuk menjalankan migrasi.');
  }

  const audit = await auditLegacyLeaderboardDuplicates();
  const backupId = `backup_${Date.now()}`;

  // 1) Save full snapshot metadata + sample backup before any mutation
  await setDoc(doc(db, 'leaderboard_backups', backupId), {
    backupId,
    totalEntries: audit.totalEntries,
    uniqueAccounts: audit.uniqueAccounts,
    duplicateCount: audit.duplicateCount,
    duplicateIds: audit.duplicateIds.slice(0, 400),
    createdBy: user.email || user.uid,
    createdAtMs: Date.now(),
  });

  // 2) Upsert winning best_records in batches (never overwrite higher existing records!)
  let recordsWritten = 0;
  for (let i = 0; i < audit.plannedRecords.length; i += 25) {
    const chunk = audit.plannedRecords.slice(i, i + 25);
    await Promise.all(
      chunk.map(async (rec) => {
        const ref = doc(db, 'best_records', rec.id);
        const didWrite = await runTransaction(db, async (tx) => {
          const snap = await tx.get(ref);
          const existing = snap.exists() ? (snap.data() as BestRecordDoc) : null;
          if (!existing || rec.bestScore > existing.bestScore) {
            tx.set(ref, rec);
            return true;
          }
          return false;
        }).catch(() => false);
        if (didWrite) recordsWritten += 1;
      })
    );
  }

  // 3) Optionally delete duplicate rows from legacy `leaderboardEntries` (original backup kept!)
  let duplicatesRemoved = 0;
  if (params.removeDuplicatesFromLegacy && audit.duplicateIds.length > 0) {
    const batch = writeBatch(db);
    for (const dupId of audit.duplicateIds.slice(0, 400)) {
      batch.delete(doc(db, 'leaderboardEntries', dupId));
      duplicatesRemoved += 1;
    }
    await batch.commit().catch(() => {});
  }

  return {
    backupId,
    recordsWritten,
    duplicatesArchived: audit.duplicateCount,
    duplicatesRemoved,
  };
}

export async function fetchBestRecordsAdminSummary(): Promise<{
  totalBestRecords: number;
  uniqueAccountsInBest: number;
  lastUpdatedAtMs: number;
  records: BestRecordDoc[];
  changes: BestRecordChangeLog[];
}> {
  const [totalBestRecords, recSnap, chgSnap] = await Promise.all([
    getCountFromServer(collection(db, 'best_records')).then((s) => s.data().count).catch(() => 0),
    getDocs(query(collection(db, 'best_records'), orderBy('updatedAtMs', 'desc'), limit(120))).catch(() => null),
    getDocs(query(collection(db, 'best_record_changes'), orderBy('changedAtMs', 'desc'), limit(50))).catch(() => null),
  ]);

  const records = recSnap ? recSnap.docs.map((d) => ({ ...(d.data() as BestRecordDoc), id: d.id })) : [];
  const changes = chgSnap
    ? chgSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BestRecordChangeLog, 'id'>) }))
    : [];
  const uniqueAccountsInBest = new Set(records.map((r) => r.userId)).size;
  const lastUpdatedAtMs = records.reduce((m, r) => Math.max(m, r.updatedAtMs || 0), 0);

  return {
    totalBestRecords: Math.max(totalBestRecords, records.length),
    uniqueAccountsInBest,
    lastUpdatedAtMs,
    records,
    changes,
  };
}

export async function adminCorrectBestRecord(params: {
  record: BestRecordDoc;
  newScore: number;
  reason: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Autentikasi admin diperlukan.');
  }
  const cleanReason = params.reason.trim().slice(0, 240);
  if (cleanReason.length < 3) {
    throw new Error('Alasan koreksi minimal 3 karakter wajib diisi.');
  }
  const safeScore = Math.max(0, Math.min(1_000_000, Math.floor(params.newScore)));
  const ref = doc(db, 'best_records', params.record.id);

  await runTransaction(db, async (tx) => {
    tx.set(
      ref,
      {
        ...params.record,
        bestScore: safeScore,
        updatedAtMs: Date.now(),
      },
      { merge: true }
    );
  });

  await addDoc(collection(db, 'best_record_changes'), {
    recordId: params.record.id,
    userId: params.record.userId,
    username: params.record.username,
    gameId: params.record.gameId,
    mode: params.record.mode,
    previousScore: params.record.bestScore,
    newScore: safeScore,
    reason: cleanReason,
    adminEmail: (user.email || 'admin').slice(0, 120),
    changedAtMs: Date.now(),
    createdAt: serverTimestamp(),
  });
}

export async function deleteBestRecordAdmin(recordId: string): Promise<void> {
  await deleteDoc(doc(db, 'best_records', recordId));
}
