import { CategoryId, Difficulty } from '../types';
import type { FamilySoundEffect } from '../game/familyAudio';
import type {
  FamilyAiDifficulty,
  FamilyCustomQuestion,
  WheelEffectKind,
} from '../game/familyExtras';

export type { FamilySoundEffect, FamilyAiDifficulty, FamilyCustomQuestion, WheelEffectKind };

export type FamilyAnswerMode = 'buzzer' | 'mcq' | 'typing' | 'mix';
export type FamilyRoundMode =
  | 'buzzer'
  | 'mcq'
  | 'typing'
  | 'estimate'
  | 'truefalse'
  | 'clue'
  | 'bomb'
  | 'poll'
  | 'youtube_buzzer';
export type FamilyGameVariant =
  | 'classic'
  | 'team'
  | 'steal'
  | 'estimate'
  | 'truefalse'
  | 'survival_family'
  | 'marathon'
  | 'wheel'
  | 'clue_reveal'
  | 'pass_bomb'
  | 'coop_ai'
  | 'poll'
  | 'youtube_quiz';
export type FamilyTeamId = 'merah' | 'biru' | 'hijau' | 'kuning';
export type FamilyPowerUpId = 'fifty' | 'double' | 'freeze' | 'skip';
export type FamilyReactionEmoji = '👏' | '🔥' | '😂' | '😱' | '🎉' | '❤️';
export type FamilyPhase =
  | 'waiting'
  | 'question'
  | 'buzzed'
  | 'voting'
  | 'reveal'
  | 'finished';

export interface FamilyWheelState {
  segmentId: string;
  label: string;
  description: string;
  effect: WheelEffectKind;
  rotationDeg: number;
  spunAtMs: number;
  affectedName?: string;
}

export interface FamilySoundEvent {
  kind: FamilySoundEffect;
  id: string;
  atMs: number;
}

export interface FamilyAwardItem {
  id: string;
  label: string;
  playerName: string;
  detail: string;
  emoji: string;
}

export interface FamilyRoom {
  code: string;
  title: string;
  hostToken: string;
  hostName: string;
  category: CategoryId | 'semua';
  difficulty: Difficulty | 'semua';
  answerMode: FamilyAnswerMode;
  currentRoundMode: FamilyRoundMode;
  durationSec: number; // 0 = Tanpa Batas, or 5..120
  showOptionsOnTv: boolean;
  questionIds: string[];
  questionCount: number;
  currentIndex: number;
  phase: FamilyPhase;
  buzzerWinnerId: string;
  buzzerWinnerName: string;
  buzzerWinnerAvatar: string;
  buzzerWinnerAtMs: number;
  buzzerBlockedIds: string[];
  roundCorrectIds: string[];
  revealSummary: string;
  roundStartedAtMs: number;
  updatedAtMs: number;
  createdAtMs: number;
  // Strictly optional additive fields (backwards compatible with legacy room docs)
  gameVariant?: FamilyGameVariant;
  doublePointsFinal?: boolean;
  powerUpsEnabled?: boolean;
  teamCount?: number;
  maxLives?: number;
  paused?: boolean;
  pausedAtMs?: number;
  bonusTimeSec?: number;
  stealActive?: boolean;
  currentQuestionStatement?: string;
  currentQuestionIsTrue?: boolean;
  currentQuestionNumericAnswer?: number;
  currentQuestionNumericUnit?: string;
  awardSummary?: string;
  // New additive features (Mode Keluarga TV update)
  remotePin?: string;
  wagerFinalEnabled?: boolean;
  wagerOpen?: boolean;
  roundDoubleActive?: boolean;
  wheelState?: FamilyWheelState;
  clueStage?: number;
  bombHolderId?: string;
  bombHolderName?: string;
  bombDeadlineMs?: number;
  bombPassCount?: number;
  aiScore?: number;
  aiDifficulty?: FamilyAiDifficulty;
  aiName?: string;
  customQuestions?: FamilyCustomQuestion[];
  pollPrompt?: string;
  soundEvent?: FamilySoundEvent;
  roundSeed?: number;
  // Additive YouTube Quiz (Bel + Lisan) fields
  youtubeUrl?: string;
  youtubeVideoId?: string;
  youtubePlaying?: boolean;
  youtubePointsCorrect?: number;
  youtubePointsWrong?: number;
  youtubeAllowPlayerQueue?: boolean;
}

export interface FamilyPlayer {
  id: string;
  displayName: string;
  avatarId: string;
  score: number;
  correctCount: number;
  streak: number;
  joinedAtMs: number;
  updatedAtMs: number;
  // Strictly optional additive fields
  teamId?: FamilyTeamId;
  lives?: number;
  eliminated?: boolean;
  usedPowerUps?: FamilyPowerUpId[];
  activeDoublePoints?: boolean;
  stealCount?: number;
  fastCount?: number;
  maxStreak?: number;
  uid?: string;
  photoUrl?: string;
  pendingWager?: number;
  bombedCount?: number;
  pollWinCount?: number;
}

export interface FamilyBuzz {
  playerId: string;
  displayName: string;
  avatarId: string;
  buzzedAtMs: number;
}

export interface FamilyAnswer {
  playerId: string;
  displayName: string;
  avatarId: string;
  roundIndex: number;
  roundMode: FamilyRoundMode;
  selectedIndex?: number;
  typedText?: string;
  isAutoCorrect: boolean;
  overrideApproved?: boolean;
  submittedAtMs: number;
  // Strictly optional additive fields
  numericGuess?: number;
  tfChoice?: boolean;
  usedDoublePoints?: boolean;
}

export interface FamilyVote {
  voterId: string;
  voterName: string;
  targetPlayerId: string;
  roundIndex: number;
  verdict: 'yes' | 'no';
  votedAtMs: number;
}

export interface FamilyReaction {
  id: string;
  playerId: string;
  senderName: string;
  emoji: FamilyReactionEmoji;
  createdAtMs: number;
}

export interface FamilyTeamStanding {
  teamId: FamilyTeamId;
  label: string;
  color: string;
  badgeBg: string;
  score: number;
  memberCount: number;
  correctCount: number;
  members: FamilyPlayer[];
}

export interface FamilyRoomHistoryEntry {
  roomCode: string;
  title: string;
  gameVariant: FamilyGameVariant;
  answerMode: FamilyAnswerMode;
  winnerName: string;
  winnerScore: number;
  playerCount: number;
  questionCount: number;
  finishedAtMs: number;
}

