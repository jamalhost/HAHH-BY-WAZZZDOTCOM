import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BestRecordDoc,
  buildBestRecordId,
  decideBestRecordUpdate,
  getPeriodKeys,
  planLegacyMigration,
  sortAndRankBestRecords,
} from './bestRecords.ts';

function makeRecord(overrides: Partial<BestRecordDoc>): BestRecordDoc {
  return {
    id: buildBestRecordId({
      userId: overrides.userId || 'u1',
      gameId: overrides.gameId || 'quiz',
      mode: overrides.mode || 'solo',
      categoryId: overrides.categoryId || 'semua',
      periodType: overrides.periodType || 'all',
      periodKey: overrides.periodKey || 'all',
    }),
    userId: 'u1',
    username: 'Venn',
    avatarId: 'zap',
    gameId: 'quiz',
    mode: 'solo',
    categoryId: 'semua',
    periodType: 'all',
    periodKey: 'all',
    metricType: 'score',
    bestScore: 1000,
    achievedAtMs: 1000,
    updatedAtMs: 1000,
    createdAtMs: 1000,
    ...overrides,
  };
}

test('one account playing multiple times only keeps highest score and rejects lower score', () => {
  let current: BestRecordDoc | null = null;
  const runs = [8500, 10000, 7000, 9999, 10000, 11200, 500];

  for (let i = 0; i < runs.length; i++) {
    const score = runs[i];
    const decision = decideBestRecordUpdate(current, {
      bestScore: score,
      metricType: 'score',
      achievedAtMs: 1000 + i * 100,
      username: 'Venn',
      avatarId: 'zap',
    });
    if (decision.shouldWrite) {
      current = makeRecord({
        userId: 'venn',
        bestScore: score,
        achievedAtMs: 1000 + i * 100,
      });
    }
  }

  assert.ok(current);
  assert.equal(current.bestScore, 11200);
  assert.equal(current.achievedAtMs, 1500);
});

test('same account can have separate records across different games, modes, categories, and periods', () => {
  const idQuizSolo = buildBestRecordId({
    userId: 'venn',
    gameId: 'quiz',
    mode: 'solo',
    categoryId: 'semua',
    periodType: 'all',
    periodKey: 'all',
  });
  const idQuizLogic = buildBestRecordId({
    userId: 'venn',
    gameId: 'quiz',
    mode: 'solo',
    categoryId: 'logika',
    periodType: 'all',
    periodKey: 'all',
  });
  const idChess = buildBestRecordId({
    userId: 'venn',
    gameId: 'chess',
    mode: 'ranked',
    categoryId: 'semua',
    periodType: 'all',
    periodKey: 'all',
  });
  const idWeekly = buildBestRecordId({
    userId: 'venn',
    gameId: 'quiz',
    mode: 'solo',
    categoryId: 'semua',
    periodType: 'weekly',
    periodKey: '2026-W52',
  });
  const idMonthly = buildBestRecordId({
    userId: 'venn',
    gameId: 'quiz',
    mode: 'solo',
    categoryId: 'semua',
    periodType: 'monthly',
    periodKey: '2026-12',
  });

  const ids = new Set([idQuizSolo, idQuizLogic, idChess, idWeekly, idMonthly]);
  assert.equal(ids.size, 5);
});

test('Chess rating updates replace previous rating even if rating decreases', () => {
  const existing = makeRecord({
    userId: 'venn',
    gameId: 'chess',
    mode: 'ranked',
    metricType: 'rating',
    bestScore: 1280,
  });

  const down = decideBestRecordUpdate(existing, {
    bestScore: 1264,
    metricType: 'rating',
    achievedAtMs: 5000,
    username: 'Venn',
    avatarId: 'zap',
  });
  assert.equal(down.shouldWrite, true);
  assert.equal(down.reason, 'rating_sync');

  const same = decideBestRecordUpdate(existing, {
    bestScore: 1280,
    metricType: 'rating',
    achievedAtMs: 6000,
    username: 'Venn',
    avatarId: 'zap',
  });
  assert.equal(same.shouldWrite, false);
});

