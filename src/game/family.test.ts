import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeFamilyPoints,
  isTypedAnswerMatch,
  normalizeTypedAnswer,
  pickFirstBuzzer,
  pickRoundAnswerMode,
  sortFamilyPlayers,
  tallyVotes,
} from './family';

describe('Mode Keluarga pure logic', () => {
  it('rotates round modes in mix mode and honors fixed modes', () => {
    assert.equal(pickRoundAnswerMode('buzzer', 0), 'buzzer');
    assert.equal(pickRoundAnswerMode('mcq', 2), 'mcq');
    assert.equal(pickRoundAnswerMode('typing', 1), 'typing');
    assert.equal(pickRoundAnswerMode('mix', 0), 'buzzer');
    assert.equal(pickRoundAnswerMode('mix', 1), 'mcq');
    assert.equal(pickRoundAnswerMode('mix', 2), 'typing');
    assert.equal(pickRoundAnswerMode('mix', 3), 'buzzer');
  });

  it('normalizes and fuzzily matches typed answers while rejecting numeric mismatches', () => {
    assert.equal(normalizeTypedAnswer('  Jakarta, DKI! '), 'jakarta dki');
    assert.equal(isTypedAnswerMatch('jakarta', 'Jakarta'), true);
    assert.equal(isTypedAnswerMatch('jakrta', 'Jakarta'), true); // 1 char typo
    assert.equal(isTypedAnswerMatch('indonesia', 'Indonesya'), true);
    assert.equal(isTypedAnswerMatch('1945', '1945'), true);
    assert.equal(isTypedAnswerMatch('1946', '1945'), false); // numeric mismatch MUST fail
    assert.equal(isTypedAnswerMatch('surabaya', 'Jakarta'), false);
    assert.equal(isTypedAnswerMatch('', 'Jakarta'), false);
  });

  it('picks earliest non-blocked buzzer deterministically', () => {
    const winner = pickFirstBuzzer(
      [
        { playerId: 'p2', displayName: 'Budi', avatarId: 'a', buzzedAtMs: 1200 },
        { playerId: 'p1', displayName: 'Ani', avatarId: 'b', buzzedAtMs: 1100 },
        { playerId: 'p3', displayName: 'Caca', avatarId: 'c', buzzedAtMs: 1150 },
      ],
      ['p1']
    );
    assert.equal(winner?.playerId, 'p3');
  });

  it('tallies latest vote per voter for current round and target', () => {
    const res = tallyVotes(
      [
        { voterId: 'v1', voterName: 'A', targetPlayerId: 'p1', roundIndex: 0, verdict: 'no', votedAtMs: 1 },
        { voterId: 'v1', voterName: 'A', targetPlayerId: 'p1', roundIndex: 0, verdict: 'yes', votedAtMs: 2 },
        { voterId: 'v2', voterName: 'B', targetPlayerId: 'p1', roundIndex: 0, verdict: 'yes', votedAtMs: 3 },
        { voterId: 'v3', voterName: 'C', targetPlayerId: 'p1', roundIndex: 0, verdict: 'no', votedAtMs: 4 },
        { voterId: 'v4', voterName: 'D', targetPlayerId: 'p2', roundIndex: 0, verdict: 'no', votedAtMs: 5 },
      ],
      'p1',
      0
    );
    assert.deepEqual(res, { yes: 2, no: 1, total: 3, verdict: 'yes' });
  });

  it('sorts leaderboard by score then correct count then streak', () => {
    const sorted = sortFamilyPlayers([
      { id: '1', displayName: 'B', avatarId: 'x', score: 200, correctCount: 2, streak: 1, joinedAtMs: 1, updatedAtMs: 1 },
      { id: '2', displayName: 'A', avatarId: 'x', score: 300, correctCount: 3, streak: 2, joinedAtMs: 2, updatedAtMs: 2 },
      { id: '3', displayName: 'C', avatarId: 'x', score: 200, correctCount: 3, streak: 1, joinedAtMs: 3, updatedAtMs: 3 },
    ]);
    assert.deepEqual(sorted.map((p) => p.id), ['2', '3', '1']);
  });

  it('computes points with speed bonus when durationSec > 0 and base points when unlimited', () => {
    const fast = computeFamilyPoints({ mode: 'buzzer', durationSec: 20, elapsedSec: 2, streakBefore: 2 });
    const unlimited = computeFamilyPoints({ mode: 'typing', durationSec: 0, elapsedSec: 50, streakBefore: 0 });
    assert.ok(fast > 150);
    assert.equal(unlimited, 130);
  });
});
