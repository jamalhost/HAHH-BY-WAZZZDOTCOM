export type CategoryId =
  | 'logika'
  | 'absurd'
  | 'budaya'
  | 'meme'
  | 'observasi'
  | 'refleks'
  | 'umum'
  | 'kata'
  | 'sains'
  | 'sejarah'
  | 'matematika'
  | 'inggris'
  | 'random';

export type Difficulty = 'mudah' | 'sedang' | 'sulit';

export type SoloPlayMode = 'solo' | 'daily' | 'survival' | 'trap' | 'speed' | 'mix' | 'practice';

export type GameModeId =
  | SoloPlayMode
  | 'world'
  | 'duel'
  | 'party';

export type PageRoute =
  | 'home'
  | 'modes'
  | 'world'
  | 'multiplayer'
  | 'play'
  | 'results'
  | 'leaderboard'
  | 'profile'
  | 'friends'
  | 'bookmarks'
  | 'help'
  | 'settings'
  | 'admin'
  | 'community'
  | 'messages'
  | 'tournaments'
  | 'watch'
  | 'family'
  | 'arcade'
  | 'tv'
  | 'playroom'
  | 'playroom_tv'
  | 'playroom_controller'
  | 'inbox'
  | 'profile_public'
  | 'profile_settings'
  | 'arcade_join'
  | 'shop'
  | 'smart_review'
  | 'nusantara'
  | 'media_quiz'
  | 'squads'
  | 'creator';

export type WorldContinent =
  | 'Asia'
  | 'Eropa'
  | 'Afrika'
  | 'Amerika Utara'
  | 'Amerika Selatan'
  | 'Oseania';

export type WorldQuizKind = 'flag' | 'capital' | 'mix';

export interface WorldCountry {
  iso: string; // lowercase ISO 3166-1 alpha-2, e.g. 'jp', 'id'
  name: string; // Indonesian name
  nameEn: string; // English name
  capital: string; // Capital city in Indonesian
  continent: WorldContinent;
  difficulty: Difficulty;
  fact: string; // Short verified fact
  specialStatus?: boolean;
  active?: boolean;
}

export interface WorldSessionConfig {
  kind: WorldQuizKind;
  region: WorldContinent | 'semua';
  count: 5 | 10 | 15 | 20 | 30;
  difficulty: Difficulty | 'semua';
}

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
  tags?: string[];
  flagIso?: string; // Optional ISO code when rendered in World Challenge
  imageUrl?: string;
  formula?: string; // Optional explicit formula hint shown alongside the question
}

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  color: string;
  bgClass: string;
  textClass: string;
  active?: boolean;
  order?: number;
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
  mode: SoloPlayMode | 'world';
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
  worldRegion?: WorldContinent | 'semua';
  worldKind?: WorldQuizKind;
  answers: AnswerResult[];
  newlyUnlockedAchievements: string[];
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  color: string;
  iconKey: 'zap' | 'flame' | 'trophy' | 'target' | 'calendar' | 'shield' | 'skull' | 'star' | 'compass' | 'crown' | 'globe';
}

export interface PlayerHistoryEntry {
  id: string;
  mode: SoloPlayMode | 'world';
  score: number;
  correctCount: number;
  totalQuestions: number;
  maxCombo: number;
  playedAt: string;
  category?: CategoryId | 'semua';
}

export interface PlayerProgress {
  displayName: string;
  avatarId: string;
  friendCode: string;
  xp: number;
  bestScore: number;
  bestByMode: Record<'solo' | 'daily' | 'survival' | 'trap' | 'speed' | 'mix' | 'world' | 'practice', number>;
  gamesPlayed: number;
  totalCorrect: number;
  totalAnswered: number;
  bestCombo: number;
  dailyStreak: number;
  lastDailyKey: string | null;
  lastDailyScore: number | null;
  unlockedAchievements: string[];
  categoriesPlayed: CategoryId[];
  bookmarkedIds: string[];
  recentQuestionIds: string[];
  dailyHistory: Array<{
    dateKey: string;
    score: number;
    correctCount: number;
    totalQuestions: number;
  }>;
  history: PlayerHistoryEntry[];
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
  tutorialSeen: boolean;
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
  mediaUrl?: string;
  mediaType?: '' | 'image' | 'video';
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

export interface AdminLogEntry {
  id: string;
  adminEmail: string;
  action: string;
  target: string;
  timestampIso: string;
}

export interface RemoteAppSettings {
  appName: string;
  tagline: string;
  maintenanceMode: boolean;
  bannerHeadline: string;
  bannerSubtitle: string;
  featuredMode: GameModeId;
  defaultDailyCount: number;
  survivalLives: number;
  speedTimerSec: number;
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
  questionDurationSec?: number;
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
