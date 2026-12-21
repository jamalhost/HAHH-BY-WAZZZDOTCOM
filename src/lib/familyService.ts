import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  runTransaction,
  setDoc,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';
import { CategoryId, Difficulty, Question } from '../types';
import {
  FamilyAnswer,
  FamilyAnswerMode,
  FamilyBuzz,
  FamilyPlayer,
  FamilyRoom,
  FamilyRoundMode,
  FamilyVote,
} from '../types/family';
import { buildSessionQuestions } from '../game/engine';
import {
  computeFamilyPoints,
  pickFirstBuzzer,
  pickRoundAnswerMode,
} from '../game/family';
import { generateRoomCode, isValidRoomCodeFormat, normalizeRoomCode } from '../game/multiplayer';
import { db } from './firebase';

const DEVICE_ID_KEY = 'hah_family_device_id';
const HOST_TOKENS_KEY = 'hah_family_host_tokens';

function randomToken(len = 16): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function getOrCreateFamilyDeviceId(): string {
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,40}$/.test(existing)) return existing;
    const next = `fam_${randomToken(18)}`;
    window.localStorage.setItem(DEVICE_ID_KEY, next);
    return next;
  } catch {
    return `fam_${randomToken(18)}`;
  }
}

export function saveFamilyHostToken(roomCode: string, token: string): void {
  try {
    const raw = window.localStorage.getItem(HOST_TOKENS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[normalizeRoomCode(roomCode)] = token;
    window.localStorage.setItem(HOST_TOKENS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getFamilyHostToken(roomCode: string): string | null {
  try {
    const raw = window.localStorage.getItem(HOST_TOKENS_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[normalizeRoomCode(roomCode)] || null;
  } catch {
    return null;
  }
}

export function sanitizeFamilyName(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, 24);
  return cleaned || 'Keluarga HAH';
}

export async function checkFamilyRoomExists(roomCode: string): Promise<boolean> {
  const code = normalizeRoomCode(roomCode);
  if (!isValidRoomCodeFormat(code)) return false;
  try {
    const snap = await getDoc(doc(db, 'family_rooms', code));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function createFamilyRoom(params: {
  title?: string;
  hostName: string;
  category: CategoryId | 'semua';
  difficulty: Difficulty | 'semua';
  answerMode: FamilyAnswerMode;
  durationSec: number; // 0 = unlimited, or 5..120
  questionCount: number; // 5..30
  showOptionsOnTv: boolean;
  questionPool: Question[];
}): Promise<{ code: string; hostToken: string }> {
  const clampedCount = Math.max(5, Math.min(30, Math.round(params.questionCount)));
  const clampedDuration =
    params.durationSec <= 0 ? 0 : Math.max(5, Math.min(120, Math.round(params.durationSec)));

  const built = buildSessionQuestions({
    pool: params.questionPool,
    mode: 'solo',
    category: params.category,
    difficulty: params.difficulty,
    count: clampedCount,
  });

  if (built.length < 3) {
    throw new Error('Jumlah soal untuk filter ini kurang. Pilih "Semua Kategori" atau "Semua Tingkat".');
  }

  let code = '';
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const cand = generateRoomCode();
    const existing = await getDoc(doc(db, 'family_rooms', cand));
    if (!existing.exists()) {
      code = cand;
      break;
    }
  }
  if (!code) throw new Error('Gagal membuat kode ruang keluarga. Coba lagi sebentar.');

  const hostToken = randomToken(20);
  const now = Date.now();
  const room: FamilyRoom = {
    code,
    title: (params.title || 'Malam Kuis Keluarga').trim().slice(0, 60),
    hostToken,
    hostName: sanitizeFamilyName(params.hostName),
    category: params.category,
    difficulty: params.difficulty,
    answerMode: params.answerMode,
    currentRoundMode: pickRoundAnswerMode(params.answerMode, 0),
    durationSec: clampedDuration,
    showOptionsOnTv: params.showOptionsOnTv,
    questionIds: built.map((q) => q.id),
    questionCount: built.length,
    currentIndex: 0,
    phase: 'waiting',
    buzzerWinnerId: '',
    buzzerWinnerName: '',
    buzzerWinnerAvatar: '',
    buzzerWinnerAtMs: 0,
    buzzerBlockedIds: [],
    roundCorrectIds: [],
    revealSummary: '',
    roundStartedAtMs: now,
    updatedAtMs: now,
    createdAtMs: now,
  };

  await setDoc(doc(db, 'family_rooms', code), room);
  saveFamilyHostToken(code, hostToken);
  return { code, hostToken };
}

export async function joinFamilyRoom(params: {
  roomCode: string;
  playerId: string;
  displayName: string;
  avatarId: string;
}): Promise<FamilyRoom> {
  const code = normalizeRoomCode(params.roomCode);
  if (!isValidRoomCodeFormat(code)) {
    throw new Error('Kode room harus 6 huruf/angka.');
  }
  const snap = await getDoc(doc(db, 'family_rooms', code));
  if (!snap.exists()) {
    throw new Error('Room Mode Keluarga dengan kode tersebut tidak ditemukan.');
  }
  const room = snap.data() as FamilyRoom;
  const now = Date.now();
  const playerRef = doc(db, 'family_rooms', code, 'players', params.playerId);
  const existingPlayer = await getDoc(playerRef);
  if (existingPlayer.exists()) {
    await updateDoc(playerRef, {
      displayName: sanitizeFamilyName(params.displayName),
      avatarId: (params.avatarId || 'petir').slice(0, 24),
      updatedAtMs: now,
    });
  } else {
    const player: FamilyPlayer = {
      id: params.playerId,
      displayName: sanitizeFamilyName(params.displayName),
      avatarId: (params.avatarId || 'petir').slice(0, 24),
      score: 0,
      correctCount: 0,
      streak: 0,
      joinedAtMs: now,
      updatedAtMs: now,
    };
    await setDoc(playerRef, player);
  }
  return room;
}

export function subscribeFamilyRoom(
  roomCode: string,
  onUpdate: (room: FamilyRoom | null) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'family_rooms', normalizeRoomCode(roomCode)),
    (snap) => {
      onUpdate(snap.exists() ? (snap.data() as FamilyRoom) : null);
    },
    () => onUpdate(null)
  );
}

export function subscribeFamilyPlayers(
  roomCode: string,
  onUpdate: (players: FamilyPlayer[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'family_rooms', normalizeRoomCode(roomCode), 'players'),
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as FamilyPlayer));
    },
    () => onUpdate([])
  );
}

