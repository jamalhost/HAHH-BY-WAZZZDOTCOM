import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkRateLimit,
  detectSpamPatterns,
  evaluateChatMessage,
  extractRoomInviteCode,
  normalizeLeetspeak,
} from './chatFilter.ts';
import {
  buildConversationId,
  canSpectatorMutateMatch,
  validateBio,
  validateExternalUrl,
  validateImageFile,
  validateUsername,
} from './socialValidation.ts';
import {
  advanceSingleEliminationWinner,
  generateTournamentMatches,
  sortTournamentStandings,
} from './tournament.ts';
import { TournamentParticipant } from '../types/social.ts';

test('chat filter detects profanity, leetspeak, spam, PII, and avoids false positives', () => {
  assert.equal(normalizeLeetspeak('4nj1ng!!'), 'anjingii');

  const normal = evaluateChatMessage('Halo guys, ayo main kuis bareng di room ini!');
  assert.equal(normal.allowed, true);
  assert.equal(normal.censored, false);

  const censored = evaluateChatMessage('waduh 4nj1ng susah banget soalnya');
  assert.equal(censored.allowed, true);
  assert.equal(censored.censored, true);
  assert.ok(censored.cleanedText.includes('**'));

  const blocked = evaluateChatMessage('promo judi slot gacor maxwin di sini');
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.action, 'block');

  const piiPhone = detectSpamPatterns('WA gue di 081234567890 ya');
  assert.equal(piiPhone.isSpam, true);

  const flood = detectSpamPatterns('aaaaaaaaaaaaaaa');
  assert.equal(flood.isSpam, true);

  const roomCode = extractRoomInviteCode('Gas masuk #ROOM:ab12cd ya!');
  assert.equal(roomCode, 'AB12CD');
});

test('chat rate limiter blocks rapid flood messages', () => {
  const now = 100_000;
  const rapid = checkRateLimit([now - 500], now);
  assert.equal(rapid.allowed, false);
  assert.ok(rapid.retryAfterSec >= 1);

  const burst = checkRateLimit([now - 9000, now - 7000, now - 5000, now - 3000, now - 1500], now);
  assert.equal(burst.allowed, false);

  const ok = checkRateLimit([now - 15_000, now - 3000], now);
  assert.equal(ok.allowed, true);
});

test('social validations guard usernames, bios, URLs, uploads, and conversation IDs', () => {
  assert.equal(validateUsername('budi_99').valid, true);
  assert.equal(validateUsername('Admin').valid, false);
  assert.equal(validateUsername('a').valid, false);

  assert.equal(validateBio('Suka kuis logika & bendera dunia!').valid, true);
  assert.equal(validateBio('a'.repeat(161)).valid, false);
  assert.equal(validateBio('Cek https://evil.example').valid, false);

  assert.equal(validateExternalUrl('javascript:alert(1)').valid, false);
  assert.equal(validateExternalUrl('data:text/html,hi').valid, false);
  assert.equal(validateExternalUrl('@hahquiz', 'instagram').url, 'https://instagram.com/hahquiz');
  assert.equal(validateExternalUrl('hahquiz.id', 'website').url, 'https://hahquiz.id/');

  assert.equal(validateImageFile({ type: 'image/png', size: 100_000, name: 'avatar.png' }).valid, true);
  assert.equal(validateImageFile({ type: 'image/svg+xml', size: 1000, name: 'x.svg' }).valid, false);
  assert.equal(validateImageFile({ type: 'image/jpeg', size: 9_000_000, name: 'huge.jpg' }).valid, false);

  assert.equal(buildConversationId('userB', 'userA'), 'userA__userB');
  assert.equal(canSpectatorMutateMatch(), false);
});

test('tournament generators handle single elimination with BYEs, round robin, and standings', () => {
  const mkP = (id: string, seed: number, wins = 0, score = 0): TournamentParticipant => ({
    uid: id,
    displayName: `Pemain ${id}`,
    avatarId: 'zap',
    score,
    wins,
    losses: 0,
    seed,
    registeredAtMs: 1000 + seed,
  });

  const three = [mkP('u1', 1), mkP('u2', 2), mkP('u3', 3)];
  const se = generateTournamentMatches(three, 'single_elimination', 50_000);
  // 3 players => bracket size 4 => 2 round-1 matches + 1 final = 3 matches
  assert.equal(se.length, 3);
  const byeMatch = se.find((m) => m.round === 1 && m.status === 'completed');
  assert.ok(byeMatch, 'Expected BYE match to auto-complete');

  const finalCheck = advanceSingleEliminationWinner(
    se,
    { ...se[0], winnerUid: 'u1', status: 'completed' },
    'Pemain u1'
  );
  const finalMatch = finalCheck.find((m) => m.round === 2);
  assert.equal(finalMatch?.playerAUid, 'u1');

  const rr = generateTournamentMatches(three, 'round_robin', 50_000);
  assert.equal(rr.length, 3);

  const standings = sortTournamentStandings([mkP('a', 1, 1, 500), mkP('b', 2, 2, 300), mkP('c', 3, 1, 800)]);
  assert.equal(standings[0].uid, 'b');
  assert.equal(standings[1].uid, 'c');
});
