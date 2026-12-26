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
  FamilyGameVariant,
  FamilyPlayer,
  FamilyPowerUpId,
  FamilyReaction,
  FamilyReactionEmoji,
  FamilyRoom,
  FamilyRoundMode,
  FamilyTeamId,
  FamilyVote,
} from '../types/family';
import { buildSessionQuestions } from '../game/engine';
import {
  assignBalancedTeam,
  buildTrueFalseStatement,
  computeFamilyAwards,
  computeFamilyPointsV2,
  extractNumericAnswer,
  FAMILY_ALLOWED_REACTIONS,
  isDoublePointsRound,
  pickFirstBuzzer,
  pickVariantRoundMode,
  saveFamilyHistory,
  scoreClosestEstimateGuesses,
  sortFamilyPlayers,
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

function buildRoundQuestionMeta(
  room: Pick<FamilyRoom, 'gameVariant' | 'answerMode' | 'questionIds'>,
  roundIndex: number,
  questionPool?: Question[]
): {
  roundMode: FamilyRoundMode;
  extra: Partial<FamilyRoom>;
} {
  const roundMode = pickVariantRoundMode(room.gameVariant, room.answerMode, roundIndex);
  const qId = room.questionIds[roundIndex];
  const question = questionPool?.find((q) => q.id === qId);
  const extra: Partial<FamilyRoom> = {};
  if (question && roundMode === 'truefalse') {
    const tf = buildTrueFalseStatement(question, roundIndex);
    extra.currentQuestionStatement = tf.statement.slice(0, 240);
    extra.currentQuestionIsTrue = tf.isTrue;
  }
  if (question && roundMode === 'estimate') {
    const num = extractNumericAnswer(question);
    if (num) {
      extra.currentQuestionNumericAnswer = num.value;
      extra.currentQuestionNumericUnit = num.unit.slice(0, 24);
    }
  }
  return { roundMode, extra };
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
  gameVariant?: FamilyGameVariant;
  doublePointsFinal?: boolean;
  powerUpsEnabled?: boolean;
  teamCount?: number;
  maxLives?: number;
}): Promise<{ code: string; hostToken: string }> {
  const clampedCount = Math.max(5, Math.min(30, Math.round(params.questionCount)));
  const clampedDuration =
    params.durationSec <= 0 ? 0 : Math.max(5, Math.min(120, Math.round(params.durationSec)));
  const gameVariant: FamilyGameVariant = params.gameVariant || 'classic';
  const teamCount = Math.max(2, Math.min(4, Math.round(params.teamCount || 2)));
  const maxLives = Math.max(1, Math.min(5, Math.round(params.maxLives || 3)));
  const doublePointsFinal = Boolean(
    params.doublePointsFinal ?? gameVariant === 'marathon'
  );
  const powerUpsEnabled = params.powerUpsEnabled ?? true;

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
    currentRoundMode: pickVariantRoundMode(gameVariant, params.answerMode, 0),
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
    gameVariant,
    doublePointsFinal,
    powerUpsEnabled,
    teamCount,
    maxLives,
    paused: false,
    bonusTimeSec: 0,
    stealActive: false,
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
  uid?: string;
  photoUrl?: string;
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
  const safeUid = params.uid && typeof params.uid === 'string' ? params.uid.slice(0, 64) : '';
  const safePhotoUrl =
    params.photoUrl &&
    typeof params.photoUrl === 'string' &&
    params.photoUrl.length <= 600 &&
    /^https:\/\/[^\s"'<>]+$/i.test(params.photoUrl)
      ? params.photoUrl
      : '';
  const playerRef = doc(db, 'family_rooms', code, 'players', params.playerId);
  const existingPlayer = await getDoc(playerRef);
  if (existingPlayer.exists()) {
    await updateDoc(playerRef, {
      displayName: sanitizeFamilyName(params.displayName),
      avatarId: (params.avatarId || 'petir').slice(0, 24),
      updatedAtMs: now,
      ...(safeUid ? { uid: safeUid } : {}),
      ...(safePhotoUrl ? { photoUrl: safePhotoUrl } : {}),
    });
  } else {
    const existingPlayersSnap = await getDocs(collection(db, 'family_rooms', code, 'players'));
    const existingPlayers = existingPlayersSnap.docs.map((d) => d.data() as FamilyPlayer);
    const assignedTeam =
      room.gameVariant === 'team'
        ? assignBalancedTeam(existingPlayers, room.teamCount || 2)
        : undefined;
    const player: FamilyPlayer = {
      id: params.playerId,
      displayName: sanitizeFamilyName(params.displayName),
      avatarId: (params.avatarId || 'petir').slice(0, 24),
      score: 0,
      correctCount: 0,
      streak: 0,
      joinedAtMs: now,
      updatedAtMs: now,
      lives: room.maxLives || 3,
      eliminated: false,
      usedPowerUps: [],
      activeDoublePoints: false,
      stealCount: 0,
      fastCount: 0,
      maxStreak: 0,
      ...(assignedTeam ? { teamId: assignedTeam } : {}),
      ...(safeUid ? { uid: safeUid } : {}),
      ...(safePhotoUrl ? { photoUrl: safePhotoUrl } : {}),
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

export async function startFamilyGame(
  room: FamilyRoom,
  questionPool?: Question[]
): Promise<void> {
  const code = normalizeRoomCode(room.code);
  await clearRoundSubcollections(code);
  const now = Date.now();
  const { roundMode, extra } = buildRoundQuestionMeta(room, 0, questionPool);
  await updateDoc(doc(db, 'family_rooms', code), {
    phase: 'question',
    currentIndex: 0,
    currentRoundMode: roundMode,
    buzzerWinnerId: '',
    buzzerWinnerName: '',
    buzzerWinnerAvatar: '',
    buzzerWinnerAtMs: 0,
    buzzerBlockedIds: [],
    roundCorrectIds: [],
    revealSummary: '',
    roundStartedAtMs: now,
    paused: false,
    bonusTimeSec: 0,
    stealActive: false,
    updatedAtMs: now,
    ...extra,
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
  numericGuess?: number;
  tfChoice?: boolean;
  usedDoublePoints?: boolean;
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
  if (typeof params.numericGuess === 'number' && Number.isFinite(params.numericGuess)) {
    payload.numericGuess = params.numericGuess;
  }
  if (typeof params.tfChoice === 'boolean') {
    payload.tfChoice = params.tfChoice;
  }
  if (params.usedDoublePoints) {
    payload.usedDoublePoints = true;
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
  const isSteal = Boolean(params.room.stealActive || (params.room.gameVariant === 'steal' && (params.room.buzzerBlockedIds?.length || 0) > 0));
  const isDoubleRound = isDoublePointsRound({
    roundIndex: params.room.currentIndex,
    questionCount: params.room.questionCount,
    doublePointsFinal: params.room.doublePointsFinal,
    gameVariant: params.room.gameVariant,
  });

  if (params.isCorrect && params.player) {
    const effectiveDur =
      params.room.durationSec > 0 ? params.room.durationSec + (params.room.bonusTimeSec || 0) : 0;
    const elapsedSec = Math.max(0, (now - params.room.roundStartedAtMs) / 1000);
    const usedDouble = Boolean(params.player.activeDoublePoints);
    const pts = computeFamilyPointsV2({
      mode: 'buzzer',
      durationSec: effectiveDur,
      elapsedSec,
      streakBefore: params.player.streak,
      isDoubleRound,
      usedDoublePowerUp: usedDouble,
      isSteal,
    });
    const nextStreak = params.player.streak + 1;
    await updateDoc(doc(db, 'family_rooms', code, 'players', params.player.id), {
      score: Math.min(100000, params.player.score + pts),
      correctCount: Math.min(30, params.player.correctCount + 1),
      streak: Math.min(30, nextStreak),
      maxStreak: Math.min(30, Math.max(params.player.maxStreak || 0, nextStreak)),
      stealCount: Math.min(30, (params.player.stealCount || 0) + (isSteal ? 1 : 0)),
      fastCount: Math.min(30, (params.player.fastCount || 0) + (elapsedSec <= 6 ? 1 : 0)),
      activeDoublePoints: false,
      updatedAtMs: now,
    });
    await updateDoc(doc(db, 'family_rooms', code), {
      phase: 'reveal',
      roundCorrectIds: [params.player.id],
      stealActive: false,
      revealSummary: `${params.player.displayName} ${isSteal ? 'MEREBUT POIN' : 'menjawab BETUL'} (+${pts} poin)${isDoubleRound ? ' [2×]' : ''}!`.slice(0, 240),
      updatedAtMs: now,
    });
    return;
  }

  // Wrong answer: reset streak, optionally deduct life in survival_family, block them, check next buzzer or reopen
  const nextBlocked = Array.from(
    new Set([...(params.room.buzzerBlockedIds || []), params.room.buzzerWinnerId].filter(Boolean))
  );
  if (params.player) {
    const patch: Record<string, unknown> = {
      streak: 0,
      activeDoublePoints: false,
      updatedAtMs: now,
    };
    if (params.room.gameVariant === 'survival_family') {
      const nextLives = Math.max(0, (params.player.lives ?? params.room.maxLives ?? 3) - 1);
      patch.lives = nextLives;
      patch.eliminated = nextLives === 0;
    }
    await updateDoc(doc(db, 'family_rooms', code, 'players', params.player.id), patch).catch(() => {});
  }
  const nextBuzzer = pickFirstBuzzer(params.allBuzzes, nextBlocked);
  const activateSteal = params.room.gameVariant === 'steal';
  if (nextBuzzer) {
    await updateDoc(doc(db, 'family_rooms', code), {
      phase: 'buzzed',
      buzzerWinnerId: nextBuzzer.playerId,
      buzzerWinnerName: nextBuzzer.displayName,
      buzzerWinnerAvatar: nextBuzzer.avatarId,
      buzzerWinnerAtMs: nextBuzzer.buzzedAtMs,
      buzzerBlockedIds: nextBlocked,
      stealActive: activateSteal,
      revealSummary: activateSteal
        ? `SALAH! Giliran REBUT POIN (+40 bonus) untuk ${nextBuzzer.displayName}!`
        : `Jawaban sebelumnya salah — lanjut ke ${nextBuzzer.displayName}!`,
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
      stealActive: activateSteal,
      revealSummary: activateSteal
        ? `SALAH! REBUT POIN (+40 bonus) dibuka untuk pemain lain!`
        : `Jawaban salah! Bel kembali dibuka untuk pemain lain.`,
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
  const isDoubleRound = isDoublePointsRound({
    roundIndex: params.room.currentIndex,
    questionCount: params.room.questionCount,
    doublePointsFinal: params.room.doublePointsFinal,
    gameVariant: params.room.gameVariant,
  });

  // Special handling for Estimate ("Tebak Dekat") mode
  if (
    params.room.currentRoundMode === 'estimate' &&
    typeof params.room.currentQuestionNumericAnswer === 'number'
  ) {
    const target = params.room.currentQuestionNumericAnswer;
    const ranked = scoreClosestEstimateGuesses({ target, answers: roundAnswers });
    const rankMap = new Map(ranked.map((r) => [r.playerId, r]));
    const correctIds: string[] = [];
    const winners: string[] = [];
    for (const player of params.players) {
      const hit = rankMap.get(player.id);
      if (hit) {
        const usedDouble = Boolean(player.activeDoublePoints);
        let pts = hit.points;
        if (isDoubleRound) pts *= 2;
        if (usedDouble) pts *= 2;
        const isExactOrTop = hit.rank === 1 || hit.diff === 0;
        const nextStreak = isExactOrTop ? player.streak + 1 : 0;
        await updateDoc(doc(db, 'family_rooms', code, 'players', player.id), {
          score: Math.min(100000, player.score + pts),
          correctCount: Math.min(30, player.correctCount + (isExactOrTop ? 1 : 0)),
          streak: Math.min(30, nextStreak),
          maxStreak: Math.min(30, Math.max(player.maxStreak || 0, nextStreak)),
          activeDoublePoints: false,
          updatedAtMs: now,
        }).catch(() => {});
        if (isExactOrTop) correctIds.push(player.id);
        winners.push(`#${hit.rank} ${player.displayName}: ${hit.guess} (+${pts})`);
      } else {
        const patch: Record<string, unknown> = { streak: 0, activeDoublePoints: false, updatedAtMs: now };
        if (params.room.gameVariant === 'survival_family') {
          const nextLives = Math.max(0, (player.lives ?? params.room.maxLives ?? 3) - 1);
          patch.lives = nextLives;
          patch.eliminated = nextLives === 0;
        }
        await updateDoc(doc(db, 'family_rooms', code, 'players', player.id), patch).catch(() => {});
      }
    }
    await updateDoc(doc(db, 'family_rooms', code), {
      phase: 'reveal',
      roundCorrectIds: correctIds,
      revealSummary:
        winners.length > 0
          ? `Target ${target}${params.room.currentQuestionNumericUnit ? ` ${params.room.currentQuestionNumericUnit}` : ''} · ${winners.slice(0, 3).join(', ')}`.slice(0, 240)
          : `Target: ${target}. Belum ada tebakan masuk.`,
      updatedAtMs: now,
    });
    return;
  }

  const effectiveDur =
    params.room.durationSec > 0 ? params.room.durationSec + (params.room.bonusTimeSec || 0) : 0;
  const correctIds: string[] = [];
  const winners: string[] = [];
  let fastestPlayerId = '';
  let fastestTime = Number.POSITIVE_INFINITY;
  for (const a of roundAnswers) {
    const isOk = a.isAutoCorrect || Boolean(params.overrideApprovedIds?.has(a.playerId));
    if (isOk && a.submittedAtMs < fastestTime) {
      fastestTime = a.submittedAtMs;
      fastestPlayerId = a.playerId;
    }
  }

  for (const player of params.players) {
    const ans = roundAnswers.find((a) => a.playerId === player.id);
    const isCorrect =
      Boolean(ans) &&
      (ans!.isAutoCorrect || Boolean(params.overrideApprovedIds?.has(player.id)));
    if (isCorrect && ans) {
      const elapsedSec = Math.max(0, (ans.submittedAtMs - params.room.roundStartedAtMs) / 1000);
      const usedDouble = Boolean(ans.usedDoublePoints || player.activeDoublePoints);
      const pts = computeFamilyPointsV2({
        mode: params.room.currentRoundMode,
        durationSec: effectiveDur,
        elapsedSec,
        streakBefore: player.streak,
        isDoubleRound,
        usedDoublePowerUp: usedDouble,
      });
      const nextStreak = player.streak + 1;
      await updateDoc(doc(db, 'family_rooms', code, 'players', player.id), {
        score: Math.min(100000, player.score + pts),
        correctCount: Math.min(30, player.correctCount + 1),
        streak: Math.min(30, nextStreak),
        maxStreak: Math.min(30, Math.max(player.maxStreak || 0, nextStreak)),
        fastCount: Math.min(30, (player.fastCount || 0) + (player.id === fastestPlayerId ? 1 : 0)),
        activeDoublePoints: false,
        updatedAtMs: now,
      }).catch(() => {});
      correctIds.push(player.id);
      winners.push(`${player.displayName} (+${pts})`);
    } else {
      const patch: Record<string, unknown> = {
        streak: 0,
        activeDoublePoints: false,
        updatedAtMs: now,
      };
      if (params.room.gameVariant === 'survival_family' && !player.eliminated) {
        const nextLives = Math.max(0, (player.lives ?? params.room.maxLives ?? 3) - 1);
        patch.lives = nextLives;
        patch.eliminated = nextLives === 0;
      }
      await updateDoc(doc(db, 'family_rooms', code, 'players', player.id), patch).catch(() => {});
    }
  }

  await updateDoc(doc(db, 'family_rooms', code), {
    phase: 'reveal',
    roundCorrectIds: correctIds,
    revealSummary:
      winners.length > 0
        ? `Benar${isDoubleRound ? ' [2×]' : ''}: ${winners.slice(0, 4).join(', ')}${winners.length > 4 ? ` +${winners.length - 4} lainnya` : ''}`.slice(0, 240)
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
  const isDoubleRound = isDoublePointsRound({
    roundIndex: params.room.currentIndex,
    questionCount: params.room.questionCount,
    doublePointsFinal: params.room.doublePointsFinal,
    gameVariant: params.room.gameVariant,
  });
  const pts = computeFamilyPointsV2({
    mode: params.room.currentRoundMode,
    durationSec: 0,
    elapsedSec: 0,
    streakBefore: params.player.streak,
    isDoubleRound,
  });
  const nextStreak = params.player.streak + 1;
  await updateDoc(doc(db, 'family_rooms', code, 'players', params.player.id), {
    score: Math.min(100000, params.player.score + pts),
    correctCount: Math.min(30, params.player.correctCount + 1),
    streak: Math.min(30, nextStreak),
    maxStreak: Math.min(30, Math.max(params.player.maxStreak || 0, nextStreak)),
    updatedAtMs: now,
  });
  await updateDoc(doc(db, 'family_rooms', code), {
    roundCorrectIds: [...(params.room.roundCorrectIds || []), params.player.id],
    revealSummary: `${params.player.displayName} disetujui BETUL lewat voting (+${pts} poin)!`.slice(0, 240),
    updatedAtMs: now,
  });
}

export async function revealCurrentFamilyRound(roomCode: string, summary?: string): Promise<void> {
  await updateDoc(doc(db, 'family_rooms', normalizeRoomCode(roomCode)), {
    phase: 'reveal',
    revealSummary: (summary || 'Jawaban resmi ditampilkan di layar TV.').slice(0, 240),
    updatedAtMs: Date.now(),
  });
}

export async function advanceFamilyRound(
  room: FamilyRoom,
  questionPool?: Question[]
): Promise<void> {
  const code = normalizeRoomCode(room.code);
  const nextIndex = room.currentIndex + 1;
  const now = Date.now();
  if (nextIndex >= room.questionCount) {
    await finishFamilyRoom(code, room);
    return;
  }
  await clearRoundSubcollections(code);
  const { roundMode, extra } = buildRoundQuestionMeta(room, nextIndex, questionPool);
  await updateDoc(doc(db, 'family_rooms', code), {
    phase: 'question',
    currentIndex: nextIndex,
    currentRoundMode: roundMode,
    buzzerWinnerId: '',
    buzzerWinnerName: '',
    buzzerWinnerAvatar: '',
    buzzerWinnerAtMs: 0,
    buzzerBlockedIds: [],
    roundCorrectIds: [],
    revealSummary: '',
    roundStartedAtMs: now,
    paused: false,
    bonusTimeSec: 0,
    stealActive: false,
    updatedAtMs: now,
    ...extra,
  });
}

export async function finishFamilyRoom(roomCode: string, roomOpt?: FamilyRoom): Promise<void> {
  const code = normalizeRoomCode(roomCode);
  const now = Date.now();
  let awardSummary = '';
  try {
    const playersSnap = await getDocs(collection(db, 'family_rooms', code, 'players'));
    const players = sortFamilyPlayers(playersSnap.docs.map((d) => d.data() as FamilyPlayer));
    const awards = computeFamilyAwards(players);
    if (awards.length > 0) {
      awardSummary = awards.map((a) => `${a.emoji} ${a.label}: ${a.playerName}`).join(' · ').slice(0, 400);
    }
    if (roomOpt && players.length > 0) {
      saveFamilyHistory({
        roomCode: code,
        title: roomOpt.title,
        gameVariant: roomOpt.gameVariant || 'classic',
        answerMode: roomOpt.answerMode,
        winnerName: players[0].displayName,
        winnerScore: players[0].score,
        playerCount: players.length,
        questionCount: roomOpt.questionCount,
        finishedAtMs: now,
      });
    }
  } catch {
    // non-fatal
  }
  await updateDoc(doc(db, 'family_rooms', code), {
    phase: 'finished',
    paused: false,
    ...(awardSummary ? { awardSummary } : {}),
    updatedAtMs: now,
  });
}

export async function toggleFamilyPause(room: FamilyRoom): Promise<void> {
  const code = normalizeRoomCode(room.code);
  const now = Date.now();
  const nextPaused = !room.paused;
  if (nextPaused) {
    await updateDoc(doc(db, 'family_rooms', code), {
      paused: true,
      pausedAtMs: now,
      updatedAtMs: now,
    });
  } else {
    const pausedMs = room.pausedAtMs ? Math.max(0, now - room.pausedAtMs) : 0;
    await updateDoc(doc(db, 'family_rooms', code), {
      paused: false,
      pausedAtMs: 0,
      roundStartedAtMs: (room.roundStartedAtMs || now) + pausedMs,
      updatedAtMs: now,
    });
  }
}

export async function addFamilyBonusTime(room: FamilyRoom, extraSec = 10): Promise<void> {
  const code = normalizeRoomCode(room.code);
  const nextBonus = Math.max(0, Math.min(180, (room.bonusTimeSec || 0) + extraSec));
  await updateDoc(doc(db, 'family_rooms', code), {
    bonusTimeSec: nextBonus,
    updatedAtMs: Date.now(),
  });
}

export async function adjustFamilyPlayerScore(params: {
  roomCode: string;
  player: FamilyPlayer;
  delta: number;
}): Promise<void> {
  const code = normalizeRoomCode(params.roomCode);
  const nextScore = Math.max(0, Math.min(100000, params.player.score + Math.round(params.delta)));
  await updateDoc(doc(db, 'family_rooms', code, 'players', params.player.id), {
    score: nextScore,
    updatedAtMs: Date.now(),
  });
}

export async function assignFamilyPlayerTeam(params: {
  roomCode: string;
  playerId: string;
  teamId: FamilyTeamId;
}): Promise<void> {
  await updateDoc(
    doc(db, 'family_rooms', normalizeRoomCode(params.roomCode), 'players', params.playerId),
    {
      teamId: params.teamId,
      updatedAtMs: Date.now(),
    }
  );
}

export async function useFamilyPowerUp(params: {
  room: FamilyRoom;
  player: FamilyPlayer;
  powerUp: FamilyPowerUpId;
  questionPool?: Question[];
}): Promise<void> {
  const code = normalizeRoomCode(params.room.code);
  const already = params.player.usedPowerUps || [];
  if (already.includes(params.powerUp)) return;
  const nextUsed = [...already, params.powerUp].slice(0, 4);
  const now = Date.now();
  await updateDoc(doc(db, 'family_rooms', code, 'players', params.player.id), {
    usedPowerUps: nextUsed,
    ...(params.powerUp === 'double' ? { activeDoublePoints: true } : {}),
    updatedAtMs: now,
  });
  if (params.powerUp === 'freeze') {
    await addFamilyBonusTime(params.room, 10);
  } else if (params.powerUp === 'skip') {
    await advanceFamilyRound(params.room, params.questionPool);
  }
}

export async function sendFamilyReaction(params: {
  roomCode: string;
  playerId: string;
  senderName: string;
  emoji: FamilyReactionEmoji;
}): Promise<void> {
  if (!FAMILY_ALLOWED_REACTIONS.includes(params.emoji)) return;
  const code = normalizeRoomCode(params.roomCode);
  const reactionId = `rx_${Date.now()}_${randomToken(6)}`.slice(0, 32);
  await setDoc(doc(db, 'family_rooms', code, 'reactions', reactionId), {
    id: reactionId,
    playerId: params.playerId.slice(0, 64),
    senderName: sanitizeFamilyName(params.senderName),
    emoji: params.emoji,
    createdAtMs: Date.now(),
  } as FamilyReaction);
}

export function subscribeFamilyReactions(
  roomCode: string,
  onUpdate: (reactions: FamilyReaction[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'family_rooms', normalizeRoomCode(roomCode), 'reactions'),
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as FamilyReaction)
        .sort((a, b) => a.createdAtMs - b.createdAtMs)
        .slice(-18);
      onUpdate(list);
    },
    () => onUpdate([])
  );
}

export function buildFamilyJoinUrl(roomCode: string): string {
  return `${window.location.origin}/family/${encodeURIComponent(normalizeRoomCode(roomCode))}`;
}

export function buildFamilyTvUrl(roomCode: string): string {
  return `${window.location.origin}/watch/${encodeURIComponent(normalizeRoomCode(roomCode))}`;
}
