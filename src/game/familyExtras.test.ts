import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildProgressiveClues,
  clampWager,
  computeAiRoundPoints,
  computeBombFuseSec,
  computeBombNextHolder,
  computeWagerOutcome,
  detectLeaderComeback,
  generateHostPin,
  maskAnswerText,
  pickPollPrompt,
  pickWheelSpin,
  sanitizeCustomQuestion,
  tallyPollVotes,
  verifyHostPin,
  WHEEL_SEGMENTS,
} from './familyExtras';

test('pickWheelSpin always lands on a valid segment and rotates forward', () => {
  const spin1 = pickWheelSpin(42, 0);
  assert.ok(WHEEL_SEGMENTS.some((s) => s.id === spin1.segment.id));
  assert.ok(spin1.targetRotationDeg >= 1800);

  const spin2 = pickWheelSpin(99, spin1.targetRotationDeg);
  assert.ok(spin2.targetRotationDeg > spin1.targetRotationDeg + 1700);
});

test('maskAnswerText reveals progressively without spoiling at stage 1', () => {
  assert.equal(maskAnswerText('Jakarta', 1), '_ _ _ _ _ _ _');
  assert.equal(maskAnswerText('Jakarta', 2), 'J _ _ _ _ _ _');
  const stage3 = maskAnswerText('Jakarta', 3);
  assert.ok(stage3.startsWith('J'));
  assert.ok(stage3.endsWith('A'));
  assert.ok(stage3.includes('_'));
});

test('buildProgressiveClues returns decreasing points 180 -> 120 -> 70', () => {
  const src = {
    question: 'Ibu kota Indonesia?',
    options: ['Bandung', 'Jakarta', 'Surabaya', 'Medan'],
    answerIndex: 1,
    category: 'Geografi',
    explanation: 'Kota pelabuhan besar di Jawa.',
  };
  const s1 = buildProgressiveClues(src, 1);
  const s2 = buildProgressiveClues(src, 2);
  const s3 = buildProgressiveClues(src, 3);
  assert.equal(s1.points, 180);
  assert.equal(s2.points, 120);
  assert.equal(s3.points, 70);
  assert.equal(s1.clues.length, 1);
  assert.equal(s2.clues.length, 2);
  assert.equal(s3.clues.length, 3);
});

test('bomb fuse tightens safely down to minimum 6 seconds', () => {
  assert.equal(computeBombFuseSec(0), 18);
  assert.equal(computeBombFuseSec(2), 14);
  assert.equal(computeBombFuseSec(10), 6);
  assert.equal(computeBombFuseSec(99), 6);
});

test('computeBombNextHolder cycles connected players', () => {
  const players = [
    { id: 'a', connected: true },
    { id: 'b', connected: false },
    { id: 'c', connected: true },
  ];
  assert.equal(computeBombNextHolder(players, 'a')?.id, 'c');
  assert.equal(computeBombNextHolder(players, 'c')?.id, 'a');
});

test('computeAiRoundPoints scales by difficulty', () => {
  const easy = computeAiRoundPoints('mudah', 1, 100);
  const med = computeAiRoundPoints('sedang', 1, 100);
  const hard = computeAiRoundPoints('sulit', 1, 100);
  assert.ok(easy < med);
  assert.ok(med < hard);
});

test('wager outcome clamps safely and never goes negative', () => {
  assert.equal(clampWager(500, 120), 120);
  assert.equal(clampWager(-20, 120), 0);
  assert.equal(computeWagerOutcome(100, 60, true), 160);
  assert.equal(computeWagerOutcome(100, 60, false), 40);
  assert.equal(computeWagerOutcome(50, 999, false), 0);
});

test('tallyPollVotes counts valid member votes and computes percentages', () => {
  const players = [
    { id: 'p1', displayName: 'Budi', avatarId: 'panda' },
    { id: 'p2', displayName: 'Siti', avatarId: 'fox' },
  ];
  const answers = [
    { roundIndex: 0, typedText: 'p2' },
    { roundIndex: 0, typedText: 'p2' },
    { roundIndex: 0, typedText: 'p1' },
    { roundIndex: 0, typedText: 'invalid' },
    { roundIndex: 1, typedText: 'p1' },
  ];
  const rows = tallyPollVotes(answers, 0, players);
  assert.equal(rows[0].playerId, 'p2');
  assert.equal(rows[0].votes, 2);
  assert.equal(rows[0].pct, 67);
  assert.equal(rows[1].votes, 1);
  assert.equal(rows[1].pct, 33);
});

test('detectLeaderComeback triggers only when leader strictly changes', () => {
  assert.equal(
    detectLeaderComeback('a', [
      { id: 'a', displayName: 'A', score: 100 },
      { id: 'b', displayName: 'B', score: 80 },
    ]),
    null
  );
  assert.equal(
    detectLeaderComeback('a', [
      { id: 'b', displayName: 'B', score: 100 },
      { id: 'a', displayName: 'A', score: 100 },
    ]),
    null
  );
  const comeback = detectLeaderComeback('a', [
    { id: 'b', displayName: 'Budi', score: 120 },
    { id: 'a', displayName: 'Ani', score: 100 },
  ]);
  assert.equal(comeback?.id, 'b');
});

test('host PIN generation and verification', () => {
  const pin = generateHostPin(123);
  assert.match(pin, /^\d{4}$/);
  assert.equal(verifyHostPin(pin, pin), true);
  assert.equal(verifyHostPin(pin, '0000'), pin === '0000');
  assert.equal(verifyHostPin('1234', '12-34'), true);
});

test('sanitizeCustomQuestion trims and guards invalid entries', () => {
  assert.equal(sanitizeCustomQuestion({ question: 'A' }), null);
  const valid = sanitizeCustomQuestion({
    id: 'myq',
    question: '  Makanan favorit ayah?  ',
    options: ['Bakso', 'Sate', 'Soto', 'Rendang'],
    answerIndex: 3,
    category: 'Keluarga',
  });
  assert.ok(valid);
  assert.ok(valid!.id.startsWith('famc_'));
  assert.equal(valid!.answerIndex, 3);
  assert.equal(valid!.question, 'Makanan favorit ayah?');
});

test('pickPollPrompt cycles cleanly across prompts', () => {
  assert.ok(pickPollPrompt(0, 0).length > 5);
  assert.ok(pickPollPrompt(25, 3).length > 5);
});
