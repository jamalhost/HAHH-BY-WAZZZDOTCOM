import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildQrUrl,
  canRestoreCmsVersion,
  canViewPrivacyField,
  computeGuardedMatchXp,
  countUnreadInbox,
  createNextCmsVersion,
  DEFAULT_CMS_CONTENT,
  filterInboxItems,
  generateSecureTokenId,
  hasAdminPermission,
  isInviteExpired,
  isQrTokenValid,
  sanitizeUsernameSlug,
  validateAvatarUploadMeta,
  type InboxItemDoc,
} from './ecosystemLogic';
import { filterUnifiedGames, UNIFIED_GAMES } from '../arcade/unifiedRegistry';

test('unified registry has zero duplicate game IDs and marks incomplete entries as coming_soon', () => {
  const ids = UNIFIED_GAMES.map((g) => g.id);
  const uniqueIds = new Set(ids);
  assert.equal(ids.length, uniqueIds.size, 'Duplicate game IDs found in unified registry');
  assert.ok(UNIFIED_GAMES.some((g) => g.engine === 'playroom_live' && g.id === 'snake'));
  assert.ok(UNIFIED_GAMES.some((g) => g.engine === 'arcade' && g.id === 'chess'));
  assert.ok(UNIFIED_GAMES.some((g) => g.id === 'family_quiz' && g.availability === 'live'));
  assert.equal(UNIFIED_GAMES.find((g) => g.id === 'rhythm')?.availability, 'coming_soon');
  assert.equal(UNIFIED_GAMES.find((g) => g.id === 'jump')?.availability, 'coming_soon');
});

test('filterUnifiedGames filters by category, search, and liveOnly', () => {
  const racing = filterUnifiedGames(UNIFIED_GAMES, { category: 'racing', search: '' });
  assert.ok(racing.some((g) => g.id === 'race'));

  const rhythmLive = filterUnifiedGames(UNIFIED_GAMES, {
    category: 'rhythm',
    search: '',
    liveOnly: true,
  });
  assert.equal(rhythmLive.length, 0);

  const searchChess = filterUnifiedGames(UNIFIED_GAMES, { category: 'all', search: 'catur' });
  assert.ok(searchChess.some((g) => g.id === 'chess'));
});

test('QR token generation, expiry validation, and URL building work safely', () => {
  const tok = generateSecureTokenId('match', 'abcdef1234567890ff');
  assert.equal(tok, 'match_abcdef1234567890ff');

  const now = 1_000_000;
  assert.equal(
    isQrTokenValid(
      { tokenId: tok, kind: 'match', targetId: 'AB12CD', expiresAtMs: now + 5000, revoked: false },
      now
    ).valid,
    true
  );
  assert.equal(
    isQrTokenValid(
      { tokenId: tok, kind: 'match', targetId: 'AB12CD', expiresAtMs: now - 1, revoked: false },
      now
    ).valid,
    false
  );
  assert.equal(
    isQrTokenValid(
      { tokenId: tok, kind: 'player', targetId: 'venn', expiresAtMs: 0, revoked: true },
      now
    ).valid,
    false
  );
  assert.equal(
    isQrTokenValid(
      { tokenId: tok, kind: 'player', targetId: 'venn', expiresAtMs: 0, revoked: false },
      now
    ).valid,
    true
  );

  assert.equal(
    buildQrUrl('https://hah.example/', 'tv_controller', 'ROOM88', 'tok123'),
    'https://hah.example/arcade/controller/ROOM88?t=tok123'
  );
  assert.equal(
    buildQrUrl('https://hah.example', 'player', 'venn', 'p_abc'),
    'https://hah.example/profile/venn?qr=p_abc'
  );
});

test('granular profile privacy enforces public, friends, and private levels', () => {
  assert.equal(canViewPrivacyField('public', 'stranger'), true);
  assert.equal(canViewPrivacyField('friends', 'stranger'), false);
  assert.equal(canViewPrivacyField('friends', 'friend'), true);
  assert.equal(canViewPrivacyField('private', 'friend'), false);
  assert.equal(canViewPrivacyField('private', 'self'), true);
  assert.equal(canViewPrivacyField('private', 'admin'), true);
  assert.equal(sanitizeUsernameSlug('@Venn_Pro!'), 'venn_pro');
});

