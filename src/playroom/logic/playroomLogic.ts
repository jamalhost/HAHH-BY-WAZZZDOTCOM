import type { PlayroomPlayer, PlayroomRoomSettings } from '../types/playroom';

export const PLAYROOM_MAX_PLAYERS = 8;
export const PLAYROOM_RECONNECT_GRACE_MS = 60_000;
export const PLAYROOM_DEFAULT_RATING = 1200;

export const PLAYER_SLOT_COLORS: readonly string[] = [
  '#2563EB', // P1 Electric Blue
  '#FF5C8A', // P2 Pink
  '#FACC15', // P3 Yellow
  '#A855F7', // P4 Purple
  '#10B981', // P5 Emerald
  '#F97316', // P6 Orange
  '#06B6D4', // P7 Cyan
  '#EC4899', // P8 Rose
];

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generatePlayroomCode(randomFn: () => number = Math.random): string {
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += ROOM_CODE_ALPHABET[Math.floor(randomFn() * ROOM_CODE_ALPHABET.length)];
  }
  return out;
}

export function sanitizeRoomCode(raw: string): string {
  return (raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function sanitizeDisplayName(raw: string): string {
  const cleaned = (raw || '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
  return cleaned || 'Pemain HAH';
}

const BAD_WORDS = ['anjing', 'babi', 'bangsat', 'kontol', 'memek', 'ngentot', 'tolol', 'goblok'];

export function sanitizeChatText(raw: string): string {
  let text = (raw || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!text) return '';
  for (const w of BAD_WORDS) {
    const re = new RegExp(`\\b${w}\\b`, 'gi');
    text = text.replace(re, '***');
  }
  return text;
}

export function assignNextSlot(
  existingPlayers: ReadonlyArray<{ slot: number }>,
  maxPlayers: number
): number | null {
  const cap = Math.max(1, Math.min(PLAYROOM_MAX_PLAYERS, Math.floor(maxPlayers)));
  if (existingPlayers.length >= cap) return null;
  const used = new Set(existingPlayers.map((p) => p.slot));
  for (let slot = 1; slot <= cap; slot++) {
    if (!used.has(slot)) return slot;
  }
  return null;
}

export function getSlotColor(slot: number): string {
  const idx = Math.max(0, Math.min(PLAYER_SLOT_COLORS.length - 1, slot - 1));
  return PLAYER_SLOT_COLORS[idx];
}

export function clampMaxPlayers(val: number): number {
  if (!Number.isFinite(val)) return 8;
  return Math.max(2, Math.min(PLAYROOM_MAX_PLAYERS, Math.floor(val)));
}

export function buildDefaultRoomSettings(
  overrides?: Partial<PlayroomRoomSettings>
): PlayroomRoomSettings {
  return {
    connectionMode: overrides?.connectionMode === 'local' ? 'local' : 'online',
    isPublic: overrides?.isPublic ?? true,
    maxPlayers: clampMaxPlayers(overrides?.maxPlayers ?? 8),
    gameMode: overrides?.gameMode ?? 'party',
    durationSec: Math.max(30, Math.min(600, Math.floor(overrides?.durationSec ?? 120))),
    rounds: Math.max(1, Math.min(15, Math.floor(overrides?.rounds ?? 5))),
    allowSpectators: overrides?.allowSpectators ?? true,
    chatEnabled: overrides?.chatEnabled ?? true,
    spectatorChatEnabled: overrides?.spectatorChatEnabled ?? true,
    showScoreToSpectators: overrides?.showScoreToSpectators ?? true,
    rulesNote: (overrides?.rulesNote || '').replace(/[<>]/g, '').trim().slice(0, 120),
  };
}

export function selectNextHostId(
  players: ReadonlyArray<Pick<PlayroomPlayer, 'id' | 'slot' | 'connected'>>,
  currentHostId: string
): string | null {
  const remaining = players.filter((p) => p.id !== currentHostId);
  if (remaining.length === 0) return null;
  const connected = remaining.filter((p) => p.connected);
  const pool = connected.length > 0 ? connected : remaining;
  pool.sort((a, b) => a.slot - b.slot);
  return pool[0].id;
}

/**
 * Applies dead-zone and sensitivity scaling to smartphone gyroscope / tilt gamma & beta values.
 * Returns normalized steering in [-1, 1] and throttle in [-1, 1].
 */
export function applyMotionDeadZone(params: {
  tiltX: number; // degrees, e.g. gamma (-90..90)
  tiltY: number; // degrees, e.g. beta (-180..180)
  calibrationX?: number;
  calibrationY?: number;
  deadZoneDeg?: number;
  sensitivity?: number; // 0.5..2.5
}): { steer: number; throttle: number } {
  const calX = params.calibrationX ?? 0;
  const calY = params.calibrationY ?? 0;
  const dz = Math.max(1, Math.min(15, params.deadZoneDeg ?? 5));
  const sens = Math.max(0.5, Math.min(2.5, params.sensitivity ?? 1.2));

  const mapAxis = (deg: number, offset: number, maxRange: number): number => {
    const delta = deg - offset;
    if (Math.abs(delta) <= dz) return 0;
    const adjusted = Math.sign(delta) * (Math.abs(delta) - dz);
    const norm = (adjusted / Math.max(10, maxRange - dz)) * sens;
    return Math.max(-1, Math.min(1, Number(norm.toFixed(3))));
  };

  return {
    steer: mapAxis(params.tiltX, calX, 35),
    throttle: mapAxis(params.tiltY, calY, 35),
  };
}

/**
 * Simple sliding-window input rate limiter per player.
 */
export function isInputRateAllowed(
  timestamps: number[],
  nowMs: number,
  maxPerSecond = 32
): { allowed: boolean; nextTimestamps: number[] } {
  const cutoff = nowMs - 1000;
  const recent = timestamps.filter((t) => t > cutoff);
  if (recent.length >= maxPerSecond) {
    return { allowed: false, nextTimestamps: recent };
  }
  recent.push(nowMs);
  return { allowed: true, nextTimestamps: recent };
}

export function computeMatchXp(rank: number, totalPlayers: number, score: number): number {
  const base = 30;
  const placementBonus = Math.max(0, (totalPlayers - rank + 1) * 15);
  const scoreBonus = Math.min(80, Math.floor(Math.max(0, score) / 25));
  return Math.min(200, base + placementBonus + scoreBonus);
}

export function computePlayroomEloDelta(
  myRating: number,
  avgOpponentRating: number,
  didWin: boolean,
  isDraw: boolean,
  kFactor = 24
): number {
  const expected = 1 / (1 + Math.pow(10, (avgOpponentRating - myRating) / 400));
  const actual = isDraw ? 0.5 : didWin ? 1 : 0;
  return Math.round(kFactor * (actual - expected));
}
