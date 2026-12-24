import http from 'http';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import express from 'express';
import { Server as SocketIOServer, Socket } from 'socket.io';
import {
  assignNextSlot,
  buildDefaultRoomSettings,
  computeMatchXp,
  generatePlayroomCode,
  getSlotColor,
  isInputRateAllowed,
  PLAYROOM_MAX_PLAYERS,
  PLAYROOM_RECONNECT_GRACE_MS,
  sanitizeChatText,
  sanitizeDisplayName,
  sanitizeRoomCode,
  selectNextHostId,
} from './src/playroom/logic/playroomLogic.ts';
import { PLAYROOM_GAMES_BY_ID } from './src/playroom/catalog.ts';
import type {
  PlayroomChatMessage,
  PlayroomControllerType,
  PlayroomGameId,
  PlayroomMatchResult,
  PlayroomMatchResultRow,
  PlayroomNetworkInfo,
  PlayroomPlayer,
  PlayroomRoomSettings,
  PlayroomRoomSnapshot,
  PlayroomRoomSummary,
  PlayroomSpectator,
  PlayroomUniversalInput,
} from './src/playroom/types/playroom.ts';
import {
  ActiveGameInstance,
  applyPlayroomInput,
  createGameInstance,
  serializeGameState,
  tickPlayroomGame,
} from './server/playroomGames.ts';

interface ServerRoom {
  roomId: string;
  code: string;
  name: string;
  hostId: string;
  hostSocketId: string;
  tvSocketIds: Set<string>;
  gameId: PlayroomGameId;
  phase: 'lobby' | 'countdown' | 'playing' | 'results';
  matchId: string | null;
  matchStartedAtMs: number;
  countdown: number;
  countdownAcc: number;
  settings: PlayroomRoomSettings;
  players: PlayroomPlayer[];
  spectators: Map<string, PlayroomSpectator>;
  chatMessages: PlayroomChatMessage[];
  activeGame: ActiveGameInstance | null;
  lastResult: PlayroomMatchResult | null;
  rateLimitMap: Map<string, number[]>;
  playerTokens: Map<string, string>; // playerId -> secret session token
  createdAtMs: number;
  updatedAtMs: number;
}

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';
const startedAtMs = Date.now();
const ADMIN_EMAIL = (process.env.PLAYROOM_ADMIN_EMAIL || 'fawwaaz946@gmail.com').toLowerCase();

function loadFirebaseWebApiKey(): string {
  if (process.env.FIREBASE_WEB_API_KEY) return process.env.FIREBASE_WEB_API_KEY;
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { apiKey?: string };
      return parsed.apiKey || '';
    }
  } catch {
    // ignore malformed config
  }
  return '';
}

const FIREBASE_WEB_API_KEY = loadFirebaseWebApiKey();

function timingSafeEqualString(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function parseAllowedOrigins(): Set<string> {
  const set = new Set<string>();
  const rawList = [
    process.env.APP_URL || '',
    ...(process.env.PLAYROOM_ALLOWED_ORIGINS || '').split(','),
  ];
  for (const item of rawList) {
    const clean = item.trim().replace(/\/+$/, '');
    if (!clean) continue;
    try {
      const u = new URL(clean);
      set.add(`${u.protocol}//${u.host}`);
    } catch {
      // ignore malformed origin
    }
  }
  return set;
}

const ALLOWED_ORIGINS = parseAllowedOrigins();

function isPrivateLanHost(hostname: string): boolean {
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
  const m172 = hostname.match(/^172\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/);
  if (m172) {
    const second = Number(m172[1]);
    return second >= 16 && second <= 31;
  }
  return false;
}

function isAllowedOrigin(origin: string | undefined, requestHost?: string): boolean {
  if (!origin) return true;
  const normalized = origin.trim().replace(/\/+$/, '');
  if (ALLOWED_ORIGINS.has(normalized)) return true;
  try {
    const parsed = new URL(normalized);
    if (requestHost && parsed.host === requestHost) return true;
    if (isPrivateLanHost(parsed.hostname)) return true;
  } catch {
    return false;
  }
  return false;
}

const ROOM_RESULTS_TTL_MS = 30 * 60 * 1000;
const ROOM_EMPTY_TTL_MS = 10 * 60 * 1000;
const ROOM_CLEANUP_INTERVAL_MS = 30 * 1000;

async function verifyAdminIdToken(rawToken?: string): Promise<boolean> {
  const token = (rawToken || '').trim();
  if (!token) return false;
  const configuredToken = (process.env.PLAYROOM_ADMIN_TOKEN || '').trim();
  if (configuredToken && timingSafeEqualString(token, configuredToken)) {
    return true;
  }
  if (!FIREBASE_WEB_API_KEY) return false;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token }),
      }
    );
    if (!resp.ok) return false;
    const data = (await resp.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    return Boolean(
      user?.email &&
        user.email.toLowerCase() === ADMIN_EMAIL &&
        user.emailVerified === true
    );
  } catch {
    return false;
  }
}

