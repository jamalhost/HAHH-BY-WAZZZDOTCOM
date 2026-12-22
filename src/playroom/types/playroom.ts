export type PlayroomConnectionMode = 'online' | 'local';
export type PlayroomConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'room_closed'
  | 'failed';

export type PlayroomControllerType = 'touch' | 'motion' | 'hybrid';
export type PlayroomGameMode = 'solo' | 'duel' | 'party';

export type PlayroomCategory =
  | 'brain'
  | 'party'
  | 'racing'
  | 'arcade'
  | 'strategy'
  | 'puzzle'
  | 'casual'
  | 'rhythm';

export type PlayroomGameId =
  | 'race'
  | 'snake'
  | 'jump'
  | 'pong'
  | 'quiz'
  | 'draw'
  | 'word'
  | 'bluff'
  | 'action'
  | 'memory'
  | 'chess'
  | 'xo'
  | 'connect'
  | 'checkers'
  | 'rhythm'
  | 'blocks'
  | 'maze'
  | 'g2048'
  | 'sudoku'
  | 'mines';

export type PlayroomEngineType = 'playroom_live' | 'arcade_bridge';

export interface PlayroomGameDef {
  id: PlayroomGameId;
  name: string;
  tagline: string;
  description: string;
  category: PlayroomCategory;
  modes: PlayroomGameMode[];
  minPlayers: number;
  maxPlayers: number;
  controllers: PlayroomControllerType[];
  difficulty: 'easy' | 'medium' | 'hard' | 'variable';
  accent: string;
  gradientFrom: string;
  gradientTo: string;
  iconKey: string;
  featured?: boolean;
  popular?: boolean;
  rated?: boolean;
  engineType: PlayroomEngineType;
  arcadeGameId?: string;
}

export type PlayroomRoomPhase = 'lobby' | 'countdown' | 'playing' | 'results';

export type PlayroomInputType =
  | 'MOVE_LEFT'
  | 'MOVE_RIGHT'
  | 'MOVE_UP'
  | 'MOVE_DOWN'
  | 'STOP'
  | 'STEER'
  | 'GAS'
  | 'BRAKE'
  | 'BOOST'
  | 'JUMP'
  | 'ACTION'
  | 'CONFIRM'
  | 'CANCEL'
  | 'PADDLE_SET'
  | 'QUIZ_ANSWER'
  | 'XO_MOVE'
  | 'CONNECT_DROP'
  | 'MEMORY_FLIP'
  | 'DRAW_STROKE'
  | 'DRAW_CLEAR'
  | 'DRAW_GUESS'
  | 'WORD_SUBMIT'
  | 'BLUFF_SUBMIT'
  | 'BLUFF_VOTE'
  | 'ACTION_RESULT';

export interface PlayroomUniversalInput {
  roomId: string;
  matchId: string;
  playerId: string;
  inputType: PlayroomInputType;
  seq: number;
  timestamp: number;
  payload?: Record<string, unknown>;
}

export interface PlayroomPlayer {
  id: string; // stable playerId (uid or generated session id)
  uid?: string; // linked HAH?! Firebase uid if signed in
  socketId: string;
  slot: number; // 1..8 -> P1..P8
  slotLabel: string; // "P1".."P8"
  displayName: string;
  avatarId: string;
  color: string;
  controllerType: PlayroomControllerType;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  disconnectedAtMs: number | null;
  score: number;
  totalWins: number;
  joinedAtMs: number;
  lastInputSeq: number;
}

export interface PlayroomSpectator {
  id: string;
  socketId: string;
  displayName: string;
  joinedAtMs: number;
}

export interface PlayroomChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderColor: string;
  isHost: boolean;
  isSpectator: boolean;
  text: string;
  timestampMs: number;
}

export interface PlayroomRoomSettings {
  connectionMode: PlayroomConnectionMode;
  isPublic: boolean;
  maxPlayers: number; // 2..8
  gameMode: PlayroomGameMode;
  durationSec: number; // 30..600
  rounds: number; // 1..15
  allowSpectators: boolean;
  chatEnabled: boolean;
  spectatorChatEnabled: boolean;
  showScoreToSpectators: boolean;
  rulesNote: string;
}

export interface PlayroomRoomSummary {
  roomId: string;
  code: string;
  name: string;
  gameId: PlayroomGameId;
  hostName: string;
  connectionMode: PlayroomConnectionMode;
  isPublic: boolean;
  phase: PlayroomRoomPhase;
  playerCount: number;
  maxPlayers: number;
  spectatorCount: number;
  gameMode: PlayroomGameMode;
  createdAtMs: number;
}

export interface PlayroomMatchResultRow {
  playerId: string;
  uid?: string;
  slotLabel: string;
  displayName: string;
  avatarId: string;
  color: string;
  rank: number;
  score: number;
  xpEarned: number;
  isWinner: boolean;
}

export interface PlayroomMatchResult {
  matchId: string;
  roomId: string;
  roomCode: string;
  gameId: PlayroomGameId;
  gameMode: PlayroomGameMode;
  durationSec: number;
  finishedAtMs: number;
  winnerPlayerId: string | null;
  rankings: PlayroomMatchResultRow[];
}

export interface PlayroomRoomSnapshot {
  roomId: string;
  code: string;
  name: string;
  hostId: string;
  gameId: PlayroomGameId;
  phase: PlayroomRoomPhase;
  matchId: string | null;
  countdown: number;
  settings: PlayroomRoomSettings;
  players: PlayroomPlayer[];
  spectatorCount: number;
  chatMessages: PlayroomChatMessage[];
  gameState: PlayroomGameStatePayload | null;
  lastResult: PlayroomMatchResult | null;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PlayroomPrivatePrompt {
  role: 'drawer' | 'actor' | 'bluff_wait' | 'quiz_feedback' | 'info';
  title: string;
  secretWord?: string;
  message?: string;
  correct?: boolean;
  points?: number;
}

export interface PlayroomGameStatePayload {
  gameId: PlayroomGameId;
  matchId: string;
  phase: 'playing' | 'reveal' | 'finished';
  round: number;
  totalRounds: number;
  timeRemainingSec: number;
  turnPlayerId?: string | null;
  data: Record<string, unknown>;
}

export interface PlayroomNetworkInfo {
  ok: boolean;
  port: number;
  lanUrls: string[];
  wsPath: string;
  serverTimeMs: number;
  activeRoomsCount: number;
  uptimeSec: number;
  environment: 'local' | 'cloud';
}
