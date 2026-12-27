import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applySignedPlayerScore,
  clampQuizPointSetting,
  extractYouTubeVideoId,
  formatPointDelta,
} from './youtubeHelper.ts';

test('extractYouTubeVideoId parses watch, short, shorts, embed, live, and raw IDs', () => {
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=12'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/shorts/abc123XYZ_-'), 'abc123XYZ_-');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/embed/abc123XYZ_-'), 'abc123XYZ_-');
  assert.equal(extractYouTubeVideoId('https://youtube.com/live/abc123XYZ_-'), 'abc123XYZ_-');
  assert.equal(extractYouTubeVideoId('dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://example.com/not-youtube'), null);
  assert.equal(extractYouTubeVideoId(''), null);
});

test('formatPointDelta & clampQuizPointSetting support positive and negative values', () => {
  assert.equal(formatPointDelta(100), '+100');
  assert.equal(formatPointDelta(-50), '-50');
  assert.equal(formatPointDelta(0), '0');
  assert.equal(clampQuizPointSetting(2000, 100), 1000);
  assert.equal(clampQuizPointSetting(-999, -50), -500);
  assert.equal(clampQuizPointSetting(Number.NaN, -50), -50);
});

test('applySignedPlayerScore allows negative totals when enabled', () => {
  assert.equal(applySignedPlayerScore(20, -50, true), -30);
  assert.equal(applySignedPlayerScore(20, -50, false), 0);
  assert.equal(applySignedPlayerScore(-30, 100, true), 70);
});