test('avatar upload validation rejects invalid types, extensions, and >5MB files', () => {
  assert.equal(validateAvatarUploadMeta({ name: 'pic.webp', type: 'image/webp', size: 1024 }).valid, true);
  assert.equal(validateAvatarUploadMeta({ name: 'pic.jpg', type: 'image/jpeg', size: 2048 }).valid, true);
  assert.equal(validateAvatarUploadMeta({ name: 'pic.gif', type: 'image/gif', size: 2048 }).valid, false);
  assert.equal(validateAvatarUploadMeta({ name: 'shell.php', type: 'image/png', size: 2048 }).valid, false);
  assert.equal(
    validateAvatarUploadMeta({ name: 'big.png', type: 'image/png', size: 6 * 1024 * 1024 }).valid,
    false
  );
});

test('inbox helpers filter, count unread, and detect expired invites', () => {
  const base: InboxItemDoc[] = [
    {
      id: '1',
      recipientUid: 'ALL',
      category: 'admin_message',
      title: 'Update Besar',
      body: 'Halo semua',
      senderName: 'Tim HAH?!',
      senderOfficial: true,
      priority: 'high',
      readByUids: [],
      createdAtMs: 100,
    },
    {
      id: '2',
      recipientUid: 'u1',
      category: 'invite',
      title: 'Ajak Duel',
      body: 'Main catur!',
      senderName: 'Venn',
      priority: 'normal',
      expiresAtMs: 5000,
      readByUids: ['u1'],
      createdAtMs: 200,
    },
    {
      id: '3',
      recipientUid: 'u1',
      category: 'notification',
      title: 'Diarsipkan',
      body: 'Lama',
      senderName: 'Sistem',
      priority: 'normal',
      archivedByUids: ['u1'],
      readByUids: [],
      createdAtMs: 50,
    },
  ];
  assert.equal(countUnreadInbox(base, 'u1', 3), 4);
  assert.equal(filterInboxItems(base, 'u1', { tab: 'all', unreadOnly: false, archived: false, search: '' }).length, 2);
  assert.equal(filterInboxItems(base, 'u1', { tab: 'all', unreadOnly: false, archived: true, search: '' }).length, 1);
  assert.equal(filterInboxItems(base, 'u1', { tab: 'admin_message', unreadOnly: true, archived: false, search: 'update' }).length, 1);
  assert.equal(isInviteExpired(base[1], 6000), true);
  assert.equal(isInviteExpired(base[1], 4000), false);
});

test('admin 6-role RBAC permission matrix enforces least privilege', () => {
  assert.equal(hasAdminPermission('super_admin', 'manage_settings'), true);
  assert.equal(hasAdminPermission('admin', 'manage_users'), true);
  assert.equal(hasAdminPermission('admin', 'manage_settings'), false);
  assert.equal(hasAdminPermission('moderator', 'moderate'), true);
  assert.equal(hasAdminPermission('moderator', 'delete'), false);
  assert.equal(hasAdminPermission('game_manager', 'publish'), true);
  assert.equal(hasAdminPermission('content_manager', 'edit'), true);
  assert.equal(hasAdminPermission('support', 'view'), true);
  assert.equal(hasAdminPermission('support', 'edit'), false);
  assert.equal(hasAdminPermission('user', 'view'), false);
});

test('CMS versioning increments version safely and validates snapshots', () => {
  const next = createNextCmsVersion(DEFAULT_CMS_CONTENT, { heroHeadline: 'Judul Baru' }, 'admin@hah.id', 999);
  assert.equal(next.version, 2);
  assert.equal(next.heroHeadline, 'Judul Baru');
  assert.equal(canRestoreCmsVersion({ id: 'v1', version: 1, label: 'v1', snapshot: next, savedBy: 'a', savedAtMs: 999 }), true);
  assert.equal(canRestoreCmsVersion(null), false);
});

test('computeGuardedMatchXp prevents duplicates, too-short games, and honors daily cap', () => {
  assert.equal(
    computeGuardedMatchXp({ matchId: 'm1', baseXp: 50, durationSec: 30, recentMatchIds: ['m1'], dailyXpEarned: 0 }).awardXp,
    0
  );
  assert.equal(
    computeGuardedMatchXp({ matchId: 'm2', baseXp: 50, durationSec: 2, recentMatchIds: [], dailyXpEarned: 0 }).awardXp,
    0
  );
  assert.equal(
    computeGuardedMatchXp({ matchId: 'm3', baseXp: 100, durationSec: 40, recentMatchIds: [], dailyXpEarned: 0, doubleXpActive: true }).awardXp,
    200
  );
  assert.equal(
    computeGuardedMatchXp({ matchId: 'm4', baseXp: 100, durationSec: 40, recentMatchIds: [], dailyXpEarned: 4950, dailyCap: 5000 }).awardXp,
    50
  );
});
