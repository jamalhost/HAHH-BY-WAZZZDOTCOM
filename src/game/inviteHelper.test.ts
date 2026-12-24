import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGameInvitePayload,
  buildInviteShareUrl,
  generateInviteRoomCode,
  getInviteKindLabel,
  resolveInviteDestination,
  sanitizeInviteCode,
} from './inviteHelper';

test('sanitizeInviteCode normalizes alphanumeric room codes safely', () => {
  assert.equal(sanitizeInviteCode(' ab-12!cd '), 'AB-12CD');
  assert.equal(sanitizeInviteCode('a'.repeat(30)).length, 12);
  assert.equal(sanitizeInviteCode(null), '');
});

test('generateInviteRoomCode produces expected length without ambiguous characters', () => {
  const code = generateInviteRoomCode(6, () => 0.1);
  assert.equal(code.length, 6);
  assert.match(code, /^[A-Z2-9]+$/);
});

test('buildGameInvitePayload builds correct payloads for duel, party, family, arcade, tournament', () => {
  const duel = buildGameInvitePayload({
    preset: 'duel',
    senderName: 'Raka',
    targetCode: 'ab12cd',
    customNote: 'Gas sekarang!',
  });
  assert.equal(duel.inviteKind, 'duel');
  assert.equal(duel.targetCode, 'AB12CD');
  assert.equal(duel.targetRoute, '/multiplayer/duel?room=AB12CD');
  assert.match(duel.body, /AB12CD/);
  assert.match(duel.body, /Gas sekarang!/);

  const party = buildGameInvitePayload({
    preset: 'party',
    senderName: 'Sinta',
    targetCode: 'XYZ789',
  });
  assert.equal(party.inviteKind, 'party');
  assert.equal(party.targetRoute, '/multiplayer/party?room=XYZ789');

  const family = buildGameInvitePayload({
    preset: 'family',
    senderName: 'Budi',
    targetCode: 'FAM123',
  });
  assert.equal(family.inviteKind, 'family');
  assert.equal(family.targetRoute, '/family/FAM123');

  const arcade = buildGameInvitePayload({
    preset: 'arcade',
    senderName: 'Dina',
    targetCode: 'ARC456',
    labelOverride: 'Catur Online',
  });
  assert.equal(arcade.inviteKind, 'room');
  assert.equal(arcade.targetRoute, '/arcade/join?room=ARC456');
  assert.match(arcade.title, /Catur Online/);

  const tour = buildGameInvitePayload({
    preset: 'tournament',
    senderName: 'Venn',
    labelOverride: 'Piala Akhir Pekan',
  });
  assert.equal(tour.inviteKind, 'tournament');
  assert.equal(tour.targetRoute, '/tournaments');
});

test('resolveInviteDestination routes every invite kind cleanly', () => {
  assert.deepEqual(
    resolveInviteDestination({ inviteKind: 'family', targetCode: 'FAM123', targetRoute: '/family/FAM123' }),
    { dest: 'family', code: 'FAM123' }
  );
  assert.deepEqual(
    resolveInviteDestination({ inviteKind: 'party', targetCode: 'PRT111', targetRoute: '/multiplayer/party?room=PRT111' }),
    { dest: 'multiplayer', mode: 'party', code: 'PRT111' }
  );
  assert.deepEqual(
    resolveInviteDestination({ inviteKind: 'duel', targetCode: 'DUL222', targetRoute: '/multiplayer/duel?room=DUL222' }),
    { dest: 'multiplayer', mode: 'duel', code: 'DUL222' }
  );
  assert.deepEqual(
    resolveInviteDestination({ inviteKind: 'room', targetCode: 'ARC333', targetRoute: '/arcade/join?room=ARC333' }),
    { dest: 'arcade_join', code: 'ARC333' }
  );
  assert.deepEqual(
    resolveInviteDestination({ inviteKind: 'room', targetCode: 'TV99', targetRoute: '/playroom/controller/TV99' }),
    { dest: 'playroom_controller', code: 'TV99' }
  );
  assert.deepEqual(
    resolveInviteDestination({ inviteKind: 'tournament', targetRoute: '/tournaments' }),
    { dest: 'tournaments' }
  );
  assert.deepEqual(
    resolveInviteDestination({}),
    { dest: 'arcade' }
  );
});

test('buildInviteShareUrl and getInviteKindLabel produce friendly strings', () => {
  assert.equal(
    buildInviteShareUrl('https://hah.app/', 'family', 'FAM99'),
    'https://hah.app/family/FAM99'
  );
  assert.equal(
    buildInviteShareUrl('https://hah.app', 'arcade', 'ARC01'),
    'https://hah.app/arcade/join?room=ARC01'
  );
  assert.equal(getInviteKindLabel('family'), 'Mode Keluarga');
  assert.equal(getInviteKindLabel('party'), 'Party Room');
});
