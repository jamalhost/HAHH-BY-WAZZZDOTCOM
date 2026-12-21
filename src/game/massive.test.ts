import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LOCAL_QUESTIONS, MASSIVE_5000_QUESTIONS } from '../data/questions';
import { normalizePrompt } from '../data/questions/massive5000/utils';

describe('Massive 5,000+ Question Pack', () => {
  it('adds at least 5,000 unique valid questions to reach 6,000+ total', () => {
    const counts = new Map<string, number>();
    for (const q of MASSIVE_5000_QUESTIONS) {
      counts.set(q.category, (counts.get(q.category) ?? 0) + 1);
    }
    console.log(
      `Massive pack count: ${MASSIVE_5000_QUESTIONS.length}, Total LOCAL_QUESTIONS: ${LOCAL_QUESTIONS.length}`
    );
    console.log('By category:', Object.fromEntries(counts.entries()));
    assert.ok(
      MASSIVE_5000_QUESTIONS.length >= 5000,
      `Expected >= 5000 new questions, got ${MASSIVE_5000_QUESTIONS.length}`
    );
    assert.ok(
      LOCAL_QUESTIONS.length >= 6000,
      `Expected >= 6000 total questions, got ${LOCAL_QUESTIONS.length}`
    );
  });

  it('has zero duplicate IDs and zero duplicate normalized prompts in MASSIVE_5000_QUESTIONS', () => {
    const ids = new Set<string>();
    const prompts = new Set<string>();
    for (const q of MASSIVE_5000_QUESTIONS) {
      assert.ok(!ids.has(q.id), `Duplicate ID: ${q.id}`);
      ids.add(q.id);
      const key = normalizePrompt(q.question);
      assert.ok(key.length > 0, `Empty prompt for ${q.id}`);
      assert.ok(!prompts.has(key), `Duplicate prompt: ${q.question}`);
      prompts.add(key);
    }
  });

  it('ensures every question has 4 distinct non-empty options, valid correctIndex, and explanation', () => {
    for (const q of MASSIVE_5000_QUESTIONS) {
      assert.equal(q.options.length, 4, `Bad options length for ${q.id}`);
      const lowered = new Set(q.options.map((o) => o.trim().toLowerCase()));
      assert.equal(lowered.size, 4, `Duplicate options in ${q.id}: ${JSON.stringify(q.options)}`);
      assert.ok(
        q.correctIndex >= 0 && q.correctIndex <= 3,
        `Invalid correctIndex ${q.correctIndex} for ${q.id}`
      );
      assert.ok(q.explanation.trim().length > 5, `Explanation too short for ${q.id}`);
      assert.ok(q.timeLimit >= 5 && q.timeLimit <= 60, `Invalid timeLimit for ${q.id}`);
    }
  });
});