export function subscribeFamilyBuzzes(
  roomCode: string,
  onUpdate: (buzzes: FamilyBuzz[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'family_rooms', normalizeRoomCode(roomCode), 'buzzes'),
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as FamilyBuzz));
    },
    () => onUpdate([])
  );
}

export function subscribeFamilyAnswers(
  roomCode: string,
  onUpdate: (answers: FamilyAnswer[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'family_rooms', normalizeRoomCode(roomCode), 'answers'),
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as FamilyAnswer));
    },
    () => onUpdate([])
  );
}

export function subscribeFamilyVotes(
  roomCode: string,
  onUpdate: (votes: FamilyVote[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'family_rooms', normalizeRoomCode(roomCode), 'votes'),
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as FamilyVote));
    },
    () => onUpdate([])
  );
}

async function clearRoundSubcollections(roomCode: string) {
  const code = normalizeRoomCode(roomCode);
  const subNames = ['buzzes', 'answers', 'votes'] as const;
  await Promise.all(
    subNames.map(async (sub) => {
      const snap = await getDocs(collection(db, 'family_rooms', code, sub));
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref).catch(() => {})));
    })
  );
}

export async function startFamilyGame(room: FamilyRoom): Promise<void> {
  const code = normalizeRoomCode(room.code);
  await clearRoundSubcollections(code);
  const now = Date.now();
  await updateDoc(doc(db, 'family_rooms', code), {
    phase: 'question',
    currentIndex: 0,
    currentRoundMode: pickRoundAnswerMode(room.answerMode, 0),
    buzzerWinnerId: '',
    buzzerWinnerName: '',
    buzzerWinnerAvatar: '',
    buzzerWinnerAtMs: 0,
    buzzerBlockedIds: [],
    roundCorrectIds: [],
    revealSummary: '',
    roundStartedAtMs: now,
    updatedAtMs: now,
  });
}

