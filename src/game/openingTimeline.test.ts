import assert from 'node:assert/strict';
import test from 'node:test';
import {
  OPENING_CREDIT_IG,
  OPENING_DURATION_MS,
  OPENING_FEATURES,
  OPENING_WORDS,
  clamp01,
  easeOutBack,
  easeOutCubic,
  formatQuestionCountLabel,
  getOpeningState,
} from './openingTimeline';

test('opening timeline clamps progress cleanly within [0, 1]', () => {
  assert.equal(getOpeningState(-500).elapsedMs, 0);
  assert.equal(getOpeningState(-500).progress, 0);
  assert.equal(getOpeningState(OPENING_DURATION_MS + 1000).elapsedMs, OPENING_DURATION_MS);
  assert.equal(getOpeningState(OPENING_DURATION_MS + 1000).progress, 1);
});

test('opening timeline transitions across all five Gen Z Indonesian promo scenes in order', () => {
  assert.equal(OPENING_WORDS[0].text, 'MIKIR.');
  assert.equal(OPENING_WORDS[1].text, 'TEBAK.');
  assert.equal(OPENING_WORDS[2].text, 'HAH?!');
  assert.equal(OPENING_CREDIT_IG, '@wazzz.dotcom');

  assert.equal(getOpeningState(100).scene, 'cold_open');
  assert.equal(getOpeningState(100).wordIndex, 0);
  assert.equal(getOpeningState(700).wordIndex, 1);
  assert.equal(getOpeningState(1300).wordIndex, 2);

  assert.equal(getOpeningState(2200).scene, 'logo_reveal');
  assert.equal(getOpeningState(3900).scene, 'features');
  assert.equal(getOpeningState(3900).featureIndex, 0);
  assert.equal(getOpeningState(5500).featureIndex, 2);
  assert.equal(getOpeningState(6900).featureIndex, OPENING_FEATURES.length - 1);

  assert.equal(getOpeningState(7600).scene, 'update_notice');
  assert.equal(getOpeningState(10200).scene, 'finale');
});

test('opening easings and question formatter produce valid output', () => {
  assert.equal(clamp01(-1), 0);
  assert.equal(clamp01(2), 1);
  assert.equal(easeOutCubic(0), 0);
  assert.equal(easeOutCubic(1), 1);
  assert.ok(easeOutBack(0.75) > 0.95);
  assert.match(formatQuestionCountLabel(6132), /6[.,]132\+ SOAL SERU/);
});