const roomsById = new Map<string, ServerRoom>();
const roomIdByCode = new Map<string, string>();
const socketMeta = new Map<
  string,
  { roomId: string; role: 'tv' | 'player' | 'spectator'; playerId: string }
>();

function getLanUrls(port: number): string[] {
  const urls: string[] = [];
  const ifaces = os.networkInterfaces();
  for (const list of Object.values(ifaces)) {
    if (!list) continue;
    for (const info of list) {
      if (info.family === 'IPv4' && !info.internal) {
        urls.push(`http://${info.address}:${port}`);
      }
    }
  }
  return urls;
}

function toRoomSummary(r: ServerRoom): PlayroomRoomSummary {
  const host = r.players.find((p) => p.id === r.hostId);
  return {
    roomId: r.roomId,
    code: r.code,
    name: r.name,
    gameId: r.gameId,
    hostName: host?.displayName || 'TV Host',
    connectionMode: r.settings.connectionMode,
    isPublic: r.settings.isPublic,
    phase: r.phase,
    playerCount: r.players.length,
    maxPlayers: r.settings.maxPlayers,
    spectatorCount: r.spectators.size,
    gameMode: r.settings.gameMode,
    createdAtMs: r.createdAtMs,
  };
}

function toSnapshot(r: ServerRoom): PlayroomRoomSnapshot {
  return {
    roomId: r.roomId,
    code: r.code,
    name: r.name,
    hostId: r.hostId,
    gameId: r.gameId,
    phase: r.phase,
    matchId: r.matchId,
    countdown: Math.ceil(r.countdown),
    settings: r.settings,
    players: [...r.players].sort((a, b) => a.slot - b.slot),
    spectatorCount: r.spectators.size,
    chatMessages: r.chatMessages.slice(-40),
    gameState: r.activeGame ? serializeGameState(r.activeGame) : null,
    lastResult: r.lastResult,
    createdAtMs: r.createdAtMs,
    updatedAtMs: r.updatedAtMs,
  };
}

function resolveRoom(codeOrId: string): ServerRoom | undefined {
  const clean = (codeOrId || '').trim();
  if (!clean) return undefined;
  const byId = roomsById.get(clean);
  if (byId) return byId;
  const mappedId = roomIdByCode.get(sanitizeRoomCode(clean));
  return mappedId ? roomsById.get(mappedId) : undefined;
}

function generateUniqueCode(): string {
  let code = generatePlayroomCode();
  let tries = 0;
  while (roomIdByCode.has(code) && tries < 50) {
    code = generatePlayroomCode();
    tries++;
  }
  return code;
}

function emitRoomState(io: SocketIOServer, room: ServerRoom) {
  room.updatedAtMs = Date.now();
  io.to(room.roomId).emit('room:state', toSnapshot(room));
}

function emitDirectory(io: SocketIOServer) {
  const publicRooms = Array.from(roomsById.values())
    .filter((r) => r.settings.isPublic && r.phase !== 'results')
    .map(toRoomSummary)
    .sort((a, b) => b.createdAtMs - a.createdAtMs)
    .slice(0, 30);
  io.emit('directory:update', publicRooms);
}

function flushPrivatePrompts(io: SocketIOServer, room: ServerRoom) {
  const inst = room.activeGame;
  if (!inst || inst.pendingPrivatePrompts.length === 0) return;
  const queue = inst.pendingPrivatePrompts.splice(0, inst.pendingPrivatePrompts.length);
  for (const item of queue) {
    const p = room.players.find((x) => x.id === item.playerId);
    if (p?.socketId) {
      io.to(p.socketId).emit('playroom:private', item.prompt);
    }
  }
}

function finishMatch(io: SocketIOServer, room: ServerRoom) {
  const inst = room.activeGame;
  if (!inst) return;

  for (const p of room.players) {
    p.score = Math.max(0, Math.round(inst.playerScores[p.id] || 0));
  }

  const sorted = [...room.players].sort((a, b) => b.score - a.score || a.slot - b.slot);
  const rankings: PlayroomMatchResultRow[] = sorted.map((p, idx) => {
    const rank = idx + 1;
    const isWinner = rank === 1 && p.score >= 0;
    if (isWinner) p.totalWins += 1;
    return {
      playerId: p.id,
      uid: p.uid,
      slotLabel: p.slotLabel,
      displayName: p.displayName,
      avatarId: p.avatarId,
      color: p.color,
      rank,
      score: p.score,
      xpEarned: computeMatchXp(rank, sorted.length, p.score),
      isWinner,
    };
  });

  const durationSec = Math.max(1, Math.round((Date.now() - room.matchStartedAtMs) / 1000));
  const result: PlayroomMatchResult = {
    matchId: inst.matchId,
    roomId: room.roomId,
    roomCode: room.code,
    gameId: room.gameId,
    gameMode: room.settings.gameMode,
    durationSec,
    finishedAtMs: Date.now(),
    winnerPlayerId: rankings[0]?.playerId || null,
    rankings,
  };

  room.lastResult = result;
  room.phase = 'results';
  io.to(room.roomId).emit('match:finished', result);
  emitRoomState(io, room);
}

