import assert from 'node:assert/strict';
import test from 'node:test';
import { applyDoublePoints, pickFiftyFiftyEliminations } from './powerups';
import {
  buildSampleImportTemplate,
  parseQuestionImportJson,
  serializeQuestionsForExport,
} from './questionIO';
import { LOCAL_QUESTIONS } from '../data/questions';
import { calculateAnswerScore } from './engine';

test('question bank has at least 256 unique questions after bonus pack', () => {
  assert.ok(LOCAL_QUESTIONS.length >= 256, `expected >=256, got ${LOCAL_QUESTIONS.length}`);
  const ids = new Set(LOCAL_QUESTIONS.map((q) => q.id));
  assert.equal(ids.size, LOCAL_QUESTIONS.length);
});

test('50/50 eliminates exactly 2 wrong options and never hides the correct answer', () => {
  for (const q of LOCAL_QUESTIONS.slice(0, 20)) {
    const eliminated = pickFiftyFiftyEliminations(q);
    assert.equal(eliminated.length, 2);
    assert.ok(!eliminated.includes(q.correctIndex));
    assert.notEqual(eliminated[0], eliminated[1]);
  }
});

test('applyDoublePoints doubles base + speed up to +150 extra only on correct answers', () => {
  const q = LOCAL_QUESTIONS[0];
  const right = calculateAnswerScore({
    question: q,
    selectedIndex: q.correctIndex,
    remainingTime: q.timeLimit,
    previousCombo: 0,
  });
  const doubled = applyDoublePoints(right);
  assert.equal(doubled.totalPoints, right.totalPoints + 150);

  const wrongIdx = (q.correctIndex + 1) % 4;
  const wrong = calculateAnswerScore({
    question: q,
    selectedIndex: wrongIdx,
    remainingTime: q.timeLimit,
    previousCombo: 2,
  });
  assert.equal(applyDoublePoints(wrong).totalPoints, 0);
});

test('question import/export validates correctly and catches bad payloads', () => {
  const template = buildSampleImportTemplate();
  const parsed = parseQuestionImportJson(template);
  assert.equal(parsed.valid.length, 1);
  assert.equal(parsed.errors.length, 0);

  const exported = serializeQuestionsForExport(LOCAL_QUESTIONS.slice(0, 3));
  const roundtrip = parseQuestionImportJson(exported);
  assert.equal(roundtrip.valid.length, 3);
  assert.equal(roundtrip.errors.length, 0);

  const bad = parseQuestionImportJson(
    JSON.stringify([
      { question: 'abc', options: ['a', 'b'], correctIndex: 9, explanation: 'no', category: 'invalid', difficulty: 'mudah', timeLimit: 2 },
    ])
  );
  assert.equal(bad.valid.length, 0);
  assert.equal(bad.errors.length, 1);
});
