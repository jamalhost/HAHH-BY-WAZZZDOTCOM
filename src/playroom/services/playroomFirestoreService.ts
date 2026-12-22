import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from '../../lib/firebase';
import type { PlayroomGameId, PlayroomMatchResult } from '../types/playroom';
import { computePlayroomEloDelta, PLAYROOM_DEFAULT_RATING } from '../logic/playroomLogic';

export interface PlayroomGameSettingDoc {
  gameId: PlayroomGameId;
  enabled: boolean;
  maintenance: boolean;
  maintenanceNote?: string;
  updatedAtMs: number;
}

export interface PlayroomPlayerStatsDoc {
  uid: string;
  displayName: string;
  avatarId: string;
  totalMatches: number;
  totalWins: number;
  totalScore: number;
  totalXp: number;
  bestScore: number;
  favoriteGameId: PlayroomGameId | '';
  matchesByGame: Record<string, number>;
  winsByGame: Record<string, number>;
  bestByGame: Record<string, number>;
  ratingsByGame: Record<string, number>; // separate rating per game!
  updatedAtMs: number;
}

export interface PlayroomReportDoc {
  id: string;
  roomCode: string;
  gameId: string;
  targetName: string;
  reason: string;
  details: string;
  reporterUid: string;
  reporterName: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAtMs: number;
}

export async function fetchPlayroomGameSettings(): Promise<Record<string, PlayroomGameSettingDoc>> {
  try {
    const snap = await getDocs(collection(db, 'playroom_games'));
    const out: Record<string, PlayroomGameSettingDoc> = {};
    snap.forEach((d) => {
      out[d.id] = d.data() as PlayroomGameSettingDoc;
    });
    return out;
  } catch {
    return {};
  }
}

export async function savePlayroomGameSettingAdmin(
  setting: PlayroomGameSettingDoc
): Promise<void> {
  const ref = doc(db, 'playroom_games', setting.gameId);
  await setDoc(ref, {
    gameId: setting.gameId,
    enabled: Boolean(setting.enabled),
    maintenance: Boolean(setting.maintenance),
    maintenanceNote: (setting.maintenanceNote || '').slice(0, 160),
    updatedAtMs: Date.now(),
  });
}

