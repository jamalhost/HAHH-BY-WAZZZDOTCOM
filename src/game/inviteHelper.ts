import type { InboxInviteKind } from './ecosystemLogic';

export type InvitePresetId = 'duel' | 'party' | 'family' | 'arcade' | 'tournament';

export interface InvitePresetConfig {
  id: InvitePresetId;
  label: string;
  shortDesc: string;
  inviteKind: InboxInviteKind;
  requiresCode: boolean;
  defaultRoute: string;
  accentClass: string;
}

export const INVITE_PRESETS: InvitePresetConfig[] = [
  {
    id: 'duel',
    label: 'Duel Kuis 1v1',
    shortDesc: 'Tanding cepat satu lawan satu pakai kode room',
    inviteKind: 'duel',
    requiresCode: true,
    defaultRoute: '/multiplayer/duel',
    accentClass: 'bg-[#2563EB] text-white',
  },
  {
    id: 'party',
    label: 'Party Room',
    shortDesc: 'Main bareng banyak teman dalam satu room kuis',
    inviteKind: 'party',
    requiresCode: true,
    defaultRoute: '/multiplayer/party',
    accentClass: 'bg-[#A855F7] text-white',
  },
  {
    id: 'family',
    label: 'Mode Keluarga TV',
    shortDesc: 'Layar utama di TV/laptop, HP jadi tombol bel',
    inviteKind: 'family',
    requiresCode: true,
    defaultRoute: '/family',
    accentClass: 'bg-emerald-600 text-white',
  },
  {
    id: 'arcade',
    label: 'Arcade / Playroom',
    shortDesc: 'Main Catur, XO, Connect, Checkers & Playroom',
    inviteKind: 'room',
    requiresCode: true,
    defaultRoute: '/arcade',
    accentClass: 'bg-[#FF5C8A] text-white',
  },
  {
    id: 'tournament',
    label: 'Turnamen',
    shortDesc: 'Ajak teman ikut daftar & tanding di turnamen',
    inviteKind: 'tournament',
    requiresCode: false,
    defaultRoute: '/tournaments',
    accentClass: 'bg-[#FACC15] text-[#111827]',
  },
];

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function sanitizeInviteCode(raw: string | undefined | null): string {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 12);
}

export function generateInviteRoomCode(length = 6, randFn: () => number = Math.random): string {
  const safeLen = Math.max(4, Math.min(8, Math.floor(length)));
  let out = '';
  for (let i = 0; i < safeLen; i++) {
    const idx = Math.floor(randFn() * ROOM_CODE_ALPHABET.length) % ROOM_CODE_ALPHABET.length;
    out += ROOM_CODE_ALPHABET[idx];
  }
  return out;
}

export function buildGameInvitePayload(input: {
  preset: InvitePresetId;
  senderName: string;
  targetCode?: string;
  customNote?: string;
  labelOverride?: string;
}): {
  inviteKind: InboxInviteKind;
  title: string;
  body: string;
  targetCode: string;
  targetRoute: string;
} {
  const sender = input.senderName.trim().slice(0, 32) || 'Pemain HAH?!';
  const code = sanitizeInviteCode(input.targetCode);
  const note = (input.customNote || '').trim().slice(0, 120);
  const customLabel = (input.labelOverride || '').trim().slice(0, 48);

  switch (input.preset) {
    case 'party':
      return {
        inviteKind: 'party',
        title: `${sender} mengajak Party Room!`,
        body: [
          `Gabung ke Party Room ${customLabel ? `(${customLabel}) ` : ''}sekarang`,
          code ? `Kode Room: ${code}.` : '',
          note,
        ]
          .filter(Boolean)
          .join(' ')
          .slice(0, 280),
        targetCode: code,
        targetRoute: code ? `/multiplayer/party?room=${code}` : '/multiplayer/party',
      };
    case 'family':
      return {
        inviteKind: 'family',
        title: `${sender} mengajak Mode Keluarga TV!`,
        body: [
          `Masuk ke Room Keluarga ${customLabel ? `(${customLabel}) ` : ''}pakai HP kamu.`,
          code ? `Kode Room: ${code}.` : '',
          note,
        ]
          .filter(Boolean)
          .join(' ')
          .slice(0, 280),
        targetCode: code,
        targetRoute: code ? `/family/${code}` : '/family',
      };
    case 'arcade':
      return {
        inviteKind: 'room',
        title: `${sender} mengajak main ${customLabel || 'HAH?! Arcade'}!`,
        body: [
          `Ayo gabung di ${customLabel || 'HAH?! Arcade'}.`,
          code ? `Kode Room: ${code}.` : '',
          note,
        ]
          .filter(Boolean)
          .join(' ')
          .slice(0, 280),
        targetCode: code,
        targetRoute: code ? `/arcade/join?room=${code}` : '/arcade',
      };
    case 'tournament':
      return {
        inviteKind: 'tournament',
        title: `${sender} mengajak ikut ${customLabel || 'Turnamen HAH?!'}!`,
        body: [
          `Daftar dan tanding bareng di ${customLabel || 'turnamen aktif HAH?!'}.`,
          code ? `Kode: ${code}.` : '',
          note,
        ]
          .filter(Boolean)
          .join(' ')
          .slice(0, 280),
        targetCode: code,
        targetRoute: '/tournaments',
      };
    case 'duel':
    default:
      return {
        inviteKind: 'duel',
        title: `Tantangan Duel dari ${sender}!`,
        body: [
          `Ayo duel 1v1 ${customLabel ? `(${customLabel}) ` : ''}sekarang!`,
          code ? `Kode Room: ${code}.` : '',
          note,
        ]
          .filter(Boolean)
          .join(' ')
          .slice(0, 280),
        targetCode: code,
        targetRoute: code ? `/multiplayer/duel?room=${code}` : '/multiplayer/duel',
      };
  }
}

