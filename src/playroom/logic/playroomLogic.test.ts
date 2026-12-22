import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyMotionDeadZone,
  assignNextSlot,
  buildDefaultRoomSettings,
  computeMatchXp,
  computePlayroomEloDelta,
  generatePlayroomCode,
  getSlotColor,
  isInputRateAllowed,
  PLAYROOM_MAX_PLAYERS,
  sanitizeChatText,
  sanitizeDisplayName,
  sanitizeRoomCode,
  selectNextHostId,
} from './playroomLogic.ts';

test('assignNextSlot assigns P1..P8 sequentially and rejects player #9', () => {
  const players: Array<{ slot: number }> = [];
  for (let i = 1; i <= PLAYROOM_MAX_PLAYERS; i++) {
    const next = assignNextSlot(players, 8);
    assert.equal(next, i);
    players.push({ slot: next! });
  }
  assert.equal(assignNextSlot(players, 8), null, '9th player must be rejected');

  // Reuses freed slot cleanly
  const freed = players.filter((p) => p.slot !== 3);
  assert.equal(assignNextSlot(freed, 8), 3);

  // Respects lower room maxPlayers cap
  assert.equal(assignNextSlot([{ slot: 1 }, { slot: 2 }], 2), null);
});

test('selectNextHostId prefers lowest-slot connected remaining player', () => {
  const players = [
    { id: 'host', slot: 1, connected: true },
    { id: 'offlineP2', slot: 2, connected: false },
    { id: 'p3', slot: 3, connected: true },
  ];
  assert.equal(selectNextHostId(players, 'host'), 'p3');

  // Falls back to disconnected if nobody else is connected
  const onlyOffline = [
    { id: 'host', slot: 1, connected: true },
    { id: 'p2', slot: 2, connected: false },
  ];
  assert.equal(selectNextHostId(onlyOffline, 'host'), 'p2');
  assert.equal(selectNextHostId([{ id: 'host', slot: 1, connected: true }], 'host'), null);
});

test('generatePlayroomCode & sanitizers guard inputs safely', () => {
  const code = generatePlayroomCode();
  assert.equal(code.length, 6);
  assert.match(code, /^[A-Z0-9]{6}$/);
  assert.equal(sanitizeRoomCode('ab-12!cd'), 'AB12CD');
  assert.equal(sanitizeDisplayName('  <script>Budi</script>  '), 'scriptBudi/script');
  assert.equal(sanitizeDisplayName('   '), 'Pemain HAH');
  assert.equal(sanitizeChatText('Halo tolol semua'), 'Halo *** semua');
  assert.equal(getSlotColor(1), '#2563EB');
  assert.equal(getSlotColor(8), '#EC4899');
});

test('applyMotionDeadZone suppresses jitter and clamps steering to [-1, 1]', () => {
  const jitter = applyMotionDeadZone({ tiltX: 3, tiltY: -2, deadZoneDeg: 5, sensitivity: 1.2 });
  assert.equal(jitter.steer, 0);
  assert.equal(jitter.throttle, 0);

  const right = applyMotionDeadZone({ tiltX: 45, tiltY: 0, deadZoneDeg: 5, sensitivity: 1.5 });
  assert.equal(right.steer, 1);

  const leftCal = applyMotionDeadZone({
    tiltX: -15,
    tiltY: 0,
    calibrationX: -15,
    deadZoneDeg: 5,
  });
  assert.equal(leftCal.steer, 0);
});

test('isInputRateAllowed blocks flood inputs beyond per-second cap', () => {
  let hist: number[] = [];
  for (let i = 0; i < 30; i++) {
    const res = isInputRateAllowed(hist, 1000 + i * 10, 30);
    assert.equal(res.allowed, true);
    hist = res.nextTimestamps;
  }
  const blocked = isInputRateAllowed(hist, 1350, 30);
  assert.equal(blocked.allowed, false);

  const recovered = isInputRateAllowed(hist, 2500, 30);
  assert.equal(recovered.allowed, true);
});

test('room settings, XP, and Elo rating math stay bounded and separated', () => {
  const cfg = buildDefaultRoomSettings({ maxPlayers: 99, durationSec: 10, rounds: 50 });
  assert.equal(cfg.maxPlayers, 8);
  assert.equal(cfg.durationSec, 30);
  assert.equal(cfg.rounds, 15);

  assert.ok(computeMatchXp(1, 4, 200) > computeMatchXp(4, 4, 20));
  const winDelta = computePlayroomEloDelta(1200, 1200, true, false);
  const lossDelta = computePlayroomEloDelta(1200, 1200, false, false);
  assert.equal(winDelta, 12);
  assert.equal(lossDelta, -12);
});