function cleanupRoomIfEmpty(io: SocketIOServer, room: ServerRoom) {
  const anyConnectedPlayer = room.players.some((p) => p.connected);
  if (!anyConnectedPlayer && room.tvSocketIds.size === 0 && room.spectators.size === 0) {
    destroyRoom(io, room, 'Semua pemain dan layar TV telah keluar.');
  }
}

function pruneRoomRateLimits(room: ServerRoom) {
  const validKeys = new Set<string>();
  for (const p of room.players) {
    validKeys.add(p.id);
    validKeys.add(`chat_${p.id}`);
  }
  for (const s of room.spectators.values()) {
    validKeys.add(`chat_${s.id}`);
  }
  for (const sid of room.tvSocketIds) {
    validKeys.add(`chat_tv_${sid}`);
  }
  for (const key of room.rateLimitMap.keys()) {
    if (!validKeys.has(key)) {
      room.rateLimitMap.delete(key);
    }
  }
}

function destroyRoom(io: SocketIOServer, room: ServerRoom, reason: string) {
  io.to(room.roomId).emit('room:closed', { reason });
  const socketIds = new Set<string>();
  for (const p of room.players) {
    if (p.socketId) socketIds.add(p.socketId);
  }
  for (const sid of room.tvSocketIds) socketIds.add(sid);
  for (const sid of room.spectators.keys()) socketIds.add(sid);
  for (const sid of socketIds) {
    const meta = socketMeta.get(sid);
    if (meta?.roomId === room.roomId) {
      socketMeta.delete(sid);
    }
    io.sockets.sockets.get(sid)?.leave(room.roomId);
  }
  room.tvSocketIds.clear();
  room.spectators.clear();
  room.rateLimitMap.clear();
  room.playerTokens.clear();
  roomsById.delete(room.roomId);
  roomIdByCode.delete(room.code);
  emitDirectory(io);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use('/api', (req, res, next) => {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
    if (origin && isAllowedOrigin(origin, req.headers.host)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  const httpServer = http.createServer(app);
  const io = new SocketIOServer(httpServer, {
    path: '/socket.io',
    cors: {
      origin: (origin, callback) => {
        if (isAllowedOrigin(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Origin tidak diizinkan untuk Playroom.'));
        }
      },
      credentials: true,
    },
    allowRequest: (req, callback) => {
      const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
      if (isAllowedOrigin(origin, req.headers.host)) {
        callback(null, true);
      } else {
        callback('Origin tidak diizinkan', false);
      }
    },
    transports: ['websocket', 'polling'],
    pingInterval: 10000,
    pingTimeout: 20000,
  });

  // REST API Endpoints
  app.get('/api/playroom/health', (_req, res) => {
    res.json({
      ok: true,
      activeRooms: roomsById.size,
      uptimeSec: Math.round((Date.now() - startedAtMs) / 1000),
    });
  });

  app.get('/api/playroom/network-info', (_req, res) => {
    const lanUrls = getLanUrls(PORT);
    const info: PlayroomNetworkInfo = {
      ok: true,
      port: PORT,
      lanUrls,
      wsPath: '/socket.io',
      serverTimeMs: Date.now(),
      activeRoomsCount: roomsById.size,
      uptimeSec: Math.round((Date.now() - startedAtMs) / 1000),
      environment: process.env.K_SERVICE || process.env.CLOUD_RUN_JOB ? 'cloud' : 'local',
    };
    res.json(info);
  });

  app.get('/api/playroom/rooms', (_req, res) => {
    const list = Array.from(roomsById.values())
      .filter((r) => r.settings.isPublic)
      .map(toRoomSummary)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
    res.json({ rooms: list });
  });

  app.get('/api/playroom/rooms/:code', (req, res) => {
    const room = resolveRoom(req.params.code);
    if (!room) {
      res.status(404).json({ ok: false, error: 'Kode room tidak ditemukan.' });
      return;
    }
    res.json({ ok: true, room: toRoomSummary(room) });
  });

  app.get('/api/playroom/admin/rooms', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const allowed = await verifyAdminIdToken(bearer);
    if (!allowed) {
      res.status(401).json({ ok: false, error: 'Akses admin diperlukan.' });
      return;
    }
    // Minimal summary for Playroom admin inspection (no secret tokens leaked)
    const list = Array.from(roomsById.values()).map((r) => ({
      ...toRoomSummary(r),
      players: r.players.map((p) => ({
        slotLabel: p.slotLabel,
        displayName: p.displayName,
        connected: p.connected,
        isHost: p.isHost,
        score: p.score,
      })),
    }));
    res.json({ ok: true, rooms: list, uptimeSec: Math.round((Date.now() - startedAtMs) / 1000) });
  });

  // Authoritative 20Hz game simulation loop
  const TICK_MS = 50;
  let lastTick = Date.now();
  let lastCleanupMs = Date.now();
  const tickTimer = setInterval(() => {
    const now = Date.now();
    const dtSec = Math.min(0.15, (now - lastTick) / 1000);
    lastTick = now;
    const runPeriodicCleanup = now - lastCleanupMs >= ROOM_CLEANUP_INTERVAL_MS;
    if (runPeriodicCleanup) lastCleanupMs = now;

    for (const room of Array.from(roomsById.values())) {
      if (runPeriodicCleanup) {
        const hasAnyConnected =
          room.players.some((p) => p.connected) ||
          room.tvSocketIds.size > 0 ||
          room.spectators.size > 0;
        if (room.phase === 'results' && now - room.updatedAtMs > ROOM_RESULTS_TTL_MS) {
          destroyRoom(io, room, 'Room otomatis ditutup setelah sesi selesai.');
          continue;
        }
        if (!hasAnyConnected && now - room.updatedAtMs > ROOM_EMPTY_TTL_MS) {
          destroyRoom(io, room, 'Room kosong telah dibersihkan.');
          continue;
        }
        pruneRoomRateLimits(room);
      }

      // Remove disconnected players after reconnect grace period
      let membershipChanged = false;
      const removedIds: string[] = [];
      const survivors = room.players.filter((p) => {
        if (p.connected || !p.disconnectedAtMs) return true;
        if (now - p.disconnectedAtMs > PLAYROOM_RECONNECT_GRACE_MS) {
          membershipChanged = true;
          removedIds.push(p.id);
          return false;
        }
        return true;
      });
      if (membershipChanged) {
        room.players = survivors;
        for (const id of removedIds) {
          room.playerTokens.delete(id);
          room.rateLimitMap.delete(id);
          room.rateLimitMap.delete(`chat_${id}`);
        }
        if (!room.players.some((p) => p.id === room.hostId)) {
          const nextHost = selectNextHostId(room.players, room.hostId);
          room.hostId = nextHost || '';
          for (const p of room.players) p.isHost = p.id === room.hostId;
        }
        emitRoomState(io, room);
        emitDirectory(io);
        cleanupRoomIfEmpty(io, room);
        continue;
      }

      if (room.phase === 'countdown') {
        const prevCeil = Math.ceil(room.countdown);
        room.countdown = Math.max(0, room.countdown - dtSec);
        if (room.countdown <= 0) {
          room.phase = 'playing';
          const matchId = `m_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
          room.matchId = matchId;
          room.matchStartedAtMs = Date.now();
          room.activeGame = createGameInstance({
            gameId: room.gameId,
            matchId,
            players: room.players.filter((p) => p.connected),
            rounds: room.settings.rounds,
            durationSec: room.settings.durationSec,
          });
          flushPrivatePrompts(io, room);
          emitRoomState(io, room);
          emitDirectory(io);
        } else if (Math.ceil(room.countdown) !== prevCeil) {
          emitRoomState(io, room);
        }
      } else if (room.phase === 'playing' && room.activeGame) {
        const prevPhase = room.activeGame.phase;
        const prevSec = Math.ceil(room.activeGame.timeRemainingSec);
        tickPlayroomGame(room.activeGame, dtSec);
        for (const p of room.players) {
          p.score = Math.max(0, Math.round(room.activeGame.playerScores[p.id] || 0));
        }
        flushPrivatePrompts(io, room);

        if (room.activeGame.finished) {
          finishMatch(io, room);
        } else {
          const isActionGame = ['snake', 'pong', 'race'].includes(room.activeGame.gameId);
          if (
            isActionGame ||
            prevPhase !== room.activeGame.phase ||
            Math.ceil(room.activeGame.timeRemainingSec) !== prevSec
          ) {
            io.to(room.roomId).emit('game:state', serializeGameState(room.activeGame));
            if (prevPhase !== room.activeGame.phase || Math.ceil(room.activeGame.timeRemainingSec) !== prevSec) {
              emitRoomState(io, room);
            }
          }
        }
      }
    }
  }, TICK_MS);

  // Socket.IO Real-Time Handlers
  io.on('connection', (socket: Socket) => {
    // Send current public directory immediately on connect
    socket.emit(
      'directory:update',
      Array.from(roomsById.values())
        .filter((r) => r.settings.isPublic && r.phase !== 'results')
        .map(toRoomSummary)
        .sort((a, b) => b.createdAtMs - a.createdAtMs)
        .slice(0, 30)
    );

    socket.on(
      'room:create',
      (
        payload: {
          name?: string;
          gameId?: PlayroomGameId;
          settings?: Partial<PlayroomRoomSettings>;
          hostDisplayName?: string;
          hostAvatarId?: string;
          hostUid?: string;
          isTvOnly?: boolean;
        },
        ack?: (res: Record<string, unknown>) => void
      ) => {
        const gameDef = payload?.gameId ? PLAYROOM_GAMES_BY_ID[payload.gameId] : PLAYROOM_GAMES_BY_ID.snake;
        const safeGameId: PlayroomGameId =
          gameDef && gameDef.engineType === 'playroom_live' ? gameDef.id : 'snake';
        const code = generateUniqueCode();
        const roomId = `pr_${code}_${crypto.randomBytes(2).toString('hex')}`;
        const settings = buildDefaultRoomSettings({
          ...payload?.settings,
          maxPlayers: Math.min(
            PLAYROOM_MAX_PLAYERS,
            payload?.settings?.maxPlayers ?? PLAYROOM_GAMES_BY_ID[safeGameId].maxPlayers
          ),
        });

        const room: ServerRoom = {
          roomId,
          code,
          name: sanitizeDisplayName(payload?.name || `${PLAYROOM_GAMES_BY_ID[safeGameId].name} Room`),
          hostId: '',
          hostSocketId: socket.id,
          tvSocketIds: new Set(),
          gameId: safeGameId,
          phase: 'lobby',
          matchId: null,
          matchStartedAtMs: 0,
          countdown: 0,
          countdownAcc: 0,
          settings,
          players: [],
          spectators: new Map(),
          chatMessages: [],
          activeGame: null,
          lastResult: null,
          rateLimitMap: new Map(),
          playerTokens: new Map(),
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };

        let hostPlayerToken = '';
        let myPlayerId = '';
        if (payload?.isTvOnly) {
          room.tvSocketIds.add(socket.id);
          socketMeta.set(socket.id, { roomId, role: 'tv', playerId: `tv_${socket.id}` });
        } else {
          myPlayerId = payload?.hostUid
            ? `u_${payload.hostUid.slice(0, 32)}`
            : `p_${crypto.randomBytes(6).toString('hex')}`;
          hostPlayerToken = crypto.randomBytes(16).toString('hex');
          const hostPlayer: PlayroomPlayer = {
            id: myPlayerId,
            uid: payload?.hostUid,
            socketId: socket.id,
            slot: 1,
            slotLabel: 'P1',
            displayName: sanitizeDisplayName(payload?.hostDisplayName || 'Host'),
            avatarId: (payload?.hostAvatarId || 'petir').slice(0, 24),
            color: getSlotColor(1),
            controllerType: 'touch',
            isHost: true,
            ready: true,
            connected: true,
            disconnectedAtMs: null,
            score: 0,
            totalWins: 0,
            joinedAtMs: Date.now(),
            lastInputSeq: 0,
          };
          room.players.push(hostPlayer);
          room.hostId = myPlayerId;
          room.playerTokens.set(myPlayerId, hostPlayerToken);
          socketMeta.set(socket.id, { roomId, role: 'player', playerId: myPlayerId });
        }

        roomsById.set(roomId, room);
        roomIdByCode.set(code, roomId);
        socket.join(roomId);
        emitRoomState(io, room);
        emitDirectory(io);

        ack?.({
          ok: true,
          roomId,
          code,
          playerId: myPlayerId,
          playerToken: hostPlayerToken,
          room: toSnapshot(room),
        });
      }
    );

    socket.on(
      'room:attach_tv',
      (payload: { roomCode: string }, ack?: (res: Record<string, unknown>) => void) => {
        const room = resolveRoom(payload?.roomCode);
        if (!room) {
          ack?.({ ok: false, error: 'Room tidak ditemukan atau sudah ditutup.' });
          return;
        }
        room.tvSocketIds.add(socket.id);
        socketMeta.set(socket.id, { roomId: room.roomId, role: 'tv', playerId: `tv_${socket.id}` });
        socket.join(room.roomId);
        emitRoomState(io, room);
        ack?.({ ok: true, room: toSnapshot(room) });
      }
    );

    socket.on(
      'room:join',
      (
        payload: {
          roomCode: string;
          displayName?: string;
          avatarId?: string;
          controllerType?: PlayroomControllerType;
          uid?: string;
          playerId?: string;
          playerToken?: string;
        },
        ack?: (res: Record<string, unknown>) => void
      ) => {
        const room = resolveRoom(payload?.roomCode);
        if (!room) {
          ack?.({ ok: false, error: 'Kode room tidak ditemukan atau sudah berakhir.' });
          return;
        }

        // Reconnect existing player if valid token matches!
        if (payload?.playerId && payload?.playerToken) {
          const expected = room.playerTokens.get(payload.playerId);
          const existing = room.players.find((p) => p.id === payload.playerId);
          if (expected && expected === payload.playerToken && existing) {
            existing.socketId = socket.id;
            existing.connected = true;
            existing.disconnectedAtMs = null;
            if (payload.displayName) existing.displayName = sanitizeDisplayName(payload.displayName);
            if (payload.controllerType) existing.controllerType = payload.controllerType;
            socketMeta.set(socket.id, { roomId: room.roomId, role: 'player', playerId: existing.id });
            socket.join(room.roomId);
            emitRoomState(io, room);
            ack?.({
              ok: true,
              reconnected: true,
              roomId: room.roomId,
              code: room.code,
              playerId: existing.id,
              playerToken: expected,
              room: toSnapshot(room),
            });
            return;
          }
        }

        // Enforce strict capacity cap (max 8 players, never allow 9th!)
        const nextSlot = assignNextSlot(room.players, room.settings.maxPlayers);
        if (nextSlot === null) {
          ack?.({
            ok: false,
            error: `Room penuh! Maksimal ${room.settings.maxPlayers} pemain di room ini.`,
          });
          return;
        }

        const playerId = payload?.uid
          ? `u_${payload.uid.slice(0, 32)}_${crypto.randomBytes(2).toString('hex')}`
          : `p_${crypto.randomBytes(6).toString('hex')}`;
        const playerToken = crypto.randomBytes(16).toString('hex');
        const isFirstPlayer = room.players.length === 0 && !room.hostId;

        const player: PlayroomPlayer = {
          id: playerId,
          uid: payload?.uid,
          socketId: socket.id,
          slot: nextSlot,
          slotLabel: `P${nextSlot}`,
          displayName: sanitizeDisplayName(payload?.displayName || `Pemain ${nextSlot}`),
          avatarId: (payload?.avatarId || 'kucing').slice(0, 24),
          color: getSlotColor(nextSlot),
          controllerType: payload?.controllerType || 'touch',
          isHost: isFirstPlayer,
          ready: false,
          connected: true,
          disconnectedAtMs: null,
          score: 0,
          totalWins: 0,
          joinedAtMs: Date.now(),
          lastInputSeq: 0,
        };

        room.players.push(player);
        room.playerTokens.set(playerId, playerToken);
        if (isFirstPlayer) {
          room.hostId = playerId;
        }

        socketMeta.set(socket.id, { roomId: room.roomId, role: 'player', playerId });
        socket.join(room.roomId);
        emitRoomState(io, room);
        emitDirectory(io);

        ack?.({
          ok: true,
          roomId: room.roomId,
          code: room.code,
          playerId,
          playerToken,
          room: toSnapshot(room),
        });
      }
    );

    socket.on(
      'room:spectate',
      (
        payload: { roomCode: string; displayName?: string },
        ack?: (res: Record<string, unknown>) => void
      ) => {
        const room = resolveRoom(payload?.roomCode);
        if (!room) {
          ack?.({ ok: false, error: 'Room tidak ditemukan.' });
          return;
        }
        if (!room.settings.allowSpectators) {
          ack?.({ ok: false, error: 'Host menonaktifkan mode penonton untuk room ini.' });
          return;
        }
        const spec: PlayroomSpectator = {
          id: `spec_${crypto.randomBytes(4).toString('hex')}`,
          socketId: socket.id,
          displayName: sanitizeDisplayName(payload?.displayName || 'Penonton'),
          joinedAtMs: Date.now(),
        };
        room.spectators.set(socket.id, spec);
        socketMeta.set(socket.id, { roomId: room.roomId, role: 'spectator', playerId: spec.id });
        socket.join(room.roomId);
        emitRoomState(io, room);
        ack?.({ ok: true, spectatorId: spec.id, room: toSnapshot(room) });
      }
    );

    socket.on('room:ready', (payload: { ready: boolean }) => {
      const meta = socketMeta.get(socket.id);
      if (!meta || meta.role !== 'player') return;
      const room = roomsById.get(meta.roomId);
      const p = room?.players.find((x) => x.id === meta.playerId);
      if (!room || !p) return;
      p.ready = Boolean(payload?.ready);
      emitRoomState(io, room);
    });

    socket.on(
      'room:update_profile',
      (payload: { displayName?: string; avatarId?: string; controllerType?: PlayroomControllerType }) => {
        const meta = socketMeta.get(socket.id);
        if (!meta || meta.role !== 'player') return;
        const room = roomsById.get(meta.roomId);
        const p = room?.players.find((x) => x.id === meta.playerId);
        if (!room || !p) return;
        if (payload.displayName) p.displayName = sanitizeDisplayName(payload.displayName);
        if (payload.avatarId) p.avatarId = payload.avatarId.slice(0, 24);
        if (payload.controllerType && ['touch', 'motion', 'hybrid'].includes(payload.controllerType)) {
          p.controllerType = payload.controllerType;
        }
        emitRoomState(io, room);
      }
    );

    socket.on(
      'room:update_settings',
      (payload: { gameId?: PlayroomGameId; settings?: Partial<PlayroomRoomSettings> }) => {
        const meta = socketMeta.get(socket.id);
        if (!meta) return;
        const room = roomsById.get(meta.roomId);
        if (!room) return;
        const isAuthorized = meta.role === 'tv' || room.hostId === meta.playerId;
        if (!isAuthorized) return;
        if (payload.gameId && PLAYROOM_GAMES_BY_ID[payload.gameId]?.engineType === 'playroom_live') {
          room.gameId = payload.gameId;
        }
        if (payload.settings) {
          room.settings = buildDefaultRoomSettings({ ...room.settings, ...payload.settings });
        }
        emitRoomState(io, room);
        emitDirectory(io);
      }
    );

    socket.on('room:kick', (payload: { targetPlayerId: string }) => {
      const meta = socketMeta.get(socket.id);
      if (!meta) return;
      const room = roomsById.get(meta.roomId);
      if (!room) return;
      const isAuthorized = meta.role === 'tv' || room.hostId === meta.playerId;
      if (!isAuthorized) return;
      const target = room.players.find((p) => p.id === payload?.targetPlayerId);
      if (!target || target.id === room.hostId) return;
      room.players = room.players.filter((p) => p.id !== target.id);
      room.playerTokens.delete(target.id);
      room.rateLimitMap.delete(target.id);
      room.rateLimitMap.delete(`chat_${target.id}`);
      const targetSocket = io.sockets.sockets.get(target.socketId);
      io.to(target.socketId).emit('room:kicked', { reason: 'Dikeluarkan oleh host room.' });
      if (socketMeta.get(target.socketId)?.roomId === room.roomId) {
        socketMeta.delete(target.socketId);
      }
      targetSocket?.leave(room.roomId);
      emitRoomState(io, room);
      emitDirectory(io);
    });

    socket.on('room:transfer_host', (payload: { targetPlayerId: string }) => {
      const meta = socketMeta.get(socket.id);
      if (!meta) return;
      const room = roomsById.get(meta.roomId);
      if (!room) return;
      const isAuthorized = meta.role === 'tv' || room.hostId === meta.playerId;
      if (!isAuthorized) return;
      const target = room.players.find((p) => p.id === payload?.targetPlayerId);
      if (!target) return;
      room.hostId = target.id;
      for (const p of room.players) p.isHost = p.id === target.id;
      emitRoomState(io, room);
    });

    socket.on('room:start', (_payload: unknown, ack?: (res: Record<string, unknown>) => void) => {
      const meta = socketMeta.get(socket.id);
      if (!meta) return;
      const room = roomsById.get(meta.roomId);
      if (!room) return;
      const isAuthorized = meta.role === 'tv' || room.hostId === meta.playerId;
      if (!isAuthorized) {
        ack?.({ ok: false, error: 'Hanya host yang dapat memulai pertandingan.' });
        return;
      }
      const connectedPlayers = room.players.filter((p) => p.connected);
      const gameDef = PLAYROOM_GAMES_BY_ID[room.gameId];
      const minNeeded = gameDef?.minPlayers || 1;
      if (connectedPlayers.length < minNeeded) {
        ack?.({ ok: false, error: `Minimal ${minNeeded} pemain terhubung untuk memulai ${gameDef?.name}.` });
        return;
      }
      for (const p of room.players) p.score = 0;
      room.phase = 'countdown';
      room.countdown = 3;
      room.activeGame = null;
      emitRoomState(io, room);
      emitDirectory(io);
      ack?.({ ok: true });
    });

    socket.on('room:back_to_lobby', () => {
      const meta = socketMeta.get(socket.id);
      if (!meta) return;
      const room = roomsById.get(meta.roomId);
      if (!room) return;
      const isAuthorized = meta.role === 'tv' || room.hostId === meta.playerId;
      if (!isAuthorized) return;
      room.phase = 'lobby';
      room.activeGame = null;
      room.matchId = null;
      for (const p of room.players) p.ready = p.isHost;
      emitRoomState(io, room);
      emitDirectory(io);
    });

    socket.on('room:chat', (payload: { text: string }) => {
      const meta = socketMeta.get(socket.id);
      if (!meta) return;
      const room = roomsById.get(meta.roomId);
      if (!room || !room.settings.chatEnabled) return;
      if (meta.role === 'spectator' && !room.settings.spectatorChatEnabled) return;

      const text = sanitizeChatText(payload?.text || '');
      if (!text) return;

      const now = Date.now();
      const hist = room.rateLimitMap.get(`chat_${meta.playerId}`) || [];
      const gate = isInputRateAllowed(hist, now, 3);
      if (!gate.allowed) return;
      room.rateLimitMap.set(`chat_${meta.playerId}`, gate.nextTimestamps);

      let senderName = 'TV Host';
      let senderColor = '#FACC15';
      let isHost = meta.role === 'tv';
      const isSpectator = meta.role === 'spectator';

      if (meta.role === 'player') {
        const p = room.players.find((x) => x.id === meta.playerId);
        if (!p) return;
        senderName = p.displayName;
        senderColor = p.color;
        isHost = p.isHost;
      } else if (meta.role === 'spectator') {
        const s = room.spectators.get(socket.id);
        senderName = s?.displayName || 'Penonton';
        senderColor = '#64748B';
      }

      room.chatMessages.push({
        id: `msg_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
        senderId: meta.playerId,
        senderName,
        senderColor,
        isHost,
        isSpectator,
        text,
        timestampMs: now,
      });
      room.chatMessages = room.chatMessages.slice(-40);
      emitRoomState(io, room);
    });

    // Strict universal input handler — spectators BLOCKED, rate-limited, seq validated!
    socket.on('input:send', (input: PlayroomUniversalInput) => {
      const meta = socketMeta.get(socket.id);
      if (!meta || meta.role !== 'player') return;
      const room = roomsById.get(meta.roomId);
      if (!room || room.phase !== 'playing' || !room.activeGame) return;
      if (!input || input.matchId !== room.activeGame.matchId) return;

      const player = room.players.find((p) => p.id === meta.playerId);
      if (!player || !player.connected) return;

      // Ignore spoofed playerId
      const safeInput: PlayroomUniversalInput = {
        ...input,
        roomId: room.roomId,
        playerId: player.id,
      };

      // Reject duplicate/out-of-order/non-finite seq for discrete actions
      const rawSeq = safeInput.seq;
      const hasValidSeq = typeof rawSeq === 'number' && Number.isFinite(rawSeq) && rawSeq > 0;
      if (typeof rawSeq === 'number' && (!Number.isFinite(rawSeq) || rawSeq <= player.lastInputSeq)) {
        return;
      }
      const now = Date.now();
      const hist = room.rateLimitMap.get(player.id) || [];
      const gate = isInputRateAllowed(hist, now, 35);
      if (!gate.allowed) return;
      room.rateLimitMap.set(player.id, gate.nextTimestamps);
      player.lastInputSeq = hasValidSeq ? rawSeq : player.lastInputSeq + 1;

      applyPlayroomInput(room.activeGame, safeInput, room.players);
      flushPrivatePrompts(io, room);
      if (room.activeGame.finished) {
        finishMatch(io, room);
      } else {
        io.to(room.roomId).emit('game:state', serializeGameState(room.activeGame));
      }
    });

    socket.on('room:leave', () => {
      handleLeaveSocket(io, socket, true);
    });

    socket.on('room:close', () => {
      const meta = socketMeta.get(socket.id);
      if (!meta) return;
      const room = roomsById.get(meta.roomId);
      if (!room) return;
      const isAuthorized = meta.role === 'tv' || room.hostId === meta.playerId;
      if (!isAuthorized) return;
      destroyRoom(io, room, 'Room ditutup oleh host.');
    });

    socket.on(
      'admin:close_room',
      async (
        payload: { roomCode: string; idToken?: string },
        ack?: (res: Record<string, unknown>) => void
      ) => {
        const ok = await verifyAdminIdToken(payload?.idToken);
        if (!ok) {
          ack?.({ ok: false, error: 'Akses admin tidak valid atau belum terverifikasi.' });
          return;
        }
        const room = resolveRoom(payload?.roomCode);
        if (!room) {
          ack?.({ ok: false, error: 'Room tidak ditemukan.' });
          return;
        }
        destroyRoom(io, room, 'Room ditutup oleh administrator.');
        ack?.({ ok: true });
      }
    );

    socket.on('disconnect', () => {
      handleLeaveSocket(io, socket, false);
    });
  });

  function handleLeaveSocket(ioInstance: SocketIOServer, socket: Socket, explicit: boolean) {
    const meta = socketMeta.get(socket.id);
    if (!meta) return;
    socketMeta.delete(socket.id);
    const room = roomsById.get(meta.roomId);
    if (!room) return;

    if (meta.role === 'tv') {
      room.tvSocketIds.delete(socket.id);
    } else if (meta.role === 'spectator') {
      room.spectators.delete(socket.id);
    } else if (meta.role === 'player') {
      const p = room.players.find((x) => x.id === meta.playerId);
      if (p) {
        if (explicit) {
          room.players = room.players.filter((x) => x.id !== p.id);
          room.playerTokens.delete(p.id);
          room.rateLimitMap.delete(p.id);
          room.rateLimitMap.delete(`chat_${p.id}`);
          if (room.hostId === p.id) {
            const nextHost = selectNextHostId(room.players, p.id);
            room.hostId = nextHost || '';
            for (const x of room.players) x.isHost = x.id === room.hostId;
          }
        } else if (p.socketId === socket.id) {
          // Keep slot & score for reconnection grace window (ignore stale socket disconnect)
          p.connected = false;
          p.disconnectedAtMs = Date.now();
        }
      }
    }

    emitRoomState(ioInstance, room);
    emitDirectory(ioInstance);
    cleanupRoomIfEmpty(ioInstance, room);
  }

  // Return JSON 404 for unknown API endpoints instead of HTML SPA fallback
  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, error: 'Endpoint API tidak ditemukan.' });
  });

  // Mount Vite middlewares in dev, serve static dist in production
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const shutdown = () => {
    clearInterval(tickTimer);
    io.close(() => {
      httpServer.close(() => process.exit(0));
    });
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);

  httpServer.listen(PORT, '0.0.0.0', () => {
    const lans = getLanUrls(PORT);
    console.log(`HAH?! PLAYROOM server running on http://localhost:${PORT}`);
    if (lans.length > 0) {
      console.log(`Local Wi-Fi URL(s): ${lans.join(', ')}`);
    }
  });
}

startServer().catch((err) => {
  console.error('Failed to start HAH?! server:', err);
  process.exit(1);
});
