import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSessionQuestions,
  calculateAnswerScore,
  calculateXpEarned,
  computeLevelFromXp,
  evaluateNewAchievements,
  getComboBonus,
  maxTheoreticalScore,
} from './engine';
import { LOCAL_QUESTIONS } from '../data/questions';
import { createDefaultProgress } from './storage';

test('local question bank has at least 200 unique valid Indonesian questions', () => {
  assert.ok(LOCAL_QUESTIONS.length >= 200, `Expected >= 200 questions, got ${LOCAL_QUESTIONS.length}`);
  const ids = new Set<string>();
  const categories = new Set<string>();

  for (const q of LOCAL_QUESTIONS) {
    assert.ok(q.id.length > 0, 'Question ID must not be empty');
    assert.equal(ids.has(q.id), false, `Duplicate question ID: ${q.id}`);
    ids.add(q.id);
    assert.ok(q.question.trim().length > 5, `Question text too short: ${q.id}`);
    assert.equal(q.options.length, 4, `Expected 4 options on ${q.id}`);
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3, `Invalid correctIndex on ${q.id}`);
    assert.ok(q.explanation.trim().length > 5, `Missing explanation on ${q.id}`);
    assert.ok(q.timeLimit >= 5 && q.timeLimit <= 30, `Unreasonable timeLimit on ${q.id}`);
    categories.add(q.category);
  }
  assert.equal(categories.size, 13, 'Expected all 13 categories (including inggris) to be populated');
});

test('scoring gives 100 base, up to 50 speed bonus, 50 at 3-combo, 100 at 5-combo', () => {
  const sample = LOCAL_QUESTIONS[0];
  const fullSpeed = calculateAnswerScore({
    question: sample,
    selectedIndex: sample.correctIndex,
    remainingTime: sample.timeLimit,
    previousCombo: 0,
  });
  assert.equal(fullSpeed.isCorrect, true);
  assert.equal(fullSpeed.basePoints, 100);
  assert.equal(fullSpeed.speedBonus, 50);
  assert.equal(fullSpeed.comboBonus, 0);
  assert.equal(fullSpeed.totalPoints, 150);
  assert.equal(fullSpeed.comboAfter, 1);

  const combo3 = calculateAnswerScore({
    question: sample,
    selectedIndex: sample.correctIndex,
    remainingTime: sample.timeLimit / 2,
    previousCombo: 2,
  });
  assert.equal(combo3.speedBonus, 25);
  assert.equal(combo3.comboBonus, 50);
  assert.equal(combo3.totalPoints, 175);
  assert.equal(combo3.comboAfter, 3);

  const combo5 = calculateAnswerScore({
    question: sample,
    selectedIndex: sample.correctIndex,
    remainingTime: 0,
    previousCombo: 4,
  });
  assert.equal(combo5.speedBonus, 0);
  assert.equal(combo5.comboBonus, 100);
  assert.equal(combo5.totalPoints, 200);
  assert.equal(combo5.comboAfter, 5);
  assert.equal(getComboBonus(10), 100);
});

test('wrong answer or timeout resets combo and gives 0 points', () => {
  const sample = LOCAL_QUESTIONS[0];
  const wrongIdx = ((sample.correctIndex + 1) % 4) as 0 | 1 | 2 | 3;
  const wrong = calculateAnswerScore({
    question: sample,
    selectedIndex: wrongIdx,
    remainingTime: sample.timeLimit,
    previousCombo: 4,
  });
  assert.equal(wrong.isCorrect, false);
  assert.equal(wrong.timedOut, false);
  assert.equal(wrong.totalPoints, 0);
  assert.equal(wrong.comboAfter, 0);

  const timeout = calculateAnswerScore({
    question: sample,
    selectedIndex: null,
    remainingTime: 0,
    previousCombo: 2,
  });
  assert.equal(timeout.isCorrect, false);
  assert.equal(timeout.timedOut, true);
  assert.equal(timeout.totalPoints, 0);
  assert.equal(timeout.comboAfter, 0);
});

test('sessions never repeat questions and daily mode is deterministic per dateKey', () => {
  const solo = buildSessionQuestions({
    pool: LOCAL_QUESTIONS,
    mode: 'solo',
    count: 10,
  });
  assert.equal(solo.length, 10);
  assert.equal(new Set(solo.map((q) => q.id)).size, 10);

  const dailyA = buildSessionQuestions({
    pool: LOCAL_QUESTIONS,
    mode: 'daily',
    dailyKey: '2026-12-19',
  });
  const dailyB = buildSessionQuestions({
    pool: LOCAL_QUESTIONS,
    mode: 'daily',
    dailyKey: '2026-12-19',
  });
  const dailyOther = buildSessionQuestions({
    pool: LOCAL_QUESTIONS,
    mode: 'daily',
    dailyKey: '2026-12-20',
  });
  assert.deepEqual(
    dailyA.map((q) => q.id),
    dailyB.map((q) => q.id)
  );
  assert.notDeepEqual(
    dailyA.map((q) => q.id),
    dailyOther.map((q) => q.id)
  );
});

test('level, XP, achievements, and max score sanity check', () => {
  const lvl1 = computeLevelFromXp(0);
  assert.equal(lvl1.level, 1);
  const lvl3 = computeLevelFromXp(650);
  assert.equal(lvl3.level, 3);
  assert.equal(lvl3.currentXpInLevel, 50);

  const xp = calculateXpEarned({ mode: 'daily', score: 900, correctCount: 7, totalQuestions: 7 });
  assert.equal(xp, 90 + 70 + 50 + 40);

  const baseProgress = createDefaultProgress();
  const newly = evaluateNewAchievements({
    progress: baseProgress,
    mode: 'daily',
    score: 1200,
    correctCount: 7,
    totalQuestions: 7,
    maxCombo: 7,
    updatedCategoriesPlayed: ['logika', 'absurd', 'budaya', 'meme', 'observasi', 'refleks', 'umum', 'kata'],
    updatedGamesPlayed: 10,
  });
  assert.ok(newly.includes('first_game'));
  assert.ok(newly.includes('combo_5'));
  assert.ok(newly.includes('perfect_round'));
  assert.ok(newly.includes('score_1000'));
  assert.ok(newly.includes('daily_player'));
  assert.ok(newly.includes('explorer'));
  assert.ok(newly.includes('veteran_10'));

  assert.equal(maxTheoreticalScore(10, 10), 10 * 150 + 150 + 200 + 150);
});
