import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applySignedPlayerScore,
  buildYouTubeEmbedUrl,
  clampQuizPointSetting,
  clampSeekSeconds,
  extractYouTubeVideoId,
  formatPlaybackTime,
  formatPointDelta,
  parseCustomPointDelta,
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

test('buildYouTubeEmbedUrl produces a clean JS-API embed URL and formatPlaybackTime formats MM:SS / H:MM:SS', () => {
  const url = buildYouTubeEmbedUrl('dQw4w9WgXcQ', {
    initialAutoplay: true,
    origin: 'https://example.com',
  });
  assert.ok(url.startsWith('https://www.youtube.com/embed/dQw4w9WgXcQ?'));
  assert.ok(url.includes('enablejsapi=1'));
  assert.ok(url.includes('playsinline=1'));
  assert.ok(url.includes('controls=1'));
  assert.ok(url.includes('autoplay=1'));
  assert.ok(url.includes('origin=https%3A%2F%2Fexample.com'));
  assert.equal(buildYouTubeEmbedUrl('invalid'), '');

  assert.equal(formatPlaybackTime(0), '00:00');
  assert.equal(formatPlaybackTime(84.9), '01:24');
  assert.equal(formatPlaybackTime(3665), '1:01:05');
  assert.equal(formatPlaybackTime(-10), '00:00');
  assert.equal(formatPlaybackTime(Number.NaN), '00:00');
});

test('parseCustomPointDelta and clampSeekSeconds guard manual inputs safely', () => {
  assert.equal(parseCustomPointDelta('+75'), 75);
  assert.equal(parseCustomPointDelta('−25'), -25);
  assert.equal(parseCustomPointDelta('-999'), -500);
  assert.equal(parseCustomPointDelta('5000'), 1000);
  assert.equal(parseCustomPointDelta('abc'), null);
  assert.equal(parseCustomPointDelta(''), null);

  assert.equal(clampSeekSeconds(-5, 120), 0);
  assert.equal(clampSeekSeconds(45.8, 120), 45);
  assert.equal(clampSeekSeconds(200, 120), 120);
  assert.equal(clampSeekSeconds(35), 35);
});


