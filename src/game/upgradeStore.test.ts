import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildNusantaraQuestions,
  INDONESIA_PROVINCES,
  NUSANTARA_REGIONS,
} from '../data/atlasNusantara.ts';
import {
  EMOJI_REBUS_ITEMS,
  SVG_SILHOUETTE_ITEMS,
  SYNTH_MELODY_ITEMS,
} from '../data/mediaQuizBank.ts';
import {
  applyAnswersToSmartReview,
  buyCosmeticItem,
  buyCustomBadge,
  calculateCoinsEarned,
  computeCategoryAccuracyStats,
  COSMETIC_CATALOG,
  createDefaultWallet,
  createEmptySmartReview,
  CUSTOM_BADGE_ID,
  CUSTOM_BADGE_PRICE,
  equipCosmeticItem,
  getCustomBadgeAnimClass,
  getDueReviewQuestionIds,
  normalizeCustomBadgeAnimation,
  searchGlobalItems,
  validateCommunityQuestion,
} from './upgradeStore.ts';

test('Atlas Nusantara covers all 38 Indonesian provinces across 7 regions', () => {
  assert.equal(INDONESIA_PROVINCES.length, 38);
  const ids = new Set(INDONESIA_PROVINCES.map((p) => p.id));
  assert.equal(ids.size, 38);
  for (const r of NUSANTARA_REGIONS) {
    assert.ok(INDONESIA_PROVINCES.some((p) => p.region === r), `Missing region ${r}`);
  }
  const qs = buildNusantaraQuestions('mix', 'semua', 10, 42);
  assert.equal(qs.length, 10);
  for (const q of qs) {
    assert.equal(q.options.length, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3);
  }
});

test('Media quiz banks have valid items with unique options bounds', () => {
  assert.ok(EMOJI_REBUS_ITEMS.length >= 15);
  assert.ok(SVG_SILHOUETTE_ITEMS.length >= 10);
  assert.ok(SYNTH_MELODY_ITEMS.length >= 6);
  for (const item of [...EMOJI_REBUS_ITEMS, ...SVG_SILHOUETTE_ITEMS, ...SYNTH_MELODY_ITEMS]) {
    assert.equal(item.options.length, 4);
    assert.ok(item.correctIndex >= 0 && item.correctIndex <= 3);
  }
});

test('Cosmetic shop handles coins, purchase, duplicate guard, and equip safely', () => {
  const wallet = createDefaultWallet();
  assert.equal(wallet.coins, 200);
  const earned = calculateCoinsEarned(8, 10, true);
  assert.equal(earned, 10 + 40 + 20 + 30);

  const tooExpensive = buyCosmeticItem(wallet, 'badge_sultan');
  assert.equal(tooExpensive.ok, false);

  const bought = buyCosmeticItem(wallet, 'frame_electric');
  assert.equal(bought.ok, true);
  assert.equal(bought.wallet.coins, 80);
  assert.equal(bought.wallet.equipped.frame, 'frame_electric');

  const dup = buyCosmeticItem(bought.wallet, 'frame_electric');
  assert.equal(dup.ok, false);

  const reequipped = equipCosmeticItem(bought.wallet, 'frame_default');
  assert.equal(reequipped.equipped.frame, 'frame_default');
});

test('Expanded cosmetic catalog has rich static and animated items with unique IDs across all slots', () => {
  const ids = new Set(COSMETIC_CATALOG.map((c) => c.id));
  assert.equal(ids.size, COSMETIC_CATALOG.length, 'Duplicate cosmetic ID detected');
  assert.ok(COSMETIC_CATALOG.length >= 160);

  for (const slot of ['frame', 'tv_theme', 'profile_theme', 'chat_badge'] as const) {
    const inSlot = COSMETIC_CATALOG.filter((c) => c.slot === slot);
    const staticCount = inSlot.filter((c) => !c.isAnimated).length;
    const animCount = inSlot.filter((c) => Boolean(c.isAnimated)).length;
    assert.ok(staticCount >= 20, `${slot} static count ${staticCount} < 20`);
    assert.ok(animCount >= 16, `${slot} animated count ${animCount} < 16`);
  }

  const richWallet = { ...createDefaultWallet(), coins: CUSTOM_BADGE_PRICE + 50 };
  const customRes = buyCustomBadge(richWallet, {
    text: 'raja kuis',
    bgHex: '#111827',
    textHex: '#FACC15',
    animation: 'rgb',
  });
  assert.equal(customRes.ok, true);
  assert.equal(customRes.wallet.equipped.chat_badge, CUSTOM_BADGE_ID);
  assert.equal(customRes.wallet.customBadge?.text, 'RAJA KUIS');
  assert.equal(customRes.wallet.customBadge?.animation, 'rgb');
  assert.ok(getCustomBadgeAnimClass('rgb').includes('cos-cbadge-rgb'));
  assert.equal(normalizeCustomBadgeAnimation('invalid_fx'), 'none');
});

