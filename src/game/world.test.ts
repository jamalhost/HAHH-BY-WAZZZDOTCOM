import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_COUNTRIES, WORLD_CONTINENTS } from '../data/worldCountries.ts';
import { LOCAL_QUESTIONS } from '../data/questions/index.ts';
import {
  buildWorldChallengeQuestions,
  filterCountries,
  validateCountryRecord,
} from './world.ts';
import {
  buildSessionQuestions,
  calculateAnswerScore,
} from './engine.ts';
import {
  parseQuestionImportCsv,
  serializeQuestionsToCsv,
} from './questionIO.ts';

test('LOCAL_QUESTIONS has 1,000+ unique Indonesian questions with exact category minimums', () => {
  assert.ok(LOCAL_QUESTIONS.length >= 1000, `Expected >= 1000, got ${LOCAL_QUESTIONS.length}`);

  const ids = new Set<string>();
  const prompts = new Map<string, string>();
  const counts: Record<string, number> = {};

  for (const q of LOCAL_QUESTIONS) {
    assert.ok(!ids.has(q.id), `Duplicate ID found: ${q.id}`);
    ids.add(q.id);

    const norm = q.question.trim().toLowerCase().replace(/\s+/g, ' ');
    assert.ok(!prompts.has(norm), `Duplicate prompt found: "${q.question}" (${prompts.get(norm)} & ${q.id})`);
    prompts.set(norm, q.id);

    assert.equal(q.options.length, 4, `Question ${q.id} must have 4 options`);
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3, `Invalid correctIndex on ${q.id}`);
    assert.ok(q.explanation.trim().length >= 3, `Missing explanation on ${q.id}`);
    counts[q.category] = (counts[q.category] || 0) + 1;
  }

  assert.ok((counts.umum || 0) >= 150, `umum=${counts.umum}`);
  assert.ok((counts.logika || 0) >= 150, `logika=${counts.logika}`);
  assert.ok((counts.budaya || 0) >= 120, `budaya=${counts.budaya}`);
  assert.ok((counts.meme || 0) >= 100, `meme=${counts.meme}`);
  assert.ok((counts.kata || 0) >= 100, `kata=${counts.kata}`);
  assert.ok((counts.sains || 0) >= 100, `sains=${counts.sains}`);
  assert.ok((counts.sejarah || 0) >= 100, `sejarah=${counts.sejarah}`);
  assert.ok((counts.matematika || 0) >= 80, `matematika=${counts.matematika}`);
  assert.ok((counts.observasi || 0) >= 50, `observasi=${counts.observasi}`);
  assert.ok((counts.random || 0) >= 50, `random=${counts.random}`);
});

test('WORLD_COUNTRIES contains 195 unique sovereign states across 6 continents', () => {
  assert.equal(WORLD_COUNTRIES.length, 195, `Expected 195 countries, got ${WORLD_COUNTRIES.length}`);
  const isos = new Set<string>();
  const continentsSeen = new Set<string>();

  for (const c of WORLD_COUNTRIES) {
    const res = validateCountryRecord(c);
    assert.ok(!res.error && res.country, `Invalid country ${c.iso}: ${res.error}`);
    assert.ok(!isos.has(c.iso), `Duplicate ISO: ${c.iso}`);
    isos.add(c.iso);
    continentsSeen.add(c.continent);
  }

  for (const cont of WORLD_CONTINENTS) {
    assert.ok(continentsSeen.has(cont), `Missing continent: ${cont}`);
    const list = filterCountries(WORLD_COUNTRIES, cont, 'semua');
    assert.ok(list.length >= 10, `Continent ${cont} unexpectedly small: ${list.length}`);
  }
});

test('buildWorldChallengeQuestions generates valid flag, capital, and mix rounds', () => {
  const flagQs = buildWorldChallengeQuestions(WORLD_COUNTRIES, {
    kind: 'flag',
    region: 'Asia',
    count: 10,
    difficulty: 'semua',
  });
  assert.equal(flagQs.length, 10);
  for (const q of flagQs) {
    assert.ok(q.flagIso && q.flagIso.length === 2);
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
  }

  const capQs = buildWorldChallengeQuestions(WORLD_COUNTRIES, {
    kind: 'capital',
    region: 'Eropa',
    count: 15,
    difficulty: 'semua',
  });
  assert.equal(capQs.length, 15);
  for (const q of capQs) {
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.question.includes('ibu kota'));
  }

  const mixQs = buildWorldChallengeQuestions(WORLD_COUNTRIES, {
    kind: 'mix',
    region: 'semua',
    count: 20,
    difficulty: 'mudah',
  });
  assert.equal(mixQs.length, 20);

  // Backfill regression check: Oseania + mudah has <10 easy states, must fill to 10 unique countries from Oseania
  const oceaniaQs = buildWorldChallengeQuestions(WORLD_COUNTRIES, {
    kind: 'flag',
    region: 'Oseania',
    count: 10,
    difficulty: 'mudah',
  });
  assert.equal(oceaniaQs.length, 10);
  const seenFlags = new Set(oceaniaQs.map((q) => q.flagIso));
  assert.equal(seenFlags.size, 10, 'World Challenge must not repeat countries in a single round');
  for (const q of oceaniaQs) {
    assert.equal(new Set(q.options).size, 4, 'All 4 options must have distinct labels');
  }
});

test('Speed Quiz caps timeLimit to 8s and untimed scoring awards zero speed bonus', () => {
  const speedQs = buildSessionQuestions({
    pool: LOCAL_QUESTIONS,
    mode: 'speed',
    count: 10,
  });
  assert.equal(speedQs.length, 10);
  assert.ok(speedQs.every((q) => q.timeLimit <= 8));

  const sample = LOCAL_QUESTIONS[0];
  const untimedRes = calculateAnswerScore({
    question: sample,
    selectedIndex: sample.correctIndex,
    remainingTime: 0,
    previousCombo: 0,
    untimed: true,
  });
  assert.equal(untimedRes.isCorrect, true);
  assert.equal(untimedRes.speedBonus, 0);
  assert.equal(untimedRes.basePoints, 100);
  assert.equal(untimedRes.totalPoints, 100);
});

test('CSV export and import roundtrip preserves valid questions', () => {
  const subset = LOCAL_QUESTIONS.slice(0, 5);
  const csv = serializeQuestionsToCsv(subset);
  const parsed = parseQuestionImportCsv(csv);
  assert.equal(parsed.valid.length, 5);
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.valid[0].question, subset[0].question);
  assert.equal(parsed.valid[0].correctIndex, subset[0].correctIndex);
});