export async function pressFamilyBuzzer(params: {
  roomCode: string;
  player: FamilyPlayer;
}): Promise<boolean> {
  const code = normalizeRoomCode(params.roomCode);
  const now = Date.now();
  const roomRef = doc(db, 'family_rooms', code);
  const buzzRef = doc(db, 'family_rooms', code, 'buzzes', params.player.id);

  await setDoc(buzzRef, {
    playerId: params.player.id,
    displayName: params.player.displayName,
    avatarId: params.player.avatarId,
    buzzedAtMs: now,
  } as FamilyBuzz);

  // Atomically claim the buzzer winner slot if still open
  let won = false;
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(roomRef);
    if (!snap.exists()) return;
    const room = snap.data() as FamilyRoom;
    if (room.phase !== 'question') return;
    if (room.buzzerWinnerId) return;
    if (room.buzzerBlockedIds?.includes(params.player.id)) return;
    tx.update(roomRef, {
      phase: 'buzzed',
      buzzerWinnerId: params.player.id,
      buzzerWinnerName: params.player.displayName,
      buzzerWinnerAvatar: params.player.avatarId,
      buzzerWinnerAtMs: now,
      updatedAtMs: now,
    });
    won = true;
  });

  return won;
}

export async function submitFamilyAnswer(params: {
  roomCode: string;
  roundIndex: number;
  roundMode: FamilyRoundMode;
  player: FamilyPlayer;
  selectedIndex?: number;
  typedText?: string;
  isAutoCorrect: boolean;
}): Promise<void> {
  const code = normalizeRoomCode(params.roomCode);
  const ansRef = doc(db, 'family_rooms', code, 'answers', params.player.id);
  const payload: FamilyAnswer = {
    playerId: params.player.id,
    displayName: params.player.displayName,
    avatarId: params.player.avatarId,
    roundIndex: params.roundIndex,
    roundMode: params.roundMode,
    isAutoCorrect: params.isAutoCorrect,
    submittedAtMs: Date.now(),
  };
  if (typeof params.selectedIndex === 'number') {
    payload.selectedIndex = params.selectedIndex;
  }
  if (typeof params.typedText === 'string') {
    payload.typedText = params.typedText.slice(0, 120);
  }
  await setDoc(ansRef, payload);
}

export async function castFamilyVote(params: {
  roomCode: string;
  roundIndex: number;
  targetPlayerId: string;
  voterId: string;
  voterName: string;
  verdict: 'yes' | 'no';
}): Promise<void> {
  const code = normalizeRoomCode(params.roomCode);
  const voteId = `${params.roundIndex}_${params.targetPlayerId}_${params.voterId}`.slice(0, 80);
  await setDoc(doc(db, 'family_rooms', code, 'votes', voteId), {
    voterId: params.voterId,
    voterName: sanitizeFamilyName(params.voterName),
    targetPlayerId: params.targetPlayerId,
    roundIndex: params.roundIndex,
    verdict: params.verdict,
    votedAtMs: Date.now(),
  } as FamilyVote);
}

export async function startFamilyVotingPhase(roomCode: string): Promise<void> {
  await updateDoc(doc(db, 'family_rooms', normalizeRoomCode(roomCode)), {
    phase: 'voting',
    updatedAtMs: Date.now(),
  });
}

