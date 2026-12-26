export type AdminRole =
  | 'super_admin'
  | 'admin'
  | 'event_admin'
  | 'moderator'
  | 'game_manager'
  | 'content_manager'
  | 'support'
  | 'user';

export type ProfilePrivacy = 'public' | 'friends' | 'private';
export type MessagePrivacy = 'everyone' | 'friends' | 'nobody';

export interface SocialLinks {
  instagram?: string;
  tiktok?: string;
  youtube?: string;
  discord?: string;
  website?: string;
}

export interface ProfileVisibilitySettings {
  photo: boolean;
  bio: boolean;
  socialLinks: boolean;
  stats: boolean;
  onlineStatus: boolean;
  matchHistory: boolean;
}

export interface ExtendedUserProfile {
  uid: string;
  username: string;
  displayName: string;
  avatarId: string;
  hasCustomPhoto: boolean;
  bio: string;
  level: number;
  xp: number;
  unlockedAchievements: string[];
  gamesPlayed: number;
  totalWins: number;
  totalCorrect: number;
  totalAnswered: number;
  bestScore: number;
  bestCombo: number;
  dailyStreak: number;
  favoriteCategory: string;
  isOnline: boolean;
  lastSeenAt?: unknown;
  joinedAt?: unknown;
  updatedAt?: unknown;
  socialLinks: SocialLinks;
  profilePrivacy: ProfilePrivacy;
  messagePrivacy: MessagePrivacy;
  allowIncomingCalls: boolean;
  friendsOnlyVoice: boolean;
  visibility: ProfileVisibilitySettings;
  friendCode: string;
}

export interface ProfilePhotoDoc {
  uid: string;
  dataUrl: string;
  mimeType: 'image/webp' | 'image/jpeg' | 'image/png';
  sizeBytes: number;
  updatedAt?: unknown;
}

export interface BlockedUserDoc {
  id: string;
  blockerUid: string;
  blockedUid: string;
  blockedName: string;
  createdAt?: unknown;
}

export interface MutedUserDoc {
  uid: string;
  displayName: string;
  reason: string;
  mutedBy: string;
  expiresAtMs: number;
  createdAt?: unknown;
}

export interface PrivateConversation {
  id: string;
  participantUids: string[];
  participantNames: Record<string, string>;
  participantAvatars: Record<string, string>;
  lastMessagePreview: string;
  lastSenderUid: string;
  lastMessageAtMs: number;
  unreadBy: Record<string, number>;
  updatedAt?: unknown;
}

export interface PrivateMessage {
  id: string;
  senderUid: string;
  text: string;
  photoDataUrl?: string;
  replyToId?: string;
  replyPreview?: string;
  editedAtMs?: number;
  deletedFor: string[];
  readBy: string[];
  createdAtMs: number;
  createdAt?: unknown;
}

export type GlobalChatChannel =
  | 'general'
  | 'lfp'
  | 'quiz'
  | 'world'
  | 'tournament'
  | 'community';

export interface GlobalChatMessage {
  id: string;
  channel: GlobalChatChannel;
  senderUid: string;
  senderName: string;
  senderAvatar: string;
  senderRole?: AdminRole;
  text: string;
  replyToId?: string;
  replyPreview?: string;
  roomInviteCode?: string;
  censored: boolean;
  createdAtMs: number;
  createdAt?: unknown;
}

export interface RoomChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  senderAvatar: string;
  text: string;
  isAnnouncement: boolean;
  isSystem: boolean;
  replyToId?: string;
  replyPreview?: string;
  reactions: Record<string, string[]>; // emoji -> list of uids
  censored: boolean;
  createdAtMs: number;
  createdAt?: unknown;
}

export interface ChatReportDoc {
  id: string;
  targetType: 'global_message' | 'room_message' | 'private_message' | 'profile' | 'voice' | 'social_link';
  targetId: string;
  contextId?: string;
  reportedUid: string;
  reportedName: string;
  reason: string;
  details: string;
  reporterUid: string;
  status: 'open' | 'resolved' | 'dismissed';
  moderatorNote: string;
  createdAtMs: number;
  createdAt?: unknown;
}

