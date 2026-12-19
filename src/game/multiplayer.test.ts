import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computePlayerAnswerUpdate,
  computeRemainingSeconds,
  generateRoomCode,
  getMultiplayerXpReward,
  haveAllPlayersAnswered,
  isValidRoomCodeFormat,
  normalizeRoomCode,
  resolveRoomQuestions,
  sortPlayersByRank,
} from './multiplayer';
import { LOCAL_QUESTIONS } from '../data/questions';
import { RoomPlayer } from '../types';

function makePlayer(overrides: Partial<RoomPlayer> = {}): RoomPlayer {
  return {
    uid: 'u1',
    displayName: 'Budi',
    avatarId: 'petir',
    score: 0,
    correctCount: 0,
    combo: 0,
    maxCombo: 0,
    lastAnsweredIndex: -1,
    lastAnswerCorrect: false,
    ready: true,
    ...overrides,
  };
}

test('room code generator and sanitizer produce valid 6-char uppercase codes', () => {
  const code = generateRoomCode('seed-test-1');
  assert.equal(code.length, 6);
  assert.equal(isValidRoomCodeFormat(code), true);
  assert.equal(normalizeRoomCode('ab-c 12#z'), 'ABC12Z');
  assert.equal(isValidRoomCodeFormat('12345'), false);
});

test('sortPlayersByRank orders by score, correctCount, maxCombo, then name', () => {
  const ranked = sortPlayersByRank([
    makePlayer({ uid: 'a', displayName: 'Zara', score: 300, correctCount: 2, maxCombo: 2 }),
    makePlayer({ uid: 'b', displayName: 'Andi', score: 450, correctCount: 3, maxCombo: 3 }),
    makePlayer({ uid: 'c', displayName: 'Bima', score: 300, correctCount: 3, maxCombo: 2 }),
  ]);
  assert.deepEqual(
    ranked.map((p) => p.uid),
    ['b', 'c', 'a']
  );
});

test('haveAllPlayersAnswered accurately tracks current round completion', () => {
  const p1 = makePlayer({ uid: '1', lastAnsweredIndex: 1 });
  const p2 = makePlayer({ uid: '2', lastAnsweredIndex: 0 });
  assert.equal(haveAllPlayersAnswered([p1, p2], 1), false);
  assert.equal(haveAllPlayersAnswered([p1, { ...p2, lastAnsweredIndex: 1 }], 1), true);
  assert.equal(haveAllPlayersAnswered([], 0), false);
});

test('resolveRoomQuestions preserves exact order from questionIds', () => {
  const ids = [LOCAL_QUESTIONS[3].id, LOCAL_QUESTIONS[0].id, LOCAL_QUESTIONS[7].id];
  const resolved = resolveRoomQuestions(ids, LOCAL_QUESTIONS);
  assert.deepEqual(
    resolved.map((q) => q.id),
    ids
  );
});

test('computePlayerAnswerUpdate and timer sync calculate accurate scores', () => {
  const q = LOCAL_QUESTIONS[0];
  const player = makePlayer({ score: 200, correctCount: 2, combo: 2, maxCombo: 2 });
  const rem = computeRemainingSeconds({
    timeLimit: q.timeLimit,
    roundStartedAtMs: 10000,
    nowMs: 10000 + q.timeLimit * 500,
  });
  assert.equal(Math.round(rem), Math.round(q.timeLimit / 2));

  const { patch } = computePlayerAnswerUpdate({
    player,
    question: q,
    selectedIndex: q.correctIndex,
    remainingTime: q.timeLimit,
    questionIndex: 2,
  });
  assert.equal(patch.combo, 3);
  assert.equal(patch.maxCombo, 3);
  assert.equal(patch.correctCount, 3);
  assert.equal(patch.score, 200 + 100 + 50 + 50);
  assert.equal(patch.lastAnsweredIndex, 2);
  assert.equal(patch.lastAnswerCorrect, true);

  const xp = getMultiplayerXpReward({
    rank: 1,
    totalPlayers: 2,
    score: patch.score,
    correctCount: 3,
    mode: 'duel',
  });
  assert.equal(xp, Math.round(patch.score * 0.1) + 30 + 60);
});
