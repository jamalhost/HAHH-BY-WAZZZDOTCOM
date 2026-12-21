import { CategoryId, Difficulty } from '../types';

export type FamilyAnswerMode = 'buzzer' | 'mcq' | 'typing' | 'mix';
export type FamilyRoundMode = 'buzzer' | 'mcq' | 'typing';
export type FamilyPhase =
  | 'waiting'
  | 'question'
  | 'buzzed'
  | 'voting'
  | 'reveal'
  | 'finished';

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
}

export interface FamilyVote {
  voterId: string;
  voterName: string;
  targetPlayerId: string;
  roundIndex: number;
  verdict: 'yes' | 'no';
  votedAtMs: number;
}
