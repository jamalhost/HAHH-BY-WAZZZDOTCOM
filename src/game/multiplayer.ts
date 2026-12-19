import { MultiplayerMode, Question, RoomPlayer } from '../types';
import { calculateAnswerScore, createSeededRandom, hashString } from './engine';

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_REGEX = /^[A-Z0-9]{6}$/;

export function generateRoomCode(seed?: string): string {
  const rng = seed ? createSeededRandom(hashString(seed)) : Math.random;
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += ROOM_CODE_CHARS[Math.floor(rng() * ROOM_CODE_CHARS.length)];
  }
  return out;
}

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function isValidRoomCodeFormat(code: string): boolean {
  return ROOM_CODE_REGEX.test(code);
}

export function sortPlayersByRank(players: RoomPlayer[]): RoomPlayer[] {
  return [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    if (b.maxCombo !== a.maxCombo) return b.maxCombo - a.maxCombo;
    return a.displayName.localeCompare(b.displayName, 'id');
  });
}

export function haveAllPlayersAnswered(players: RoomPlayer[], currentIndex: number): boolean {
  return players.length > 0 && players.every((p) => p.lastAnsweredIndex >= currentIndex);
}

export function resolveRoomQuestions(questionIds: string[], pool: Question[]): Question[] {
  const map = new Map<string, Question>();
  for (const q of pool) {
    map.set(q.id, q);
  }
  const resolved: Question[] = [];
  for (const id of questionIds) {
    const found = map.get(id);
    if (found) resolved.push(found);
  }
  return resolved;
}

export function computeRemainingSeconds(params: {
  timeLimit: number;
  roundStartedAtMs: number;
  nowMs: number;
}): number {
  const elapsedSec = Math.max(0, (params.nowMs - params.roundStartedAtMs) / 1000);
  return Math.max(0, Math.min(params.timeLimit, params.timeLimit - elapsedSec));
}

export function computePlayerAnswerUpdate(params: {
  player: RoomPlayer;
  question: Question;
  selectedIndex: number | null;
  remainingTime: number;
  questionIndex: number;
}): {
  result: ReturnType<typeof calculateAnswerScore>;
  patch: {
    score: number;
    correctCount: number;
    combo: number;
    maxCombo: number;
    lastAnsweredIndex: number;
    lastAnswerCorrect: boolean;
  };
} {
  const result = calculateAnswerScore({
    question: params.question,
    selectedIndex: params.selectedIndex,
    remainingTime: params.remainingTime,
    previousCombo: params.player.combo,
  });

  const nextCombo = result.isCorrect ? result.comboAfter : 0;
  return {
    result,
    patch: {
      score: params.player.score + result.totalPoints,
      correctCount: params.player.correctCount + (result.isCorrect ? 1 : 0),
      combo: nextCombo,
      maxCombo: Math.max(params.player.maxCombo, nextCombo),
      lastAnsweredIndex: params.questionIndex,
      lastAnswerCorrect: result.isCorrect,
    },
  };
}

export function getMultiplayerXpReward(params: {
  rank: number;
  totalPlayers: number;
  score: number;
  correctCount: number;
  mode: MultiplayerMode;
}): number {
  const base = Math.round(params.score * 0.1) + params.correctCount * 10;
  let placementBonus = 0;
  if (params.totalPlayers >= 2) {
    if (params.rank === 1) placementBonus = params.mode === 'duel' ? 60 : 50;
    else if (params.rank === 2 && params.totalPlayers >= 3) placementBonus = 25;
  }
  return Math.max(20, base + placementBonus);
}

export function buildRoomInviteUrl(roomCode: string): string {
  const safeCode = normalizeRoomCode(roomCode);
  return `${window.location.origin}/?room=${safeCode}`;
}
