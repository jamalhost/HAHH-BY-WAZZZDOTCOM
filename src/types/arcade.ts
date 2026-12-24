export type ArcadeGameId =
  | 'chess'
  | 'xo'
  | 'connect'
  | 'checkers'
  | 'memory'
  | 'word'
  | 'sudoku'
  | 'mines'
  | 'reaction'
  | 'g2048'
  | 'blocks'
  | 'draw'
  | 'battleship'
  | 'maze';

export type ArcadeCategory =
  | 'brain'
  | 'strategy'
  | 'speed'
  | 'casual'
  | 'party';

export type ArcadePlayMode = 'solo' | 'duel' | 'party';

export type ArcadeAiDifficulty = 'easy' | 'medium' | 'hard' | 'expert';

export type ArcadePhase = 1 | 2 | 3;

export interface ArcadeGameDef {
  id: ArcadeGameId;
  name: string;
  tagline: string;
  description: string;
  category: ArcadeCategory;
  modes: ArcadePlayMode[];
  minPlayers: number;
  maxPlayers: number;
  difficulties?: ArcadeAiDifficulty[];
  rated: boolean;
  supportsTv: boolean;
  supportsAi: boolean;
  accent: string;
  gradientFrom: string;
  gradientTo: string;
  phase: ArcadePhase;
  coverEmoji: string;
}

export interface ArcadeGameSettingsDoc {
  gameId: ArcadeGameId;
  enabled: boolean;
  maintenance: boolean;
  maintenanceNote: string;
  defaultDifficulty: ArcadeAiDifficulty;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface ArcadeMatchPlayer {
  uid: string;
  displayName: string;
  avatarId: string;
  seat: number; // 0 = first/white, 1 = second/black, etc.
  score: number;
  ready: boolean;
  connected: boolean;
  lastSeenMs: number;
  timeRemainingMs?: number;
}

export type ArcadeMatchStatus = 'waiting' | 'countdown' | 'playing' | 'finished' | 'aborted';

export interface ArcadeMatchDoc {
  id: string;
  code: string; // 6-char room code
  gameId: ArcadeGameId;
  mode: 'duel' | 'party';
  hostUid: string;
  status: ArcadeMatchStatus;
  isPublic: boolean;
  maxPlayers: number;
  playerUids: string[];
  players: Record<string, ArcadeMatchPlayer>;
  turnUid: string;
  timerControl?: string; // e.g. '3+2', '5+0', 'none'
  baseTimeMs?: number;
  incrementMs?: number;
  roundNumber: number;
  maxRounds: number;
  roundDurationSec?: number;
  roundFinishedUids?: string[];
  stateJson: string; // Serialized game engine state (FEN / board / secret word hash etc.)
  moveHistory: string[];
  lastMoveText: string;
  winnerUid: string; // '' if none/ongoing, 'draw' if tie
  winReason: string;
  broadcastId?: string;
  turnStartedAtMs: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ArcadeRoomChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  text: string;
  createdAtMs: number;
}

export interface ArcadeMatchResultDoc {
  matchId: string;
  gameId: ArcadeGameId;
  mode: ArcadePlayMode;
  playerUids: string[];
  winnerUid: string;
  scores: Record<string, number>;
  ratingDeltas: Record<string, number>;
  durationSec: number;
  reason: string;
  createdAtMs: number;
}

export interface ArcadeQueueEntry {
  id: string;
  uid: string;
  displayName: string;
  avatarId: string;
  gameId: ArcadeGameId;
  rating: number;
  timerControl: string;
  status: 'waiting' | 'matched' | 'cancelled';
  matchedMatchId?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ArcadeBroadcastPlayerSnap {
  uid: string;
  displayName: string;
  seat: number;
  score: number;
  ready?: boolean;
}

export interface ArcadeLiveStateSnapshot {
  stateJson: string;
  label?: string;
  score?: number;
  status?: 'waiting' | 'playing' | 'finished';
  moveHistory?: string[];
  winnerText?: string;
}

export interface ArcadeBroadcastDoc {
  id: string; // broadcastId
  matchId: string;
  gameId: ArcadeGameId;
  sourceType?: ArcadePlayMode;
  title: string;
  hostUid: string;
  hostName: string;
  isPublic: boolean;
  accessCode: string; // 6-char code when private
  status: 'live' | 'ended';
  chatEnabled: boolean;
  leaderboardVisible: boolean;
  infoVisible: boolean;
  allowReplay: boolean;
  viewerCount: number;
  liveStateJson?: string;
  liveStatus?: 'waiting' | 'playing' | 'finished';
  liveLabel?: string;
  liveScore?: number;
  livePlayers?: ArcadeBroadcastPlayerSnap[];
  liveWinnerText?: string;
  liveMoveHistory?: string[];
  liveRound?: number;
  liveMaxRounds?: number;
  startedAtMs: number;
  updatedAtMs: number;
}

export interface ArcadeBroadcastMessage {
  id: string;
  senderName: string;
  senderUid?: string;
  text: string;
  createdAtMs: number;
}

export interface ArcadePlayerStatsDoc {
  uid: string;
  displayName: string;
  avatarId: string;
  totalGames: number;
  totalWins: number;
  totalLosses: number;
  totalDraws: number;
  totalPlayTimeSec: number;
  ratings: Partial<Record<ArcadeGameId, number>>;
  bestScores: Partial<Record<ArcadeGameId, number>>;
  winsByGame: Partial<Record<ArcadeGameId, number>>;
  gamesByGame: Partial<Record<ArcadeGameId, number>>;
  currentWinStreak: number;
  bestWinStreak: number;
  gamesPlayedIds: ArcadeGameId[];
  unlockedAchievements: string[];
  updatedAtMs: number;
}

export interface ArcadeWordEntry {
  id: string;
  word: string;
  clue: string;
  language: 'id' | 'en';
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  active: boolean;
}

export interface ArcadeReportDoc {
  id: string;
  matchId: string;
  gameId: ArcadeGameId;
  reporterUid: string;
  reporterName: string;
  reportedUid?: string;
  reason: string;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAtMs: number;
}

export interface ArcadeAchievementDef {
  id: string;
  title: string;
  description: string;
  color: string;
}

export interface LocalArcadeStats {
  totalGames: number;
  totalWins: number;
  totalLosses: number;
  totalDraws: number;
  totalPlayTimeSec: number;
  ratings: Partial<Record<ArcadeGameId, number>>;
  bestScores: Partial<Record<ArcadeGameId, number>>;
  gamesByGame: Partial<Record<ArcadeGameId, number>>;
  winsByGame: Partial<Record<ArcadeGameId, number>>;
  currentWinStreak: number;
  bestWinStreak: number;
  gamesPlayedIds: ArcadeGameId[];
  unlockedAchievements: string[];
  history: Array<{
    id: string;
    gameId: ArcadeGameId;
    mode: ArcadePlayMode;
    result: 'win' | 'loss' | 'draw' | 'solo';
    score: number;
    opponent?: string;
    durationSec: number;
    playedAtIso: string;
  }>;
}
