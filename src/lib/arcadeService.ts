import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  ArcadeAiDifficulty,
  ArcadeBroadcastDoc,
  ArcadeBroadcastMessage,
  ArcadeBroadcastPlayerSnap,
  ArcadeGameId,
  ArcadeGameSettingsDoc,
  ArcadeMatchDoc,
  ArcadeMatchPlayer,
  ArcadeMatchResultDoc,
  ArcadePlayMode,
  ArcadePlayerStatsDoc,
  ArcadeQueueEntry,
  ArcadeReportDoc,
  ArcadeRoomChatMessage,
  ArcadeWordEntry,
} from '../types/arcade';
import { computeEloDelta, DEFAULT_ARCADE_RATING } from '../arcade/registry';
import { createInitialChessState, stateToFen } from '../arcade/engines/chessEngine';
import { createCheckersBoard, createConnectBoard } from '../arcade/engines/boardEngines';
import { DEFAULT_DRAW_WORDS } from '../arcade/engines/puzzleEngines';

const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateArcadeCode(): string {
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
  }
  return out;
}

export function buildInitialMatchStateJson(gameId: ArcadeGameId, variant?: string): string {
  if (gameId === 'chess') {
    return JSON.stringify({
      fen: stateToFen(createInitialChessState()),
      positionCounts: {},
    });
  }
  if (gameId === 'xo') {
    const size = variant === '5x5' ? 5 : 3;
    return JSON.stringify({ size, board: Array(size * size).fill('') });
  }
  if (gameId === 'connect') {
    return JSON.stringify({ board: createConnectBoard() });
  }
  if (gameId === 'checkers') {
    return JSON.stringify({ board: createCheckersBoard(), restrictFrom: null });
  }
  if (gameId === 'memory') {
    const icons = ['🍎', '🚀', '🎮', '⭐', '🔥', '💎', '🎵', '⚡'];
    const deck = [...icons, ...icons].sort(() => Math.random() - 0.5);
    return JSON.stringify({ deck, matched: [], flipped: [] });
  }
  if (gameId === 'draw') {
    const word = DEFAULT_DRAW_WORDS[Math.floor(Math.random() * DEFAULT_DRAW_WORDS.length)];
    return JSON.stringify({
      secretWord: word,
      drawerUid: '',
      strokes: [],
      guesses: [],
      roundStartedAtMs: Date.now(),
    });
  }
  if (gameId === 'reaction') {
    return JSON.stringify({
      phase: 'waiting',
      goAtMs: Date.now() + 2500 + Math.floor(Math.random() * 2500),
      times: {},
    });
  }
  return JSON.stringify({});
}

function parseTimerControl(tc?: string): { baseTimeMs: number; incrementMs: number } {
  if (!tc || tc === 'none') return { baseTimeMs: 0, incrementMs: 0 };
  const [mStr, incStr] = tc.split('+');
  const mins = Number(mStr) || 3;
  const inc = Number(incStr) || 0;
  return { baseTimeMs: mins * 60_000, incrementMs: inc * 1000 };
}