test('sortAndRankBestRecords deduplicates, sorts desc, breaks ties by earliest time, and assigns consecutive ranks', () => {
  const ranked = sortAndRankBestRecords([
    makeRecord({ userId: 'venn', username: 'Venn', bestScore: 10000, achievedAtMs: 200 }),
    makeRecord({ userId: 'venn', username: 'Venn', bestScore: 8500, achievedAtMs: 100 }),
    makeRecord({ userId: 'a', username: 'PlayerA', bestScore: 9500, achievedAtMs: 150 }),
    makeRecord({ userId: 'b', username: 'PlayerB', bestScore: 9500, achievedAtMs: 100 }),
    makeRecord({ userId: 'c', username: 'PlayerC', bestScore: 7000, achievedAtMs: 300 }),
  ]);

  assert.equal(ranked.length, 4);
  assert.deepEqual(
    ranked.map((r) => [r.rank, r.username, r.bestScore]),
    [
      [1, 'Venn', 10000],
      [2, 'PlayerB', 9500], // earlier timestamp wins tie!
      [3, 'PlayerA', 9500],
      [4, 'PlayerC', 7000],
    ]
  );
});

test('period keys roll over cleanly across WIB daily, weekly, and monthly boundaries', () => {
  const sunNov29 = getPeriodKeys(Date.UTC(2026, 10, 29, 16, 59, 0)); // 23:59 WIB Sunday Nov 29
  const monNov30Start = getPeriodKeys(Date.UTC(2026, 10, 29, 17, 1, 0)); // 00:01 WIB Monday Nov 30
  const nov30 = getPeriodKeys(Date.UTC(2026, 10, 30, 16, 59, 0)); // 23:59 WIB Monday Nov 30
  const dec01 = getPeriodKeys(Date.UTC(2026, 10, 30, 17, 1, 0)); // 00:01 WIB Tuesday Dec 1

  assert.equal(sunNov29.dailyKey, '2026-11-29');
  assert.equal(monNov30Start.dailyKey, '2026-11-30');
  assert.notEqual(sunNov29.weeklyKey, monNov30Start.weeklyKey);
  assert.equal(nov30.dailyKey, '2026-11-30');
  assert.equal(dec01.dailyKey, '2026-12-01');
  assert.equal(nov30.monthlyKey, '2026-11');
  assert.equal(dec01.monthlyKey, '2026-12');
  assert.equal(nov30.weeklyKey, dec01.weeklyKey); // Both in ISO week 2026-W49
});

test('planLegacyMigration deduplicates legacy entries cleanly and preserves highest record per account', () => {
  const legacy = [
    { id: 'r1', uid: 'venn', displayName: 'Venn', avatarId: 'a', mode: 'solo' as const, score: 10000, correctCount: 10, totalQuestions: 10, maxCombo: 10, durationSec: 20, createdAt: '2026-12-10T10:00:00Z' },
    { id: 'r2', uid: 'venn', displayName: 'Venn', avatarId: 'a', mode: 'solo' as const, score: 8500, correctCount: 8, totalQuestions: 10, maxCombo: 5, durationSec: 25, createdAt: '2026-12-10T11:00:00Z' },
    { id: 'r3', uid: 'venn', displayName: 'Venn', avatarId: 'a', mode: 'solo' as const, score: 7000, correctCount: 7, totalQuestions: 10, maxCombo: 4, durationSec: 30, createdAt: '2026-12-10T12:00:00Z' },
    { id: 'r4', uid: 'pA', displayName: 'PlayerA', avatarId: 'b', mode: 'solo' as const, score: 9500, correctCount: 9, totalQuestions: 10, maxCombo: 7, durationSec: 22, createdAt: '2026-12-10T10:00:00Z' },
    { id: 'r5', uid: 'pA', displayName: 'PlayerA', avatarId: 'b', mode: 'solo' as const, score: 6000, correctCount: 6, totalQuestions: 10, maxCombo: 3, durationSec: 35, createdAt: '2026-12-10T12:00:00Z' },
    { id: 'r6', uid: 'venn', displayName: 'Venn', avatarId: 'a', mode: 'daily' as const, score: 5000, correctCount: 5, totalQuestions: 7, maxCombo: 3, durationSec: 20, dailyKey: '2026-12-10', createdAt: '2026-12-10T10:00:00Z' },
  ];

  const plan = planLegacyMigration(legacy);
  assert.equal(plan.totalEntries, 6);
  assert.equal(plan.uniqueAccounts, 2);
  assert.equal(plan.duplicateCount, 3); // r2, r3, r5
  assert.deepEqual(plan.duplicateIds.sort(), ['r2', 'r3', 'r5']);

  const allTimeSolo = plan.bestRecords.filter(
    (r) => r.gameId === 'quiz' && r.mode === 'solo' && r.periodType === 'all'
  );
  assert.equal(allTimeSolo.length, 2);
  assert.equal(allTimeSolo.find((r) => r.userId === 'venn')?.bestScore, 10000);
  assert.equal(allTimeSolo.find((r) => r.userId === 'pA')?.bestScore, 9500);
});
