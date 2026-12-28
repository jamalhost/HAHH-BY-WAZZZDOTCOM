import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateTeamScores,
  applyDailySpinResult,
  assignPlayersToTeams,
  awardTournamentMedal,
  buildWeeklyAccuracySeries,
  canSpinToday,
  createDefaultExtraAppearance,
  DAILY_SPIN_SEGMENTS,
  openMysteryBox,
  pickSpinSegment,
  playlistToQuizQuestions,
  sanitizePlaylistCode,
  validateCustomPlaylist,
} from './featuresStore';
import { createDefaultWallet } from './upgradeStore';

test('daily spin wheel enforces once-per-day cooldown and awards coins', () => {
  const state = {
    lastSpinDateKey: null,
    totalSpins: 0,
    totalCoinsWon: 0,
    lastRewardCoins: 0,
    lastSpinAtMs: 0,
  };
  const wallet = createDefaultWallet();
  assert.equal(canSpinToday(state, '2026-12-28'), true);

  const pick = pickSpinSegment(() => 0.99);
  assert.equal(pick.segment.coins, DAILY_SPIN_SEGMENTS[DAILY_SPIN_SEGMENTS.length - 1].coins);

  const res = applyDailySpinResult(state, wallet, pick.segment, '2026-12-28', 1000);
  assert.equal(canSpinToday(res.nextState, '2026-12-28'), false);
  assert.equal(canSpinToday(res.nextState, '2026-12-29'), true);
  assert.equal(res.nextWallet.coins, wallet.coins + pick.segment.coins);
  assert.equal(res.nextState.totalSpins, 1);
});

test('mystery box unlocks item, handles duplicates with coin refund, and guards balance', () => {
  const poorWallet = { ...createDefaultWallet(), coins: 50 };
  const fail = openMysteryBox(poorWallet, 'silver', [], () => 0.2);
  assert.equal(fail.ok, false);

  const richWallet = { ...createDefaultWallet(), coins: 2000 };
  const first = openMysteryBox(richWallet, 'mythic', [], () => 0.5);
  assert.equal(first.ok, true);
  assert.ok(first.item);
  assert.equal(first.item.isAnimated, true);
  assert.equal(first.isDuplicate, false);
  assert.ok(first.wallet.ownedIds.includes(first.item.id));

  // Duplicate pull should refund coins
  const dupWallet = { ...first.wallet, coins: 1000 };
  const second = openMysteryBox(dupWallet, 'mythic', [], () => 0.5);
  assert.equal(second.ok, true);
  assert.equal(second.isDuplicate, true);
  assert.ok((second.refundCoins || 0) > 0);
  assert.equal(second.wallet.coins, 1000 - 650 + (second.refundCoins || 0));
});

test('custom playlist validation, code sanitization, and conversion to questions work safely', () => {
  assert.equal(sanitizePlaylistCode('pl-a1b2!'), 'PLA1B2');
  assert.equal(validateCustomPlaylist({ title: 'ab', questions: [] }).valid, false);
  const valid = validateCustomPlaylist({
    title: 'Kuis Keluarga Seru',
    questions: [
      { question: 'Ibu kota Indonesia adalah?', options: ['Jakarta', 'Bandung', 'Medan', 'Bali'], correctIndex: 0 },
      { question: '2 + 2 berapa ya?', options: ['3', '4', '5', '6'], correctIndex: 1 },
    ],
  });
  assert.equal(valid.valid, true);

  const converted = playlistToQuizQuestions({
    code: 'PLABCD',
    title: 'Kuis Keluarga Seru',
    description: '',
    category: 'umum',
    difficulty: 'mudah',
    authorName: 'Host',
    questions: [
      { question: 'Ibu kota Indonesia?', options: ['Jakarta', 'Bandung', 'Medan', 'Bali'], correctIndex: 0 },
    ],
    createdAtMs: 1,
    updatedAtMs: 1,
  });
  assert.equal(converted.length, 1);
  assert.equal(converted[0].options[0], 'Jakarta');
});

test('team assignment assigns captains and aggregates combined scores accurately', () => {
  const members = assignPlayersToTeams(['A', 'B', 'C', 'D', 'E'], 2);
  assert.equal(members.length, 5);
  assert.equal(members.filter((m) => m.isCaptain).length, 2);

  const standings = aggregateTeamScores(
    [
      { teamId: 'merah', score: 120 },
      { teamId: 'biru', score: 200 },
      { teamId: 'merah', score: 180 },
    ],
    2
  );
  assert.equal(standings[0].teamId, 'merah');
  assert.equal(standings[0].score, 300);
  assert.equal(standings[1].score, 200);
});

test('tournament medals and weekly accuracy series compute properly', () => {
  const prefs = awardTournamentMedal(createDefaultExtraAppearance(), 'Piala Akhir Tahun', 1);
  assert.equal(prefs.medals.length, 1);
  assert.equal(prefs.medals[0].rank, 1);

  const now = new Date('2026-12-28T10:00:00Z');
  const series = buildWeeklyAccuracySeries(
    [
      { id: 'h1', mode: 'solo', score: 400, correctCount: 8, totalQuestions: 10, maxCombo: 4, playedAt: '2026-12-28T08:00:00Z' },
      { id: 'h2', mode: 'solo', score: 200, correctCount: 5, totalQuestions: 10, maxCombo: 2, playedAt: '2026-12-26T08:00:00Z' },
    ],
    now
  );
  assert.equal(series.length, 7);
  assert.equal(series[6].accuracy, 80);
  assert.equal(series[4].accuracy, 50);
});
