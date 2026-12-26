import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LOCAL_QUESTIONS,
  MASSIVE_16000_QUESTIONS,
  MASSIVE_5000_QUESTIONS,
  MASSIVE_8000_QUESTIONS,
} from '../index';
import { normalizePrompt } from '../massive5000/utils';

test('massive16000 adds at least 16,000 brand-new unique valid questions', () => {
  console.log('massive16000 count:', MASSIVE_16000_QUESTIONS.length);
  console.log('LOCAL_QUESTIONS total:', LOCAL_QUESTIONS.length);
  const byCat: Record<string, number> = {};
  for (const q of MASSIVE_16000_QUESTIONS) {
    byCat[q.category] = (byCat[q.category] || 0) + 1;
  }
  console.log('massive16000 by category:', byCat);

  assert.ok(
    MASSIVE_16000_QUESTIONS.length >= 16000,
    `Expected >= 16,000 new questions, got ${MASSIVE_16000_QUESTIONS.length}`
  );
  assert.ok(
    LOCAL_QUESTIONS.length >=
      MASSIVE_5000_QUESTIONS.length + MASSIVE_8000_QUESTIONS.length + 16000,
    `Expected total LOCAL_QUESTIONS >= 30,000, got ${LOCAL_QUESTIONS.length}`
  );
});

test('every question across massive16000 has valid structure and zero collisions', () => {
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