export async function judgeBuzzerWinner(params: {
  room: FamilyRoom;
  player: FamilyPlayer | undefined;
  isCorrect: boolean;
  allBuzzes: FamilyBuzz[];
}): Promise<void> {
  const code = normalizeRoomCode(params.room.code);
  const now = Date.now();
  if (params.isCorrect && params.player) {
    const elapsedSec = Math.max(0, (now - params.room.roundStartedAtMs) / 1000);
    const pts = computeFamilyPoints({
      mode: 'buzzer',
      durationSec: params.room.durationSec,
      elapsedSec,
      streakBefore: params.player.streak,
    });
    await updateDoc(doc(db, 'family_rooms', code, 'players', params.player.id), {
      score: params.player.score + pts,
      correctCount: params.player.correctCount + 1,
      streak: params.player.streak + 1,
      updatedAtMs: now,
    });
    await updateDoc(doc(db, 'family_rooms', code), {
      phase: 'reveal',
      roundCorrectIds: [params.player.id],
      revealSummary: `${params.player.displayName} menjawab BETUL (+${pts} poin)!`,
      updatedAtMs: now,
    });
    return;
  }

  // Wrong answer: reset their streak, block them from buzzing again this round, check next buzzer or reopen
  const nextBlocked = Array.from(
    new Set([...(params.room.buzzerBlockedIds || []), params.room.buzzerWinnerId].filter(Boolean))
  );
  if (params.player) {
    await updateDoc(doc(db, 'family_rooms', code, 'players', params.player.id), {
      streak: 0,
      updatedAtMs: now,
    }).catch(() => {});
  }
  const nextBuzzer = pickFirstBuzzer(params.allBuzzes, nextBlocked);
  if (nextBuzzer) {
    await updateDoc(doc(db, 'family_rooms', code), {
      phase: 'buzzed',
      buzzerWinnerId: nextBuzzer.playerId,
      buzzerWinnerName: nextBuzzer.displayName,
      buzzerWinnerAvatar: nextBuzzer.avatarId,
      buzzerWinnerAtMs: nextBuzzer.buzzedAtMs,
      buzzerBlockedIds: nextBlocked,
      revealSummary: `Jawaban sebelumnya salah — lanjut ke ${nextBuzzer.displayName}!`,
      updatedAtMs: now,
    });
  } else {
    await updateDoc(doc(db, 'family_rooms', code), {
      phase: 'question',
      buzzerWinnerId: '',
      buzzerWinnerName: '',
      buzzerWinnerAvatar: '',
      buzzerWinnerAtMs: 0,
      buzzerBlockedIds: nextBlocked,
      revealSummary: `Jawaban salah! Bel kembali dibuka untuk pemain lain.`,
      updatedAtMs: now,
    });
  }
}

export async function scoreAndRevealMcqOrTyping(params: {
  room: FamilyRoom;
  players: FamilyPlayer[];
  answers: FamilyAnswer[];
  overrideApprovedIds?: Set<string>;
}): Promise<void> {
  const code = normalizeRoomCode(params.room.code);
  const now = Date.now();
  const roundAnswers = params.answers.filter((a) => a.roundIndex === params.room.currentIndex);
  const correctIds: string[] = [];
  const winners: string[] = [];

  for (const player of params.players) {
    const ans = roundAnswers.find((a) => a.playerId === player.id);
    const isCorrect =
      Boolean(ans) &&
      (ans!.isAutoCorrect || Boolean(params.overrideApprovedIds?.has(player.id)));
    if (isCorrect && ans) {
      const elapsedSec = Math.max(0, (ans.submittedAtMs - params.room.roundStartedAtMs) / 1000);
      const pts = computeFamilyPoints({
        mode: params.room.currentRoundMode,
        durationSec: params.room.durationSec,
        elapsedSec,
        streakBefore: player.streak,
      });
      await updateDoc(doc(db, 'family_rooms', code, 'players', player.id), {
        score: player.score + pts,
        correctCount: player.correctCount + 1,
        streak: player.streak + 1,
        updatedAtMs: now,
      }).catch(() => {});
      correctIds.push(player.id);
      winners.push(`${player.displayName} (+${pts})`);
    } else if (player.streak > 0) {
      await updateDoc(doc(db, 'family_rooms', code, 'players', player.id), {
        streak: 0,
        updatedAtMs: now,
      }).catch(() => {});
    }
  }

  await updateDoc(doc(db, 'family_rooms', code), {
    phase: 'reveal',
    roundCorrectIds: correctIds,
    revealSummary:
      winners.length > 0
        ? `Benar: ${winners.slice(0, 4).join(', ')}${winners.length > 4 ? ` +${winners.length - 4} lainnya` : ''}`
        : 'Belum ada jawaban benar di ronde ini.',
    updatedAtMs: now,
  });
}

