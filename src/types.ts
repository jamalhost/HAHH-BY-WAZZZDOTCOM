export type CategoryId =
  | 'logika'
  | 'absurd'
  | 'budaya'
  | 'meme'
  | 'observasi'
  | 'refleks'
  | 'umum'
  | 'kata';

export type Difficulty = 'mudah' | 'sedang' | 'sulit';

export type GameModeId =
  | 'solo'
  | 'daily'
  | 'survival'
  | 'trap'
  | 'duel'
  | 'party';

export type PageRoute =
  | 'home'
  | 'modes'
  | 'multiplayer'
  | 'play'
  | 'results'
  | 'leaderboard'
  | 'profile'
  | 'friends'
  | 'settings'
  | 'admin';

export interface Question {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  category: CategoryId;
  difficulty: Difficulty;
  timeLimit: number;
  isTrap?: boolean;
  active?: boolean;
}

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  shortName: string;
  color: string;
  bgClass: string;
  textClass: string;
}

export interface AnswerResult {
  questionId: string;
  category: CategoryId;
  difficulty: Difficulty;
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  timedOut: boolean;
  remainingTime: number;
  timeLimit: number;
  basePoints: number;
  speedBonus: number;
  comboBonus: number;
  totalPoints: number;
  comboAfter: number;
}

export interface GameSessionSummary {
  id: string;
  mode: 'solo' | 'daily' | 'survival' | 'trap';
  categoryFilter: CategoryId | 'semua';
  difficultyFilter: Difficulty | 'semua';
  score: number;
  correctCount: number;
  totalQuestions: number;
  accuracy: number;
  maxCombo: number;
  totalSpeedBonus: number;
  totalComboBonus: number;
  xpEarned: number;
  durationSec: number;
  isNewBest: boolean;
  playedAt: string;
  dailyKey?: string;
  answers: AnswerResult[];
  newlyUnlockedAchievements: string[];
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  color: string;
  iconKey: 'zap' | 'flame' | 'trophy' | 'target' | 'calendar' | 'shield' | 'skull' | 'star' | 'compass' | 'crown';
}

export interface PlayerProgress {
  displayName: string;
  avatarId: string;
  friendCode: string;
  xp: number;
  bestScore: number;
  bestByMode: Record<'solo' | 'daily' | 'survival' | 'trap', number>;
  gamesPlayed: number;
  totalCorrect: number;
  totalAnswered: number;
  bestCombo: number;
  dailyStreak: number;
  lastDailyKey: string | null;
  lastDailyScore: number | null;
  unlockedAchievements: string[];
  categoriesPlayed: CategoryId[];
  history: Array<{
    id: string;
    mode: 'solo' | 'daily' | 'survival' | 'trap';
    score: number;
    correctCount: number;
    totalQuestions: number;
    maxCombo: number;
    playedAt: string;
  }>;
  pendingSyncEntries: Array<{
    id: string;
    mode: 'solo' | 'daily' | 'survival' | 'trap';
    score: number;
    correctCount: number;
    totalQuestions: number;
    maxCombo: number;
    durationSec: number;
    dailyKey?: string;
    createdAtIso: string;
  }>;
}

export interface LeaderboardEntry {
  id: string;
  uid: string;
  displayName: string;
  avatarId: string;
  mode: 'solo' | 'daily' | 'survival' | 'trap';
  score: number;
  correctCount: number;
  totalQuestions: number;
  maxCombo: number;
  durationSec: number;
  dailyKey?: string;
  createdAt?: unknown;
  isLocal?: boolean;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  type: 'info' | 'event' | 'warning';
  active: boolean;
  createdAt?: unknown;
}

export interface ReportItem {
  id: string;
  questionId: string;
  questionPreview: string;
  reason: 'jawaban_salah' | 'typo' | 'kurang_jelas' | 'lainnya';
  details: string;
  reporterUid: string;
  status: 'open' | 'resolved' | 'dismissed';
  moderatorNote?: string;
  createdAt?: unknown;
}

export interface FriendshipItem {
  id: string;
  requesterUid: string;
  recipientUid: string;
  participantUids: string[];
  requesterName: string;
  recipientName: string;
  requesterAvatar: string;
  recipientAvatar: string;
  status: 'pending' | 'accepted';
  createdAt?: unknown;
}

export interface PublicProfile {
  uid: string;
  displayName: string;
  avatarId: string;
  xp: number;
  level: number;
  bestScore: number;
  gamesPlayed: number;
  totalCorrect: number;
  bestCombo: number;
  dailyStreak: number;
  unlockedAchievements: string[];
  friendCode: string;
}

export interface DailyChallengeConfig {
  dateKey: string;
  title: string;
  description: string;
  questionIds: string[];
  bonusXp: number;
}

export type MultiplayerMode = 'duel' | 'party';
export type RoomStatus = 'waiting' | 'playing' | 'finished';

export interface MultiplayerRoom {
  code: string;
  mode: MultiplayerMode;
  hostUid: string;
  hostName: string;
  category: CategoryId | 'semua';
  difficulty: Difficulty | 'semua';
  questionIds: string[];
  questionCount: number;
  currentIndex: number;
  status: RoomStatus;
  maxPlayers: number;
  playerCount: number;
  isPublic: boolean;
  roundStartedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoomPlayer {
  uid: string;
  displayName: string;
  avatarId: string;
  score: number;
  correctCount: number;
  combo: number;
  maxCombo: number;
  lastAnsweredIndex: number;
  lastAnswerCorrect: boolean;
  ready: boolean;
  joinedAt?: unknown;
  updatedAt?: unknown;
}

