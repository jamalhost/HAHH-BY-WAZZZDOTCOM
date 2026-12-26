import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  assignBalancedTeam,
  buildTrueFalseStatement,
  computeFamilyAwards,
  computeFamilyPoints,
  computeFamilyPointsV2,
  computeTeamStandings,
  extractNumericAnswer,
  isDoublePointsRound,
  isTypedAnswerMatch,
  normalizeTypedAnswer,
  pickFiftyFiftyEliminated,
  pickFirstBuzzer,
  pickRoundAnswerMode,
  pickVariantRoundMode,
  scoreClosestEstimateGuesses,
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

  it('maps new game variants to round modes while keeping classic/team/marathon intact', () => {
    assert.equal(pickVariantRoundMode('estimate', 'mcq', 0), 'estimate');
    assert.equal(pickVariantRoundMode('truefalse', 'typing', 1), 'truefalse');
    assert.equal(pickVariantRoundMode('steal', 'mcq', 2), 'buzzer');
    assert.equal(pickVariantRoundMode('classic', 'mix', 1), 'mcq');
    assert.equal(pickVariantRoundMode('team', 'mix', 2), 'typing');
  });

  it('balances teams and computes team standings accurately', () => {
    const p1 = { id: 'p1', displayName: 'A', avatarId: 'a', score: 100, correctCount: 1, streak: 1, joinedAtMs: 1, updatedAtMs: 1, teamId: 'merah' as const };
    const p2 = { id: 'p2', displayName: 'B', avatarId: 'b', score: 150, correctCount: 2, streak: 2, joinedAtMs: 2, updatedAtMs: 2, teamId: 'biru' as const };
    const p3 = { id: 'p3', displayName: 'C', avatarId: 'c', score: 120, correctCount: 1, streak: 1, joinedAtMs: 3, updatedAtMs: 3, teamId: 'merah' as const };
    assert.equal(assignBalancedTeam([p1, p2, p3], 2), 'biru');
    const standings = computeTeamStandings([p1, p2, p3], 2);
    assert.equal(standings[0].teamId, 'merah');
    assert.equal(standings[0].score, 220);
    assert.equal(standings[1].score, 150);
  });

  it('triggers 2x points on final 3 rounds and stacks steal + double power-up', () => {
    assert.equal(isDoublePointsRound({ roundIndex: 6, questionCount: 10, doublePointsFinal: true }), false);
    assert.equal(isDoublePointsRound({ roundIndex: 7, questionCount: 10, doublePointsFinal: true }), true);
    assert.equal(isDoublePointsRound({ roundIndex: 9, questionCount: 10, gameVariant: 'marathon' }), true);
    const pts = computeFamilyPointsV2({
      mode: 'buzzer',
      durationSec: 0,
      elapsedSec: 0,
      streakBefore: 0,
      isDoubleRound: true,
      usedDoublePowerUp: true,
      isSteal: true,
    });
    assert.equal(pts, (120 + 40) * 4);
  });

  it('scores closest estimate guesses and generates deterministic true/false + 50/50', () => {
    const num = extractNumericAnswer({
      id: 'q1',
      category: 'matematika',
      difficulty: 'mudah',
      question: '10 + 15?',
      options: ['20', '25 cm', '30', '35'],
      correctIndex: 1,
      explanation: '25',
    });
    assert.deepEqual(num, { value: 25, unit: 'cm' });

    const ranked = scoreClosestEstimateGuesses({
      target: 25,
      answers: [
        { playerId: 'a', displayName: 'A', avatarId: 'x', roundIndex: 0, roundMode: 'estimate', numericGuess: 22, isAutoCorrect: false, submittedAtMs: 10 },
        { playerId: 'b', displayName: 'B', avatarId: 'x', roundIndex: 0, roundMode: 'estimate', numericGuess: 25, isAutoCorrect: true, submittedAtMs: 20 },
        { playerId: 'c', displayName: 'C', avatarId: 'x', roundIndex: 0, roundMode: 'estimate', numericGuess: 30, isAutoCorrect: false, submittedAtMs: 30 },
      ],
    });
    assert.equal(ranked[0].playerId, 'b');
    assert.equal(ranked[0].points, 180);
    assert.equal(ranked[1].playerId, 'a');
    assert.equal(ranked[1].points, 90);

    const tf = buildTrueFalseStatement(
      { id: 'q_tf_1', category: 'umum', difficulty: 'mudah', question: 'Ibu kota?', options: ['Jakarta', 'Bandung', 'Medan', 'Solo'], correctIndex: 0, explanation: 'Jakarta' },
      0
    );
    assert.ok(tf.statement.length > 5);
    assert.equal(tf.shownOption === 'Jakarta', tf.isTrue);

    const elim = pickFiftyFiftyEliminated(2, 'seed_1');
    assert.equal(elim.length, 2);
    assert.equal(elim.includes(2), false);

    const awards = computeFamilyAwards([
      { id: '1', displayName: 'Venn', avatarId: 'a', score: 500, correctCount: 5, streak: 3, maxStreak: 4, stealCount: 2, fastCount: 3, joinedAtMs: 1, updatedAtMs: 1 },
    ]);
    assert.ok(awards.length >= 3);
  });
});