export interface WordFilterEntry {
  id: string;
  word: string;
  severity: 'warn' | 'censor' | 'block';
  category: 'profanity' | 'harassment' | 'hate' | 'spam' | 'pii';
  active: boolean;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface ModerationActionLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetUid?: string;
  targetSummary: string;
  timestampIso: string;
  createdAt?: unknown;
}

export type VoiceScope = 'room' | 'duel' | 'private' | 'community';

export interface VoiceParticipant {
  uid: string;
  displayName: string;
  avatarId: string;
  muted: boolean;
  deafened: boolean;
  speaking: boolean;
  connectionState: 'connecting' | 'connected' | 'weak' | 'disconnected';
  joinedAtMs: number;
  updatedAt?: unknown;
}

export interface VoiceCallRequest {
  id: string;
  callerUid: string;
  callerName: string;
  callerAvatar: string;
  calleeUid: string;
  calleeName: string;
  roomId: string;
  status: 'ringing' | 'accepted' | 'declined' | 'ended' | 'cancelled';
  createdAtMs: number;
  updatedAt?: unknown;
}

export interface VoiceSignalDoc {
  id: string;
  fromUid: string;
  toUid: string;
  kind: 'offer' | 'answer' | 'ice';
  payload: string;
  createdAtMs: number;
  createdAt?: unknown;
}

export type AdminEventEffect =
  | 'double_xp'
  | 'double_score'
  | 'random_question'
  | 'chaos_round'
  | 'speed_round'
  | 'reverse_quiz'
  | 'bonus_round'
  | 'surprise_challenge'
  | 'special_room';

export interface AdminAbuseEvent {
  id: string;
  title: string;
  description: string;
  bannerText: string;
  effects: AdminEventEffect[];
  startTimeMs: number;
  endTimeMs: number;
  status: 'scheduled' | 'active' | 'ended';
  hostUid: string;
  hostName: string;
  announcement: string;
  participantCount: number;
  updatedAt?: unknown;
  createdAt?: unknown;
}

export type TournamentFormat = 'single_elimination' | 'round_robin' | 'points_based';
export type TournamentType = 'solo' | 'duel' | 'party' | 'world' | 'category' | 'survival';
export type TournamentStatus = 'draft' | 'registration' | 'ongoing' | 'finished';

export interface TournamentDoc {
  id: string;
  name: string;
  description: string;
  bannerColor: string;
  type: TournamentType;
  format: TournamentFormat;
  category: string;
  rules: string;
  announcement: string;
  maxParticipants: number;
  participantCount: number;
  registrationStartMs: number;
  registrationEndMs: number;
  startTimeMs: number;
  endTimeMs: number;
  status: TournamentStatus;
  winnerUid?: string;
  winnerName?: string;
  createdBy: string;
  updatedAt?: unknown;
  createdAt?: unknown;
}

export interface TournamentParticipant {
  uid: string;
  displayName: string;
  avatarId: string;
  score: number;
  wins: number;
  losses: number;
  seed: number;
  registeredAtMs: number;
}

export interface TournamentMatch {
  id: string;
  round: number;
  matchNumber: number;
  playerAUid: string;
  playerAName: string;
  playerBUid: string;
  playerBName: string;
  scoreA: number;
  scoreB: number;
  winnerUid: string;
  roomCode: string;
  status: 'pending' | 'live' | 'completed';
  scheduledAtMs: number;
}

export interface BroadcastPlayerView {
  uid: string;
  displayName: string;
  avatarId: string;
  score: number;
  correctCount: number;
  combo: number;
  answeredCurrent: boolean;
  lastAnswerCorrect?: boolean;
  photoUrl?: string;
}

export interface BroadcastSession {
  roomId: string;
  title: string;
  hostUid: string;
  hostName: string;
  mode: 'party' | 'duel' | 'tournament' | 'event';
  isPublic: boolean;
  active: boolean;
  status: 'preview' | 'waiting' | 'playing' | 'finished';
  showQuestion: boolean;
  showAnswers: boolean;
  showChat: boolean;
  showLeaderboard: boolean;
  currentIndex: number;
  totalQuestions: number;
  timeRemainingSec: number;
  currentQuestionText: string;
  currentOptions: string[];
  currentCorrectIndex?: number;
  currentFlagIso?: string;
  winnerName?: string;
  players: BroadcastPlayerView[];
  viewerCount: number;
  updatedAtMs: number;
  updatedAt?: unknown;
}
