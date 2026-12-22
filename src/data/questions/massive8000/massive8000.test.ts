import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCAL_QUESTIONS, MASSIVE_5000_QUESTIONS, MASSIVE_8000_QUESTIONS } from '../index';
import { normalizePrompt } from '../massive5000/utils';

test('massive8000 adds at least 8,000 brand-new unique valid questions', () => {
  assert.ok(
    MASSIVE_8000_QUESTIONS.length >= 8000,
    `Expected >= 8,000 new questions, got ${MASSIVE_8000_QUESTIONS.length}`
  );
  assert.ok(
    LOCAL_QUESTIONS.length >= MASSIVE_5000_QUESTIONS.length + 9000,
    `Expected total LOCAL_QUESTIONS >= 14,000, got ${LOCAL_QUESTIONS.length}`
  );
});

test('includes a rich inggris (Bahasa Inggris) category bank', () => {
  const inggrisCount = LOCAL_QUESTIONS.filter((q) => q.category === 'inggris').length;
  assert.ok(inggrisCount >= 2000, `Expected >= 2,000 Bahasa Inggris questions, got ${inggrisCount}`);
});

test('every question across LOCAL_QUESTIONS has unique id, unique prompt, 4 distinct options, and valid answer', () => {
  const ids = new Set<string>();
  const prompts = new Set<string>();

  for (const q of LOCAL_QUESTIONS) {
    assert.ok(q.id && !ids.has(q.id), `Duplicate or empty id: ${q.id}`);
    ids.add(q.id);

    const pk = normalizePrompt(q.question);
    assert.ok(pk && !prompts.has(pk), `Duplicate or empty prompt on id=${q.id}: ${q.question}`);
    prompts.add(pk);

    assert.equal(q.options.length, 4, `Expected 4 options on ${q.id}`);
    const normOpts = new Set(q.options.map((o) => String(o).trim().toLowerCase()));
    assert.equal(normOpts.size, 4, `Options not distinct on ${q.id}: ${JSON.stringify(q.options)}`);
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3, `Invalid correctIndex on ${q.id}`);
    assert.ok(q.explanation && q.explanation.trim().length > 0, `Missing explanation on ${q.id}`);
  }
});