export async function recordPlayroomMatchResult(
  result: PlayroomMatchResult
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !navigator.onLine) return;

  const myRow = result.rankings.find((r) => r.uid === user.uid);
  if (!myRow) return;

  const matchRef = doc(db, 'playroom_match_results', result.matchId);
  try {
    const existingMatch = await getDoc(matchRef);
    if (!existingMatch.exists()) {
      const playerUids = Array.from(
        new Set(result.rankings.map((r) => r.uid).filter((u): u is string => Boolean(u)))
      );
      await setDoc(matchRef, {
        matchId: result.matchId,
        roomId: result.roomId,
        roomCode: result.roomCode,
        gameId: result.gameId,
        gameMode: result.gameMode,
        durationSec: result.durationSec,
        finishedAtMs: result.finishedAtMs,
        winnerPlayerId: result.winnerPlayerId || '',
        playerUids,
        rankings: result.rankings.slice(0, 8),
        recordedByUid: user.uid,
      });
    }
  } catch {
    // Another player may already have persisted the match result
  }

  // Update personal Playroom statistics + separate per-game rating
  const statsRef = doc(db, 'playroom_player_statistics', user.uid);
  try {
    const snap = await getDoc(statsRef);
    const prev = snap.exists() ? (snap.data() as PlayroomPlayerStatsDoc) : null;

    const matchesByGame: Record<string, number> = { ...(prev?.matchesByGame || {}) };
    const winsByGame: Record<string, number> = { ...(prev?.winsByGame || {}) };
    const bestByGame: Record<string, number> = { ...(prev?.bestByGame || {}) };
    const ratingsByGame: Record<string, number> = { ...(prev?.ratingsByGame || {}) };

    const gId = result.gameId;
    matchesByGame[gId] = (matchesByGame[gId] || 0) + 1;
    if (myRow.isWinner) winsByGame[gId] = (winsByGame[gId] || 0) + 1;
    bestByGame[gId] = Math.max(bestByGame[gId] || 0, Math.round(myRow.score));

    const prevRating = ratingsByGame[gId] ?? PLAYROOM_DEFAULT_RATING;
    const isDraw =
      result.rankings.length >= 2 &&
      result.rankings[0].score === result.rankings[1].score &&
      myRow.score === result.rankings[0].score;
    const delta =
      result.rankings.length >= 2
        ? computePlayroomEloDelta(prevRating, PLAYROOM_DEFAULT_RATING, myRow.isWinner, isDraw)
        : 0;
    ratingsByGame[gId] = Math.max(100, Math.min(3500, prevRating + delta));

    // Determine favorite game by play count
    let favoriteGameId: PlayroomGameId | '' = gId;
    let maxPlays = -1;
    for (const [key, count] of Object.entries(matchesByGame)) {
      if (count > maxPlays) {
        maxPlays = count;
        favoriteGameId = key as PlayroomGameId;
      }
    }

    const nextDoc: PlayroomPlayerStatsDoc = {
      uid: user.uid,
      displayName: myRow.displayName.slice(0, 32),
      avatarId: myRow.avatarId.slice(0, 24),
      totalMatches: (prev?.totalMatches || 0) + 1,
      totalWins: (prev?.totalWins || 0) + (myRow.isWinner ? 1 : 0),
      totalScore: (prev?.totalScore || 0) + Math.max(0, Math.round(myRow.score)),
      totalXp: (prev?.totalXp || 0) + Math.max(0, Math.round(myRow.xpEarned)),
      bestScore: Math.max(prev?.bestScore || 0, Math.round(myRow.score)),
      favoriteGameId,
      matchesByGame,
      winsByGame,
      bestByGame,
      ratingsByGame,
      updatedAtMs: Date.now(),
    };

    await setDoc(statsRef, nextDoc);
  } catch {
    // non-fatal background sync error
  }
}

export async function fetchPlayroomPlayerStats(
  uid: string
): Promise<PlayroomPlayerStatsDoc | null> {
  if (!uid) return null;
  try {
    const snap = await getDoc(doc(db, 'playroom_player_statistics', uid));
    return snap.exists() ? (snap.data() as PlayroomPlayerStatsDoc) : null;
  } catch {
    return null;
  }
}

export async function fetchPlayroomLeaderboard(
  maxRows = 25
): Promise<PlayroomPlayerStatsDoc[]> {
  try {
    const q = query(
      collection(db, 'playroom_player_statistics'),
      orderBy('totalWins', 'desc'),
      limit(maxRows)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PlayroomPlayerStatsDoc);
  } catch {
    return [];
  }
}

export async function submitPlayroomReport(params: {
  roomCode: string;
  gameId: string;
  targetName: string;
  reason: string;
  details: string;
  reporterName: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Masuk dengan akun Google terverifikasi untuk mengirim laporan.');
  }
  const id = `pr_rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  await setDoc(doc(db, 'playroom_reports', id), {
    id,
    roomCode: params.roomCode.toUpperCase().slice(0, 8),
    gameId: params.gameId.slice(0, 24),
    targetName: (params.targetName || 'Room').slice(0, 32),
    reason: (params.reason || 'Lainnya').slice(0, 64),
    details: (params.details || '').trim().slice(0, 400),
    reporterUid: user.uid,
    reporterName: (params.reporterName || 'Pemain').slice(0, 32),
    status: 'open',
    createdAtMs: Date.now(),
  });
}

export async function fetchPlayroomReportsAdmin(): Promise<PlayroomReportDoc[]> {
  try {
    const q = query(
      collection(db, 'playroom_reports'),
      orderBy('createdAtMs', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PlayroomReportDoc);
  } catch {
    return [];
  }
}

export async function updatePlayroomReportStatusAdmin(
  reportId: string,
  status: 'open' | 'resolved' | 'dismissed'
): Promise<void> {
  await updateDoc(doc(db, 'playroom_reports', reportId), { status });
}
