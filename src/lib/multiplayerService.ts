import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  CategoryId,
  Difficulty,
  MultiplayerMode,
  MultiplayerRoom,
  Question,
  RoomPlayer,
} from '../types';
import { buildSessionQuestions } from '../game/engine';
import { generateRoomCode, isValidRoomCodeFormat, normalizeRoomCode } from '../game/multiplayer';
import { sanitizeDisplayName } from './firestoreService';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

function requireVerifiedUser() {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Silakan masuk dengan akun Google untuk bermain multiplayer.');
  }
  if (!user.emailVerified) {
    throw new Error('Email akun Google kamu belum terverifikasi.');
  }
  return user;
}

export async function createMultiplayerRoom(params: {
  mode: MultiplayerMode;
  category: CategoryId | 'semua';
  difficulty: Difficulty | 'semua';
  questionCount: number;
  questionDurationSec?: number;
  maxPlayers: number;
  isPublic: boolean;
  displayName: string;
  avatarId: string;
  questionPool: Question[];
}): Promise<string> {
  const user = requireVerifiedUser();
  const safeName = sanitizeDisplayName(params.displayName || user.displayName || 'Pemain HAH');
  const safeAvatar = (params.avatarId || 'petir').slice(0, 24);
  const clampedCount = Math.max(5, Math.min(12, Math.round(params.questionCount)));
  const clampedDuration = Math.max(5, Math.min(60, Math.round(params.questionDurationSec ?? 15)));
  const clampedMaxPlayers =
    params.mode === 'duel' ? 2 : Math.max(2, Math.min(8, Math.round(params.maxPlayers)));

  const builtQuestions = buildSessionQuestions({
    pool: params.questionPool,
    mode: 'solo',
    category: params.category,
    difficulty: params.difficulty,
    count: clampedCount,
  });

  if (builtQuestions.length < 5) {
    throw new Error('Jumlah soal untuk kategori ini kurang dari 5. Pilih kategori lain ya.');
  }

  const questionIds = builtQuestions.slice(0, clampedCount).map((q) => q.id);

  let chosenCode = '';
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = generateRoomCode();
    const existing = await getDoc(doc(db, 'rooms', candidate));
    if (!existing.exists()) {
      chosenCode = candidate;
      break;
    }
  }

  if (!chosenCode) {
    throw new Error('Gagal membuat kode ruangan unik. Coba lagi sebentar.');
  }

  const roomPath = `rooms/${chosenCode}`;
  const playerPath = `rooms/${chosenCode}/players/${user.uid}`;

  try {
    await setDoc(doc(db, 'rooms', chosenCode), {
      code: chosenCode,
      mode: params.mode,
      hostUid: user.uid,
      hostName: safeName,
      category: params.category,
      difficulty: params.difficulty,
      questionIds,
      questionCount: questionIds.length,
      currentIndex: 0,
      status: 'waiting',
      maxPlayers: clampedMaxPlayers,
      playerCount: 1,
      isPublic: params.mode === 'duel' ? params.isPublic : false,
      questionDurationSec: clampedDuration,
      roundStartedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, roomPath);
  }

  try {
    await setDoc(doc(db, 'rooms', chosenCode, 'players', user.uid), {
      uid: user.uid,
      displayName: safeName,
      avatarId: safeAvatar,
      score: 0,
      correctCount: 0,
      combo: 0,
      maxCombo: 0,
      lastAnsweredIndex: -1,
      lastAnswerCorrect: false,
      ready: true,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, playerPath);
  }

  return chosenCode;
}

export async function joinMultiplayerRoom(params: {
  roomCode: string;
  displayName: string;
  avatarId: string;
}): Promise<MultiplayerRoom> {
  const user = requireVerifiedUser();
  const code = normalizeRoomCode(params.roomCode);
  if (!isValidRoomCodeFormat(code)) {
    throw new Error('Kode ruangan harus terdiri dari 6 huruf/angka.');
  }

  const safeName = sanitizeDisplayName(params.displayName || user.displayName || 'Pemain HAH');
  const safeAvatar = (params.avatarId || 'petir').slice(0, 24);
  const roomRef = doc(db, 'rooms', code);
  const playerRef = doc(db, 'rooms', code, 'players', user.uid);

  let joinedRoom: MultiplayerRoom | null = null;
  let op: OperationType = OperationType.GET;

  try {
    await runTransaction(db, async (tx) => {
      op = OperationType.GET;
      const roomSnap = await tx.get(roomRef);
      if (!roomSnap.exists()) {
        throw new Error('ROOM_NOT_FOUND');
      }
      const roomData = roomSnap.data() as MultiplayerRoom;
      const playerSnap = await tx.get(playerRef);

      if (playerSnap.exists()) {
        joinedRoom = roomData;
        return;
      }

      if (roomData.status !== 'waiting') {
        throw new Error('ROOM_ALREADY_STARTED');
      }
      if (roomData.playerCount >= roomData.maxPlayers) {
        throw new Error('ROOM_FULL');
      }

      op = OperationType.UPDATE;
      tx.update(roomRef, {
        playerCount: roomData.playerCount + 1,
        updatedAt: serverTimestamp(),
      });

      op = OperationType.CREATE;
      tx.set(playerRef, {
        uid: user.uid,
        displayName: safeName,
        avatarId: safeAvatar,
        score: 0,
        correctCount: 0,
        combo: 0,
        maxCombo: 0,
        lastAnsweredIndex: -1,
        lastAnswerCorrect: false,
        ready: true,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      joinedRoom = {
        ...roomData,
        playerCount: roomData.playerCount + 1,
      };
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'ROOM_NOT_FOUND') {
        throw new Error('Kode ruangan tidak ditemukan. Cek lagi kodenya ya.');
      }
      if (error.message === 'ROOM_ALREADY_STARTED') {
        throw new Error('Pertandingan di ruangan ini sudah dimulai atau selesai.');
      }
      if (error.message === 'ROOM_FULL') {
        throw new Error('Ruangan sudah penuh. Coba buat ruangan baru.');
      }
    }
    handleFirestoreError(error, op, `rooms/${code}`);
  }

  return joinedRoom!;
}

export async function findAndJoinPublicDuel(params: {
  displayName: string;
  avatarId: string;
}): Promise<string | null> {
  const user = requireVerifiedUser();
  const path = 'rooms';

  try {
    const q = query(
      collection(db, path),
      where('mode', '==', 'duel'),
      where('isPublic', '==', true),
      where('status', '==', 'waiting'),
      limit(10)
    );
    const snap = await getDocs(q);
    const candidates = snap.docs
      .map((d) => d.data() as MultiplayerRoom)
      .filter((r) => r.hostUid !== user.uid && r.playerCount < r.maxPlayers);

    for (const candidate of candidates) {
      try {
        await joinMultiplayerRoom({
          roomCode: candidate.code,
          displayName: params.displayName,
          avatarId: params.avatarId,
        });
        return candidate.code;
      } catch {
        // Room may have filled concurrently; try next candidate
      }
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeRoom(
  roomCode: string,
  onData: (room: MultiplayerRoom | null) => void,
  onError?: (err: Error) => void
): () => void {
  const code = normalizeRoomCode(roomCode);
  return onSnapshot(
    doc(db, 'rooms', code),
    (snap) => {
      onData(snap.exists() ? (snap.data() as MultiplayerRoom) : null);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export function subscribeRoomPlayers(
  roomCode: string,
  onData: (players: RoomPlayer[]) => void,
  onError?: (err: Error) => void
): () => void {
  const code = normalizeRoomCode(roomCode);
  const q = query(collection(db, 'rooms', code, 'players'), limit(12));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as RoomPlayer));
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function togglePlayerReady(roomCode: string, ready: boolean): Promise<void> {
  const user = requireVerifiedUser();
  const code = normalizeRoomCode(roomCode);
  const path = `rooms/${code}/players/${user.uid}`;
  try {
    await updateDoc(doc(db, 'rooms', code, 'players', user.uid), {
      ready,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function startMultiplayerRoom(roomCode: string, activePlayerCount: number): Promise<void> {
  requireVerifiedUser();
  const code = normalizeRoomCode(roomCode);
  const path = `rooms/${code}`;
  try {
    await updateDoc(doc(db, 'rooms', code), {
      status: 'playing',
      currentIndex: 0,
      playerCount: Math.max(1, Math.min(8, activePlayerCount)),
      roundStartedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function advanceMultiplayerRound(
  roomCode: string,
  nextIndex: number,
  questionCount: number
): Promise<void> {
  requireVerifiedUser();
  const code = normalizeRoomCode(roomCode);
  const path = `rooms/${code}`;
  try {
    if (nextIndex >= questionCount) {
      await updateDoc(doc(db, 'rooms', code), {
        status: 'finished',
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'rooms', code), {
        currentIndex: nextIndex,
        roundStartedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitRoomAnswer(
  roomCode: string,
  patch: {
    score: number;
    correctCount: number;
    combo: number;
    maxCombo: number;
    lastAnsweredIndex: number;
    lastAnswerCorrect: boolean;
  }
): Promise<void> {
  const user = requireVerifiedUser();
  const code = normalizeRoomCode(roomCode);
  const path = `rooms/${code}/players/${user.uid}`;
  try {
    await updateDoc(doc(db, 'rooms', code, 'players', user.uid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function leaveMultiplayerRoom(roomCode: string, isHost: boolean): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const code = normalizeRoomCode(roomCode);
  const roomRef = doc(db, 'rooms', code);
  const playerRef = doc(db, 'rooms', code, 'players', user.uid);

  try {
    if (isHost) {
      await updateDoc(roomRef, {
        status: 'finished',
        updatedAt: serverTimestamp(),
      });
    } else {
      await runTransaction(db, async (tx) => {
        const roomSnap = await tx.get(roomRef);
        if (!roomSnap.exists()) return;
        const room = roomSnap.data() as MultiplayerRoom;
        if (room.status !== 'waiting') return;
        const playerSnap = await tx.get(playerRef);
        if (!playerSnap.exists()) return;
        tx.delete(playerRef);
        if (room.playerCount > 1) {
          tx.update(roomRef, {
            playerCount: room.playerCount - 1,
            updatedAt: serverTimestamp(),
          });
        }
      });
    }
  } catch {
    // Non-fatal on exit
  }
}