export type ResolvedInviteDestination =
  | { dest: 'playroom_controller'; code: string }
  | { dest: 'family'; code: string }
  | { dest: 'tournaments' }
  | { dest: 'multiplayer'; mode: 'duel' | 'party'; code: string }
  | { dest: 'arcade_join'; code: string }
  | { dest: 'arcade' };

export function resolveInviteDestination(input: {
  inviteKind?: InboxInviteKind;
  targetCode?: string;
  targetRoute?: string;
}): ResolvedInviteDestination {
  const route = String(input.targetRoute || '').trim();
  const code = sanitizeInviteCode(input.targetCode);

  if (route.startsWith('/playroom/controller/')) {
    const routeCode = sanitizeInviteCode(route.split('/').pop());
    return { dest: 'playroom_controller', code: routeCode || code };
  }
  if (input.inviteKind === 'family' || route.startsWith('/family')) {
    const routeCode = route.startsWith('/family/') ? sanitizeInviteCode(route.split('/family/')[1]) : '';
    return { dest: 'family', code: routeCode || code };
  }
  if (input.inviteKind === 'tournament' || route === '/tournaments') {
    return { dest: 'tournaments' };
  }
  if (route.startsWith('/arcade/join')) {
    const match = route.match(/[?&]room=([A-Za-z0-9_-]+)/);
    const qCode = match ? sanitizeInviteCode(match[1]) : '';
    return { dest: 'arcade_join', code: qCode || code };
  }
  if (input.inviteKind === 'party' || route.startsWith('/multiplayer/party')) {
    return { dest: 'multiplayer', mode: 'party', code };
  }
  if (input.inviteKind === 'duel' || route.startsWith('/multiplayer/duel')) {
    return { dest: 'multiplayer', mode: 'duel', code };
  }
  if (input.inviteKind === 'room' && route.startsWith('/arcade')) {
    return code ? { dest: 'arcade_join', code } : { dest: 'arcade' };
  }
  if (code) {
    return { dest: 'multiplayer', mode: 'duel', code };
  }
  return { dest: 'arcade' };
}

export function buildInviteShareUrl(origin: string, preset: InvitePresetId, code: string): string {
  const safeOrigin = origin.replace(/\/$/, '');
  const cleanCode = sanitizeInviteCode(code);
  switch (preset) {
    case 'family':
      return cleanCode ? `${safeOrigin}/family/${cleanCode}` : `${safeOrigin}/family`;
    case 'party':
      return cleanCode ? `${safeOrigin}/?room=${cleanCode}&mode=party` : `${safeOrigin}/multiplayer`;
    case 'arcade':
      return cleanCode ? `${safeOrigin}/arcade/join?room=${cleanCode}` : `${safeOrigin}/arcade`;
    case 'tournament':
      return `${safeOrigin}/tournaments`;
    case 'duel':
    default:
      return cleanCode ? `${safeOrigin}/?room=${cleanCode}&mode=duel` : `${safeOrigin}/multiplayer`;
  }
}

export function getInviteKindLabel(kind?: InboxInviteKind): string {
  switch (kind) {
    case 'duel':
      return 'Duel 1v1';
    case 'party':
      return 'Party Room';
    case 'family':
      return 'Mode Keluarga';
    case 'tournament':
      return 'Turnamen';
    case 'room':
      return 'Arcade / Room';
    default:
      return 'Game';
  }
}