export async function createArcadeMatch(params: {
  gameId: ArcadeGameId;
  mode: 'duel' | 'party';
  host: { uid: string; displayName: string; avatarId: string };
  maxPlayers: number;
  timerControl?: string;
  isPublic?: boolean;
  variant?: string;
  maxRounds?: number;
  roundDurationSec?: number;
}): Promise<ArcadeMatchDoc> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    throw new Error('Silakan masuk dengan akun Google terlebih dahulu untuk bermain online.');
  }
  const id = `${params.gameId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const code = generateArcadeCode();
  const now = Date.now();
  const { baseTimeMs, incrementMs } = parseTimerControl(params.timerControl);

  const hostPlayer: ArcadeMatchPlayer = {
    uid: params.host.uid,
    displayName: params.host.displayName.slice(0, 32) || 'Pemain',
    avatarId: (params.host.avatarId || 'zap').slice(0, 24),
    seat: 0,
    score: 0,
    ready: true,
    connected: true,
    lastSeenMs: now,
    ...(baseTimeMs > 0 ? { timeRemainingMs: baseTimeMs } : {}),
  };

  const docData: ArcadeMatchDoc = {
    id,
    code,
    gameId: params.gameId,
    mode: params.mode,
    hostUid: params.host.uid,
    status: 'waiting',
    isPublic: params.isPublic !== false,
    maxPlayers: Math.max(2, Math.min(12, params.maxPlayers)),
    playerUids: [params.host.uid],
    players: { [params.host.uid]: hostPlayer },
    turnUid: params.host.uid,
    timerControl: params.timerControl || 'none',
    baseTimeMs,
    incrementMs,
    roundNumber: 1,
    maxRounds: params.maxRounds ?? (params.mode === 'party' ? 3 : 1),
    roundDurationSec: params.roundDurationSec ?? 60,
    roundFinishedUids: [],
    stateJson: buildInitialMatchStateJson(params.gameId, params.variant),
    moveHistory: [],
    lastMoveText: '',
    winnerUid: '',
    winReason: '',
    turnStartedAtMs: now,
    createdAtMs: now,
    updatedAtMs: now,
  };

  await setDoc(doc(db, 'arcade_matches', id), docData);
  return docData;
}

export async function findArcadeMatchByCode(code: string): Promise<ArcadeMatchDoc | null> {
  const clean = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (clean.length !== 6) return null;
  const snap = await getDocs(
    query(collection(db, 'arcade_matches'), where('code', '==', clean), limit(1))
  );
  if (snap.empty) return null;
  return snap.docs[0].data() as ArcadeMatchDoc;
}

export async function joinArcadeMatch(
  matchId: string,
  player: { uid: string; displayName: string; avatarId: string }
): Promise<ArcadeMatchDoc> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    throw new Error('Masuk dengan Google terlebih dahulu untuk bergabung ke pertandingan.');
  }
  const ref = doc(db, 'arcade_matches', matchId);
  return await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error('Ruang pertandingan tidak ditemukan.');
    const match = snap.data() as ArcadeMatchDoc;
    if (match.playerUids.includes(player.uid)) {
      const updated = {
        ...match.players,
        [player.uid]: {
          ...match.players[player.uid],
          connected: true,
          lastSeenMs: Date.now(),
        },
      };
      tx.update(ref, { players: updated, updatedAtMs: Date.now() });
      return { ...match, players: updated };
    }
    if (match.status !== 'waiting') {
      throw new Error('Pertandingan sudah dimulai atau sudah berakhir.');
    }
    if (match.playerUids.length >= match.maxPlayers) {
      throw new Error('Ruang pertandingan sudah penuh.');
    }
    const now = Date.now();
    const seat = match.playerUids.length;
    const nextPlayer: ArcadeMatchPlayer = {
      uid: player.uid,
      displayName: player.displayName.slice(0, 32) || 'Pemain',
      avatarId: (player.avatarId || 'zap').slice(0, 24),
      seat,
      score: 0,
      ready: true,
      connected: true,
      lastSeenMs: now,
      ...(match.baseTimeMs && match.baseTimeMs > 0 ? { timeRemainingMs: match.baseTimeMs } : {}),
    };
    const nextUids = [...match.playerUids, player.uid];
    const nextPlayers = { ...match.players, [player.uid]: nextPlayer };
    const shouldAutoStart = match.mode === 'duel' && nextUids.length === 2;
    const nextStatus = shouldAutoStart ? 'playing' : match.status;
    tx.update(ref, {
      playerUids: nextUids,
      players: nextPlayers,
      status: nextStatus,
      turnStartedAtMs: now,
      updatedAtMs: now,
    });
    return {
      ...match,
      playerUids: nextUids,
      players: nextPlayers,
      status: nextStatus,
      turnStartedAtMs: now,
      updatedAtMs: now,
    };
  });
}

export function subscribeArcadeMatch(
  matchId: string,
  cb: (match: ArcadeMatchDoc | null) => void
): () => void {
  return onSnapshot(
    doc(db, 'arcade_matches', matchId),
    (snap) => {
      cb(snap.exists() ? (snap.data() as ArcadeMatchDoc) : null);
    },
    () => cb(null)
  );
}

export async function updateArcadeMatchState(
  matchId: string,
  patch: Partial<Pick<
    ArcadeMatchDoc,
    | 'status'
    | 'stateJson'
    | 'turnUid'
    | 'moveHistory'
    | 'lastMoveText'
    | 'winnerUid'
    | 'winReason'
    | 'players'
    | 'roundNumber'
    | 'roundFinishedUids'
    | 'broadcastId'
    | 'turnStartedAtMs'
  >>
): Promise<void> {
  await updateDoc(doc(db, 'arcade_matches', matchId), {
    ...patch,
    updatedAtMs: Date.now(),
  });
}

// ======================== ARCADE PARTY ROOM HELPERS ========================
export async function fetchPublicPartyRooms(gameId?: ArcadeGameId): Promise<ArcadeMatchDoc[]> {
  try {
    const constraints = gameId
      ? [
          where('isPublic', '==', true),
          where('mode', '==', 'party'),
          where('gameId', '==', gameId),
          where('status', '==', 'waiting'),
          limit(20),
        ]
      : [
          where('isPublic', '==', true),
          where('mode', '==', 'party'),
          where('status', '==', 'waiting'),
          limit(25),
        ];
    const snap = await getDocs(query(collection(db, 'arcade_matches'), ...constraints));
    return snap.docs
      .map((d) => d.data() as ArcadeMatchDoc)
      .filter((m) => m.playerUids.length < m.maxPlayers)
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch {
    return [];
  }
}

export async function toggleArcadePlayerReady(
  matchId: string,
  uid: string,
  ready: boolean
): Promise<void> {
  const ref = doc(db, 'arcade_matches', matchId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const match = snap.data() as ArcadeMatchDoc;
    if (!match.players[uid]) return;
    tx.update(ref, {
      [`players.${uid}.ready`]: ready,
      [`players.${uid}.lastSeenMs`]: Date.now(),
      updatedAtMs: Date.now(),
    });
  });
}

export async function kickArcadePlayer(matchId: string, targetUid: string): Promise<void> {
  const ref = doc(db, 'arcade_matches', matchId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const match = snap.data() as ArcadeMatchDoc;
    if (match.hostUid === targetUid) return;
    if (!match.playerUids.includes(targetUid)) return;
    const nextUids = match.playerUids.filter((id) => id !== targetUid);
    const nextPlayers = { ...match.players };
    delete nextPlayers[targetUid];
    tx.update(ref, {
      playerUids: nextUids,
      players: nextPlayers,
      updatedAtMs: Date.now(),
    });
  });
}

export async function submitArcadePartyScore(
  matchId: string,
  uid: string,
  scoreToAdd: number,
  markRoundFinished: boolean
): Promise<ArcadeMatchDoc | null> {
  const ref = doc(db, 'arcade_matches', matchId);
  return await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return null;
    const match = snap.data() as ArcadeMatchDoc;
    const player = match.players[uid];
    if (!player) return match;
    const safeDelta = Math.max(0, Math.round(scoreToAdd || 0));
    const nextScore = Math.max(0, (player.score || 0) + safeDelta);
    const prevFinished = Array.isArray(match.roundFinishedUids) ? match.roundFinishedUids : [];
    const nextFinished =
      markRoundFinished && !prevFinished.includes(uid) ? [...prevFinished, uid] : prevFinished;

    const nextPlayers = {
      ...match.players,
      [uid]: {
        ...player,
        score: nextScore,
        lastSeenMs: Date.now(),
      },
    };
    tx.update(ref, {
      players: nextPlayers,
      roundFinishedUids: nextFinished,
      lastMoveText: `${player.displayName} mencatat +${safeDelta} poin`,
      updatedAtMs: Date.now(),
    });
    return {
      ...match,
      players: nextPlayers,
      roundFinishedUids: nextFinished,
    };
  });
}

export async function advanceArcadePartyRound(matchId: string): Promise<void> {
  const ref = doc(db, 'arcade_matches', matchId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const match = snap.data() as ArcadeMatchDoc;
    if (match.roundNumber >= match.maxRounds) {
      const sorted = Object.values(match.players).sort((a, b) => (b.score || 0) - (a.score || 0));
      const top = sorted[0];
      const second = sorted[1];
      const winnerUid = top && second && top.score === second.score ? 'draw' : top?.uid || 'draw';
      tx.update(ref, {
        status: 'finished',
        winnerUid,
        winReason: winnerUid === 'draw' ? 'Skor seri!' : `Juara Party: ${top?.displayName || ''}`,
        updatedAtMs: Date.now(),
      });
    } else {
      tx.update(ref, {
        roundNumber: match.roundNumber + 1,
        roundFinishedUids: [],
        turnStartedAtMs: Date.now(),
        lastMoveText: `Ronde ${match.roundNumber + 1} dimulai!`,
        updatedAtMs: Date.now(),
      });
    }
  });
}

export async function restartArcadePartyMatch(matchId: string): Promise<void> {
  const ref = doc(db, 'arcade_matches', matchId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const match = snap.data() as ArcadeMatchDoc;
    const resetPlayers: Record<string, ArcadeMatchPlayer> = {};
    for (const [uid, p] of Object.entries(match.players)) {
      resetPlayers[uid] = { ...p, score: 0, ready: uid === match.hostUid ? true : p.ready };
    }
    tx.update(ref, {
      status: 'waiting',
      roundNumber: 1,
      roundFinishedUids: [],
      winnerUid: '',
      winReason: '',
      players: resetPlayers,
      stateJson: buildInitialMatchStateJson(match.gameId),
      lastMoveText: 'Room siap untuk Party baru!',
      turnStartedAtMs: Date.now(),
      updatedAtMs: Date.now(),
    });
  });
}

export function subscribeArcadeRoomChat(
  matchId: string,
  cb: (msgs: ArcadeRoomChatMessage[]) => void
): () => void {
  return onSnapshot(
    query(
      collection(db, 'arcade_matches', matchId, 'messages'),
      orderBy('createdAtMs', 'asc'),
      limit(60)
    ),
    (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ArcadeRoomChatMessage, 'id'>) })));
    },
    () => cb([])
  );
}

export async function sendArcadeRoomChat(
  matchId: string,
  senderName: string,
  text: string
): Promise<void> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) return;
  const clean = text.trim().slice(0, 220);
  if (!clean) return;
  await addDoc(collection(db, 'arcade_matches', matchId, 'messages'), {
    senderUid: auth.currentUser.uid,
    senderName: (senderName || 'Pemain').slice(0, 32),
    text: clean,
    createdAtMs: Date.now(),
  });
}

export async function recordArcadeMatchResult(
  match: ArcadeMatchDoc,
  winnerUid: string,
  winReason: string,
  isRated: boolean
): Promise<ArcadeMatchResultDoc | null> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) return null;
  const resultRef = doc(db, 'arcade_match_results', match.id);
  const existing = await getDoc(resultRef).catch(() => null);
  if (existing && existing.exists()) {
    return existing.data() as ArcadeMatchResultDoc;
  }

  const durationSec = Math.max(1, Math.round((Date.now() - match.createdAtMs) / 1000));
  const scores: Record<string, number> = {};
  const ratingDeltas: Record<string, number> = {};

  for (const uid of match.playerUids) {
    scores[uid] = match.players[uid]?.score || 0;
    ratingDeltas[uid] = 0;
  }

  if (isRated && match.mode === 'duel' && match.playerUids.length === 2) {
    const [u1, u2] = match.playerUids;
    const [s1Snap, s2Snap] = await Promise.all([
      getDoc(doc(db, 'arcade_player_statistics', u1)).catch(() => null),
      getDoc(doc(db, 'arcade_player_statistics', u2)).catch(() => null),
    ]);
    const r1 = (s1Snap?.data()?.ratings?.[match.gameId] as number) || DEFAULT_ARCADE_RATING;
    const r2 = (s2Snap?.data()?.ratings?.[match.gameId] as number) || DEFAULT_ARCADE_RATING;
    const outcome1: 1 | 0.5 | 0 = winnerUid === 'draw' ? 0.5 : winnerUid === u1 ? 1 : 0;
    const d1 = computeEloDelta(r1, r2, outcome1);
    ratingDeltas[u1] = d1;
    ratingDeltas[u2] = -d1;
  }

  const resultDoc: ArcadeMatchResultDoc = {
    matchId: match.id,
    gameId: match.gameId,
    mode: match.mode,
    playerUids: match.playerUids,
    winnerUid,
    scores,
    ratingDeltas,
    durationSec,
    reason: winReason,
    createdAtMs: Date.now(),
  };

  await setDoc(resultRef, resultDoc);
  return resultDoc;
}

// ======================== QUICK MATCH MATCHMAKING ========================
export async function enterMatchmakingQueue(params: {
  uid: string;
  displayName: string;
  avatarId: string;
  gameId: ArcadeGameId;
  rating: number;
  timerControl: string;
}): Promise<{ matchedMatchId?: string; queueId: string }> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    throw new Error('Masuk dengan Google terlebih dahulu untuk Quick Match.');
  }

  // Look for waiting opponent with same gameId
  const snap = await getDocs(
    query(
      collection(db, 'arcade_matchmaking_queue'),
      where('gameId', '==', params.gameId),
      where('status', '==', 'waiting'),
      limit(15)
    )
  );

  const candidates = snap.docs
    .map((d) => d.data() as ArcadeQueueEntry)
    .filter((e) => e.uid !== params.uid && Date.now() - e.createdAtMs < 180_000)
    .sort((a, b) => Math.abs(a.rating - params.rating) - Math.abs(b.rating - params.rating));

  if (candidates.length > 0) {
    const opp = candidates[0];
    // Create match with current user as host so Firestore rule (incoming().hostUid == request.auth.uid) succeeds.
    // The waiting opponent automatically joins when their queue entry updates to status='matched'.
    const match = await createArcadeMatch({
      gameId: params.gameId,
      mode: 'duel',
      host: {
        uid: params.uid,
        displayName: params.displayName,
        avatarId: params.avatarId,
      },
      maxPlayers: 2,
      timerControl: opp.timerControl || params.timerControl,
      isPublic: true,
    });
    const matched = await updateDoc(doc(db, 'arcade_matchmaking_queue', opp.id), {
      status: 'matched',
      matchedMatchId: match.id,
      updatedAtMs: Date.now(),
    })
      .then(() => true)
      .catch(() => false);
    if (matched) {
      return { matchedMatchId: match.id, queueId: '' };
    }
    await deleteDoc(doc(db, 'arcade_matches', match.id)).catch(() => {});
  }

  const queueId = `${params.gameId}_${params.uid}`;
  const entry: ArcadeQueueEntry = {
    id: queueId,
    uid: params.uid,
    displayName: params.displayName.slice(0, 32),
    avatarId: (params.avatarId || 'zap').slice(0, 24),
    gameId: params.gameId,
    rating: params.rating || DEFAULT_ARCADE_RATING,
    timerControl: params.timerControl || 'none',
    status: 'waiting',
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
  await setDoc(doc(db, 'arcade_matchmaking_queue', queueId), entry);
  return { queueId };
}

export function subscribeQueueEntry(
  queueId: string,
  cb: (entry: ArcadeQueueEntry | null) => void
): () => void {
  return onSnapshot(doc(db, 'arcade_matchmaking_queue', queueId), (snap) => {
    cb(snap.exists() ? (snap.data() as ArcadeQueueEntry) : null);
  });
}

export async function cancelMatchmakingQueue(queueId: string): Promise<void> {
  if (!queueId) return;
  await deleteDoc(doc(db, 'arcade_matchmaking_queue', queueId)).catch(() => {});
}

// ======================== HAH?! TV BROADCASTS ========================
const MAX_BROADCAST_STATE_BYTES = 110_000;

export async function createArcadeBroadcast(params: {
  matchId: string;
  gameId: ArcadeGameId;
  sourceType?: ArcadePlayMode;
  title: string;
  hostUid: string;
  hostName: string;
  isPublic: boolean;
  chatEnabled?: boolean;
  leaderboardVisible?: boolean;
  infoVisible?: boolean;
  liveStateJson?: string;
  liveStatus?: 'waiting' | 'playing' | 'finished';
  liveLabel?: string;
  liveScore?: number;
  livePlayers?: ArcadeBroadcastPlayerSnap[];
  liveWinnerText?: string;
  liveMoveHistory?: string[];
  liveRound?: number;
  liveMaxRounds?: number;
}): Promise<ArcadeBroadcastDoc> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    throw new Error('Masuk dengan Google terlebih dahulu untuk menyiarkan ke HAH?! TV.');
  }
  const id = `TV${generateArcadeCode()}`;
  const now = Date.now();
  const safeState =
    typeof params.liveStateJson === 'string' && params.liveStateJson.length <= MAX_BROADCAST_STATE_BYTES
      ? params.liveStateJson
      : undefined;
  const docData: ArcadeBroadcastDoc = {
    id,
    matchId: params.matchId || '',
    gameId: params.gameId,
    sourceType: params.sourceType || (params.matchId ? 'duel' : 'solo'),
    title: params.title.slice(0, 80),
    hostUid: params.hostUid,
    hostName: params.hostName.slice(0, 32),
    isPublic: params.isPublic,
    accessCode: params.isPublic ? '' : generateArcadeCode(),
    status: 'live',
    chatEnabled: params.chatEnabled !== false,
    leaderboardVisible: params.leaderboardVisible !== false,
    infoVisible: params.infoVisible !== false,
    allowReplay: false,
    viewerCount: 0,
    ...(safeState !== undefined ? { liveStateJson: safeState } : {}),
    ...(params.liveStatus ? { liveStatus: params.liveStatus } : {}),
    ...(params.liveLabel !== undefined ? { liveLabel: params.liveLabel.slice(0, 120) } : {}),
    ...(typeof params.liveScore === 'number' ? { liveScore: Math.round(params.liveScore) } : {}),
    ...(params.livePlayers ? { livePlayers: params.livePlayers.slice(0, 12) } : {}),
    ...(params.liveWinnerText !== undefined ? { liveWinnerText: params.liveWinnerText.slice(0, 120) } : {}),
    ...(params.liveMoveHistory ? { liveMoveHistory: params.liveMoveHistory.slice(-40) } : {}),
    ...(typeof params.liveRound === 'number' ? { liveRound: params.liveRound } : {}),
    ...(typeof params.liveMaxRounds === 'number' ? { liveMaxRounds: params.liveMaxRounds } : {}),
    startedAtMs: now,
    updatedAtMs: now,
  };
  await setDoc(doc(db, 'arcade_broadcasts', id), docData);
  if (params.matchId && !params.matchId.startsWith('solo_')) {
    await updateArcadeMatchState(params.matchId, { broadcastId: id }).catch(() => {});
  }
  return docData;
}

export async function updateArcadeBroadcastSnapshot(
  broadcastId: string,
  patch: Partial<{
    liveStateJson: string;
    liveStatus: 'waiting' | 'playing' | 'finished';
    liveLabel: string;
    liveScore: number;
    livePlayers: ArcadeBroadcastPlayerSnap[];
    liveWinnerText: string;
    liveMoveHistory: string[];
    liveRound: number;
    liveMaxRounds: number;
  }>
): Promise<void> {
  if (!broadcastId || !auth.currentUser || !auth.currentUser.emailVerified) return;
  const payload: Record<string, unknown> = { updatedAtMs: Date.now() };
  if (typeof patch.liveStateJson === 'string') {
    if (patch.liveStateJson.length > MAX_BROADCAST_STATE_BYTES) return;
    payload.liveStateJson = patch.liveStateJson;
  }
  if (patch.liveStatus) payload.liveStatus = patch.liveStatus;
  if (patch.liveLabel !== undefined) payload.liveLabel = patch.liveLabel.slice(0, 120);
  if (typeof patch.liveScore === 'number') payload.liveScore = Math.round(patch.liveScore);
  if (Array.isArray(patch.livePlayers)) payload.livePlayers = patch.livePlayers.slice(0, 12);
  if (patch.liveWinnerText !== undefined) payload.liveWinnerText = patch.liveWinnerText.slice(0, 120);
  if (Array.isArray(patch.liveMoveHistory)) payload.liveMoveHistory = patch.liveMoveHistory.slice(-40);
  if (typeof patch.liveRound === 'number') payload.liveRound = patch.liveRound;
  if (typeof patch.liveMaxRounds === 'number') payload.liveMaxRounds = patch.liveMaxRounds;
  await updateDoc(doc(db, 'arcade_broadcasts', broadcastId), payload).catch(() => {});
}

export function subscribeArcadeBroadcast(
  broadcastId: string,
  cb: (b: ArcadeBroadcastDoc | null) => void
): () => void {
  return onSnapshot(
    doc(db, 'arcade_broadcasts', broadcastId),
    (snap) => cb(snap.exists() ? (snap.data() as ArcadeBroadcastDoc) : null),
    () => cb(null)
  );
}

export async function fetchPublicLiveBroadcasts(): Promise<ArcadeBroadcastDoc[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'arcade_broadcasts'),
        where('isPublic', '==', true),
        where('status', '==', 'live'),
        limit(30)
      )
    );
    return snap.docs.map((d) => d.data() as ArcadeBroadcastDoc);
  } catch {
    return [];
  }
}

export async function fetchAllBroadcastsAdmin(): Promise<ArcadeBroadcastDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'arcade_broadcasts'), limit(50)));
    return snap.docs
      .map((d) => d.data() as ArcadeBroadcastDoc)
      .sort((a, b) => b.startedAtMs - a.startedAtMs);
  } catch {
    return [];
  }
}

export async function endArcadeBroadcast(broadcastId: string): Promise<void> {
  await updateDoc(doc(db, 'arcade_broadcasts', broadcastId), {
    status: 'ended',
    updatedAtMs: Date.now(),
  });
}

export async function sendTvViewerHeartbeat(broadcastId: string, viewerId: string): Promise<void> {
  await setDoc(doc(db, 'arcade_broadcasts', broadcastId, 'viewers', viewerId), {
    viewerId,
    lastSeenMs: Date.now(),
  }).catch(() => {});
}

export function subscribeTvViewerCount(
  broadcastId: string,
  cb: (count: number) => void
): () => void {
  return onSnapshot(
    collection(db, 'arcade_broadcasts', broadcastId, 'viewers'),
    (snap) => {
      const cutoff = Date.now() - 45_000;
      const active = snap.docs.filter((d) => ((d.data()?.lastSeenMs as number) || 0) >= cutoff);
      cb(active.length);
    },
    () => cb(0)
  );
}

export function subscribeTvMessages(
  broadcastId: string,
  cb: (msgs: ArcadeBroadcastMessage[]) => void
): () => void {
  return onSnapshot(
    query(
      collection(db, 'arcade_broadcasts', broadcastId, 'messages'),
      orderBy('createdAtMs', 'asc'),
      limit(60)
    ),
    (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ArcadeBroadcastMessage, 'id'>) })));
    },
    () => cb([])
  );
}

export async function sendTvMessage(
  broadcastId: string,
  senderName: string,
  text: string
): Promise<void> {
  const clean = text.trim().slice(0, 200);
  if (!clean) return;
  await addDoc(collection(db, 'arcade_broadcasts', broadcastId, 'messages'), {
    senderName: (senderName || 'Penonton TV').slice(0, 24),
    senderUid: auth.currentUser?.uid || 'guest',
    text: clean,
    createdAtMs: Date.now(),
  });
}

// ======================== PLAYER STATS & ADMIN ========================
export async function syncArcadePlayerStats(stats: ArcadePlayerStatsDoc): Promise<void> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) return;
  await setDoc(doc(db, 'arcade_player_statistics', stats.uid), stats, { merge: true }).catch(() => {});
}

export async function fetchArcadeLeaderboard(gameId?: ArcadeGameId): Promise<ArcadePlayerStatsDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'arcade_player_statistics'), limit(60)));
    const list = snap.docs.map((d) => d.data() as ArcadePlayerStatsDoc);
    if (gameId) {
      return list
        .filter((p) => (p.gamesByGame?.[gameId] || 0) > 0)
        .sort(
          (a, b) =>
            ((b.ratings?.[gameId] || DEFAULT_ARCADE_RATING) -
              (a.ratings?.[gameId] || DEFAULT_ARCADE_RATING))
        )
        .slice(0, 25);
    }
    return list.sort((a, b) => b.totalWins - a.totalWins).slice(0, 25);
  } catch {
    return [];
  }
}

export async function fetchArcadeGameSettings(): Promise<Record<string, ArcadeGameSettingsDoc>> {
  try {
    const snap = await getDocs(query(collection(db, 'arcade_game_settings'), limit(40)));
    const map: Record<string, ArcadeGameSettingsDoc> = {};
    for (const d of snap.docs) {
      map[d.id] = d.data() as ArcadeGameSettingsDoc;
    }
    return map;
  } catch {
    return {};
  }
}

export async function saveArcadeGameSettingsAdmin(
  gameId: ArcadeGameId,
  patch: {
    enabled: boolean;
    maintenance: boolean;
    maintenanceNote: string;
    defaultDifficulty: ArcadeAiDifficulty;
  }
): Promise<void> {
  await setDoc(doc(db, 'arcade_game_settings', gameId), {
    gameId,
    ...patch,
    updatedBy: auth.currentUser?.uid || 'admin',
    updatedAt: serverTimestamp(),
  });
}

export async function fetchArcadeMatchesAdmin(): Promise<ArcadeMatchDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'arcade_matches'), limit(60)));
    return snap.docs
      .map((d) => d.data() as ArcadeMatchDoc)
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch {
    return [];
  }
}

export async function fetchArcadeReportsAdmin(): Promise<ArcadeReportDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'arcade_reports'), limit(60)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ArcadeReportDoc, 'id'>) }))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch {
    return [];
  }
}

export async function submitArcadeReport(params: {
  matchId: string;
  gameId: ArcadeGameId;
  reason: string;
  details: string;
  reporterName: string;
}): Promise<void> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    throw new Error('Masuk dengan Google terlebih dahulu untuk mengirim laporan.');
  }
  await addDoc(collection(db, 'arcade_reports'), {
    matchId: params.matchId.slice(0, 80),
    gameId: params.gameId,
    reporterUid: auth.currentUser.uid,
    reporterName: params.reporterName.slice(0, 32),
    reason: params.reason.slice(0, 60),
    details: params.details.slice(0, 400),
    status: 'open',
    createdAtMs: Date.now(),
  });
}

export async function updateArcadeReportStatusAdmin(
  reportId: string,
  status: 'resolved' | 'dismissed'
): Promise<void> {
  await updateDoc(doc(db, 'arcade_reports', reportId), { status });
}

export async function fetchArcadeWordBank(): Promise<ArcadeWordEntry[]> {
  try {
    const snap = await getDocs(query(collection(db, 'arcade_word_bank'), limit(150)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ArcadeWordEntry, 'id'>) }));
  } catch {
    return [];
  }
}

export async function saveArcadeWordAdmin(word: Omit<ArcadeWordEntry, 'id'>, existingId?: string): Promise<void> {
  const payload = {
    word: word.word.trim().toUpperCase().slice(0, 32),
    clue: word.clue.trim().slice(0, 140),
    language: word.language,
    category: word.category.trim().slice(0, 40) || 'Umum',
    difficulty: word.difficulty,
    active: word.active !== false,
  };
  if (existingId) {
    await setDoc(doc(db, 'arcade_word_bank', existingId), payload);
  } else {
    await addDoc(collection(db, 'arcade_word_bank'), payload);
  }
}

export async function deleteArcadeWordAdmin(id: string): Promise<void> {
  await deleteDoc(doc(db, 'arcade_word_bank', id));
}

export async function fetchArcadeAdminSummary(): Promise<{
  totalMatches: number;
  activeMatches: number;
  liveBroadcasts: number;
  openReports: number;
  totalPlayers: number;
  queueWaiting: number;
}> {
  const safe = async (name: string, ...c: Parameters<typeof query>[1][]) => {
    try {
      const q = c.length > 0 ? query(collection(db, name), ...c) : collection(db, name);
      return (await getCountFromServer(q)).data().count;
    } catch {
      return 0;
    }
  };
  const [totalMatches, activeMatches, liveBroadcasts, openReports, totalPlayers, queueWaiting] =
    await Promise.all([
      safe('arcade_matches'),
      safe('arcade_matches', where('status', '==', 'playing')),
      safe('arcade_broadcasts', where('status', '==', 'live')),
      safe('arcade_reports', where('status', '==', 'open')),
      safe('arcade_player_statistics'),
      safe('arcade_matchmaking_queue', where('status', '==', 'waiting')),
    ]);
  return { totalMatches, activeMatches, liveBroadcasts, openReports, totalPlayers, queueWaiting };
}