export async function awardLateOverridePoint(params: {
  room: FamilyRoom;
  player: FamilyPlayer;
}): Promise<void> {
  const code = normalizeRoomCode(params.room.code);
  if (params.room.roundCorrectIds?.includes(params.player.id)) return;
  const now = Date.now();
  const pts = computeFamilyPoints({
    mode: params.room.currentRoundMode,
    durationSec: 0,
    elapsedSec: 0,
    streakBefore: params.player.streak,
  });
  await updateDoc(doc(db, 'family_rooms', code, 'players', params.player.id), {
    score: params.player.score + pts,
    correctCount: params.player.correctCount + 1,
    streak: params.player.streak + 1,
    updatedAtMs: now,
  });
  await updateDoc(doc(db, 'family_rooms', code), {
    roundCorrectIds: [...(params.room.roundCorrectIds || []), params.player.id],
    revealSummary: `${params.player.displayName} disetujui BETUL lewat voting (+${pts} poin)!`,
    updatedAtMs: now,
  });
}

export async function revealCurrentFamilyRound(roomCode: string, summary?: string): Promise<void> {
  await updateDoc(doc(db, 'family_rooms', normalizeRoomCode(roomCode)), {
    phase: 'reveal',
    revealSummary: summary || 'Jawaban resmi ditampilkan di layar TV.',
    updatedAtMs: Date.now(),
  });
}

export async function advanceFamilyRound(room: FamilyRoom): Promise<void> {
  const code = normalizeRoomCode(room.code);
  const nextIndex = room.currentIndex + 1;
  const now = Date.now();
  if (nextIndex >= room.questionCount) {
    await updateDoc(doc(db, 'family_rooms', code), {
      phase: 'finished',
      updatedAtMs: now,
    });
    return;
  }
  await clearRoundSubcollections(code);
  await updateDoc(doc(db, 'family_rooms', code), {
    phase: 'question',
    currentIndex: nextIndex,
    currentRoundMode: pickRoundAnswerMode(room.answerMode, nextIndex),
    buzzerWinnerId: '',
    buzzerWinnerName: '',
    buzzerWinnerAvatar: '',
    buzzerWinnerAtMs: 0,
    buzzerBlockedIds: [],
    roundCorrectIds: [],
    revealSummary: '',
    roundStartedAtMs: now,
    updatedAtMs: now,
  });
}

export async function finishFamilyRoom(roomCode: string): Promise<void> {
  await updateDoc(doc(db, 'family_rooms', normalizeRoomCode(roomCode)), {
    phase: 'finished',
    updatedAtMs: Date.now(),
  });
}

export function buildFamilyJoinUrl(roomCode: string): string {
  return `${window.location.origin}/family/${encodeURIComponent(normalizeRoomCode(roomCode))}`;
}

export function buildFamilyTvUrl(roomCode: string): string {
  return `${window.location.origin}/watch/${encodeURIComponent(normalizeRoomCode(roomCode))}`;
}