test('Smart review tracks wrong answers and masters after 2 consecutive correct reviews', () => {
  let state = createEmptySmartReview();
  state = applyAnswersToSmartReview(
    state,
    [
      {
        questionId: 'q1',
        category: 'logika',
        difficulty: 'sedang',
        selectedIndex: 1,
        correctIndex: 0,
        isCorrect: false,
        timedOut: false,
        remainingTime: 5,
        timeLimit: 12,
        basePoints: 0,
        speedBonus: 0,
        comboBonus: 0,
        totalPoints: 0,
        comboAfter: 0,
      },
    ],
    1000
  );
  assert.deepEqual(getDueReviewQuestionIds(state, 5), ['q1']);

  // First correct review keeps it with streak 1
  state = applyAnswersToSmartReview(
    state,
    [
      {
        questionId: 'q1',
        category: 'logika',
        difficulty: 'sedang',
        selectedIndex: 0,
        correctIndex: 0,
        isCorrect: true,
        timedOut: false,
        remainingTime: 8,
        timeLimit: 12,
        basePoints: 100,
        speedBonus: 30,
        comboBonus: 0,
        totalPoints: 130,
        comboAfter: 1,
      },
    ],
    2000
  );
  assert.equal(state.records.q1.streakCorrect, 1);

  // Second consecutive correct removes it (mastered!)
  state = applyAnswersToSmartReview(
    state,
    [
      {
        questionId: 'q1',
        category: 'logika',
        difficulty: 'sedang',
        selectedIndex: 0,
        correctIndex: 0,
        isCorrect: true,
        timedOut: false,
        remainingTime: 10,
        timeLimit: 12,
        basePoints: 100,
        speedBonus: 40,
        comboBonus: 0,
        totalPoints: 140,
        comboAfter: 2,
      },
    ],
    3000
  );
  assert.equal(state.records.q1, undefined);

  const stats = computeCategoryAccuracyStats(state);
  assert.equal(stats.length, 1);
  assert.equal(stats[0].category, 'logika');
  assert.equal(stats[0].accuracy, 67);
  assert.equal(stats[0].fastestSec, 2);
});

test('Global search matches modes and Nusantara provinces accurately', () => {
  const hits = searchGlobalItems('rendang');
  assert.ok(hits.some((h) => h.group === 'Atlas Nusantara' && h.title.includes('Sumatera Barat')));
  const modeHits = searchGlobalItems('modern');
  assert.ok(modeHits.some((h) => h.route === 'settings'));
});

test('Community question validator blocks duplicate options and short prompts', () => {
  assert.equal(
    validateCommunityQuestion({
      question: 'Pendek?',
      options: ['A', 'B', 'C', 'D'],
      correctIndex: 0,
      explanation: 'Penjelasan cukup panjang.',
      category: 'umum',
      difficulty: 'mudah',
    }).valid,
    false
  );
  assert.equal(
    validateCommunityQuestion({
      question: 'Siapa pencipta lagu Indonesia Raya?',
      options: ['W.R. Supratman', 'w.r. supratman', 'Ismail Marzuki', 'Ibu Sud'],
      correctIndex: 0,
      explanation: 'Lagu kebangsaan diciptakan oleh Wage Rudolf Supratman.',
      category: 'sejarah',
      difficulty: 'mudah',
    }).valid,
    false
  );
  assert.equal(
    validateCommunityQuestion({
      question: 'Siapa pencipta lagu Indonesia Raya?',
      options: ['W.R. Supratman', 'C. Simanjuntak', 'Ismail Marzuki', 'Ibu Sud'],
      correctIndex: 0,
      explanation: 'Wage Rudolf Supratman memperdengarkan lagu ini pada Sumpah Pemuda 1928.',
      category: 'sejarah',
      difficulty: 'mudah',
    }).valid,
    true
  );
});
