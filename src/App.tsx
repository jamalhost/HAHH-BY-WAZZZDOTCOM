import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import { MotionConfig } from 'framer-motion';
import {
  AnnouncementItem,
  AnswerResult,
  CategoryId,
  Difficulty,
  GameSessionSummary,
  MultiplayerMode,
  PageRoute,
  PlayerProgress,
  Question,
  RemoteAppSettings,
  SoloPlayMode,
  WorldCountry,
  WorldSessionConfig,
} from './types';
import { LOCAL_QUESTIONS } from './data/questions';
import { WORLD_COUNTRIES } from './data/worldCountries';
import {
  buildSessionQuestions,
  calculateXpEarned,
  evaluateNewAchievements,
  getTodayKey,
  getYesterdayKey,
} from './game/engine';
import { buildWorldChallengeQuestions } from './game/world';
import {
  addLocalLeaderboardRow,
  applyDisplayPrefsToDom,
  applyThemeToDom,
  AppSettings,
  clearProgress,
  loadLocalLeaderboard,
  loadProgress,
  loadSettings,
  LocalScoreRow,
  saveProgress,
  saveSettings,
} from './game/storage';
import {
  applyAnswersToSmartReview,
  calculateCoinsEarned,
  CosmeticWallet,
  loadCosmeticWallet,
  loadSmartReview,
  saveCosmeticWallet,
  saveSmartReview,
  SmartReviewState,
} from './game/upgradeStore';
import { playClickSound, playFinishSound, setBackgroundMusic } from './game/sound';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  fetchActiveAnnouncements,
  fetchAppSettings,
  fetchDailyChallenge,
  fetchFriendships,
  fetchRemoteActiveQuestions,
  fetchRemoteCountries,
  removeFriendship,
  sendFriendRequest,
  submitLeaderboardEntry,
  syncUserAccountDocs,
} from './lib/firestoreService';
import { subscribeMyWalletCoins, syncPublicAppearanceToCloud, syncWalletToCloud } from './lib/cosmeticsService';
import { submitBestRecordsForQuizRun } from './lib/bestRecordService';
import {
  blockUser,
  createDefaultExtendedProfile,
  fetchBlockedUsers,
  fetchExtendedProfile,
  getUserAdminRole,
  setOnlinePresence,
  upsertExtendedProfile,
} from './lib/socialService';
import { subscribeActiveAdminEvents } from './lib/eventTournamentService';
import {
  sendVoiceCallRequest,
  subscribeIncomingVoiceCalls,
  updateVoiceCallStatus,
} from './lib/voiceService';
import {
  AdminAbuseEvent,
  AdminRole,
  ExtendedUserProfile,
  VoiceCallRequest,
} from './types/social';
import {
  AdminControlSettingsDoc,
  BannedUserDoc,
  DEFAULT_CONTROL_SETTINGS,
  UserTitleDoc,
  isBanCurrentlyActive,
  isLockBlocking,
} from './types/adminControl';
import {
  subscribeAdminControls,
  subscribeAllUserTitles,
  subscribeMyBanStatus,
  subscribeMyKickSignal,
} from './lib/adminControlService';
import { fetchMyMuteStatus } from './lib/socialService';
import { UserTitlesProvider } from './components/PlayerTitleBadge';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { AppShell } from './components/AppShell';
import { TutorialModal } from './components/TutorialModal';
import { OpeningVideoModal } from './components/OpeningVideoModal';
import { IncomingCallModal } from './components/IncomingCallModal';
import { VoicePanel } from './components/VoicePanel';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { getAutoplayIntroPreference } from './game/openingTimeline';
import { HomePage } from './pages/HomePage';
import { ModesPage } from './pages/ModesPage';
import { QuizPlayPage } from './pages/QuizPlayPage';
import { ResultsPage } from './pages/ResultsPage';
import { sendGameInviteInbox, subscribeMyInboxItems } from './lib/inboxService';
import { subscribeMyConversations } from './lib/chatService';
import { countUnreadInbox, type InboxItemDoc } from './game/ecosystemLogic';
import { resolveInviteDestination, type InvitePresetId } from './game/inviteHelper';
import type { PlayroomConnectionMode, PlayroomGameId } from './playroom/types/playroom';
import { DailySpinWheelModal } from './components/DailySpinWheelModal';
import { canSpinToday, loadDailySpinState } from './game/featuresStore';
import { playNotifyChime } from './game/partySoundboard';

const WorldChallengePage = React.lazy(() =>
  import('./pages/WorldChallengePage').then((m) => ({ default: m.WorldChallengePage }))
);
const BookmarksPage = React.lazy(() =>
  import('./pages/BookmarksPage').then((m) => ({ default: m.BookmarksPage }))
);
const HelpFeedbackPage = React.lazy(() =>
  import('./pages/HelpFeedbackPage').then((m) => ({ default: m.HelpFeedbackPage }))
);
const LeaderboardPage = React.lazy(() =>
  import('./pages/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage }))
);
const ProfilePage = React.lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const PublicProfileModal = React.lazy(() =>
  import('./pages/PublicProfileModal').then((m) => ({ default: m.PublicProfileModal }))
);
const FriendsPage = React.lazy(() =>
  import('./pages/FriendsPage').then((m) => ({ default: m.FriendsPage }))
);
const SettingsPage = React.lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const AdminDashboardPage = React.lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const MultiplayerPage = React.lazy(() =>
  import('./pages/MultiplayerPage').then((m) => ({ default: m.MultiplayerPage }))
);
const CommunityPage = React.lazy(() =>
  import('./pages/CommunityPage').then((m) => ({ default: m.CommunityPage }))
);
const MessagesPage = React.lazy(() =>
  import('./pages/MessagesPage').then((m) => ({ default: m.MessagesPage }))
);
const TournamentsPage = React.lazy(() =>
  import('./pages/TournamentsPage').then((m) => ({ default: m.TournamentsPage }))
);
const WatchBroadcastPage = React.lazy(() =>
  import('./pages/WatchBroadcastPage').then((m) => ({ default: m.WatchBroadcastPage }))
);
const FamilyModePage = React.lazy(() =>
  import('./pages/FamilyModePage').then((m) => ({ default: m.FamilyModePage }))
);
const ArcadeHubPage = React.lazy(() =>
  import('./pages/ArcadeHubPage').then((m) => ({ default: m.ArcadeHubPage }))
);
const ArcadeTvPage = React.lazy(() =>
  import('./pages/ArcadeTvPage').then((m) => ({ default: m.ArcadeTvPage }))
);
const PlayroomDashboardPage = React.lazy(() =>
  import('./playroom/pages/PlayroomDashboardPage').then((m) => ({
    default: m.PlayroomDashboardPage,
  }))
);
const PlayroomTvPage = React.lazy(() =>
  import('./playroom/pages/PlayroomTvPage').then((m) => ({ default: m.PlayroomTvPage }))
);
const PlayroomControllerPage = React.lazy(() =>
  import('./playroom/pages/PlayroomControllerPage').then((m) => ({
    default: m.PlayroomControllerPage,
  }))
);
const InboxPage = React.lazy(() =>
  import('./pages/InboxPage').then((m) => ({ default: m.InboxPage }))
);
const ProfileSettingsPage = React.lazy(() =>
  import('./pages/ProfileSettingsPage').then((m) => ({ default: m.ProfileSettingsPage }))
);
const PublicProfilePage = React.lazy(() =>
  import('./pages/PublicProfilePage').then((m) => ({ default: m.PublicProfilePage }))
);
const ArcadeJoinPage = React.lazy(() =>
  import('./pages/ArcadeJoinPage').then((m) => ({ default: m.ArcadeJoinPage }))
);
const CosmeticShopPage = React.lazy(() =>
  import('./pages/CosmeticShopPage').then((m) => ({ default: m.CosmeticShopPage }))
);
const SmartReviewPage = React.lazy(() =>
  import('./pages/SmartReviewPage').then((m) => ({ default: m.SmartReviewPage }))
);
const AtlasNusantaraPage = React.lazy(() =>
  import('./pages/AtlasNusantaraPage').then((m) => ({ default: m.AtlasNusantaraPage }))
);
const MediaQuizPage = React.lazy(() =>
  import('./pages/MediaQuizPage').then((m) => ({ default: m.MediaQuizPage }))
);
const CreatorQuestionsPage = React.lazy(() =>
  import('./pages/CreatorQuestionsPage').then((m) => ({ default: m.CreatorQuestionsPage }))
);

const ROUTE_TO_PATH: Partial<Record<PageRoute, string>> = {
  home: '/',
  modes: '/modes',
  world: '/world',
  bookmarks: '/bookmarks',
  help: '/help',
  leaderboard: '/leaderboard',
  friends: '/friends',
  tournaments: '/tournaments',
  community: '/community',
  messages: '/messages',
  settings: '/settings',
  profile: '/profile',
  profile_settings: '/settings/profile',
  inbox: '/inbox',
  admin: '/admin',
  arcade: '/arcade',
  arcade_join: '/arcade/join',
  playroom: '/playroom',
  family: '/family',
  shop: '/shop',
  smart_review: '/review',
  nusantara: '/nusantara',
  media_quiz: '/media-quiz',
  creator: '/creator',
};

const RouteFallback: React.FC = () => (
  <div className="min-h-[40vh] flex flex-col items-center justify-center gap-3 text-center px-4">
    <div className="w-10 h-10 rounded-full border-4 border-[#2563EB] border-t-[#FACC15] animate-spin" />
    <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
      Memuat halaman HAH?!...
    </p>
  </div>
);

interface ActiveSession {
  key: number;
  mode: SoloPlayMode | 'world';
  categoryFilter: CategoryId | 'semua';
  difficultyFilter: Difficulty | 'semua';
  count: 5 | 10 | 15 | 20 | 30;
  untimed: boolean;
  questions: Question[];
  dailyKey?: string;
  worldConfig?: WorldSessionConfig;
}

const REMOTE_LEADERBOARD_MODES = new Set(['solo', 'daily', 'survival', 'trap']);

export default function App() {
  const isOnline = useOnlineStatus();
  const [route, setRoute] = useState<PageRoute>('home');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [localScores, setLocalScores] = useState<LocalScoreRow[]>(() => loadLocalLeaderboard());

  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [adminRole, setAdminRole] = useState<AdminRole>('user');
  const [isAdmin, setIsAdmin] = useState(false);
  const [extendedProfile, setExtendedProfile] = useState<ExtendedUserProfile | null>(null);
  const [activeEvent, setActiveEvent] = useState<AdminAbuseEvent | null>(null);
  const [incomingCall, setIncomingCall] = useState<VoiceCallRequest | null>(null);
  const [activeCallRoom, setActiveCallRoom] = useState<{ roomId: string; peerName: string } | null>(null);
  const [watchRoomId, setWatchRoomId] = useState<string>('');
  const [tvBroadcastId, setTvBroadcastId] = useState<string>('');
  const [familyRoomCode, setFamilyRoomCode] = useState<string>('');
  const [playroomRoomCode, setPlayroomRoomCode] = useState<string>('');
  const [playroomInitialGame, setPlayroomInitialGame] = useState<PlayroomGameId>('snake');
  const [playroomConnMode, setPlayroomConnMode] = useState<PlayroomConnectionMode>('online');
  const [playroomSpectate, setPlayroomSpectate] = useState(false);
  const [profileModalUid, setProfileModalUid] = useState<string | null>(null);
  const [dmTargetProfile, setDmTargetProfile] = useState<ExtendedUserProfile | null>(null);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [friendUids, setFriendUids] = useState<string[]>([]);
  const [authReady, setAuthReady] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const [remoteQuestions, setRemoteQuestions] = useState<Question[]>([]);
  const [remoteCountries, setRemoteCountries] = useState<WorldCountry[]>([]);
  const [remoteSettings, setRemoteSettings] = useState<RemoteAppSettings | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [dailyCustomIds, setDailyCustomIds] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [openingOpen, setOpeningOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [wallet, setWallet] = useState<CosmeticWallet>(() => loadCosmeticWallet());
  const [spinWheelOpen, setSpinWheelOpen] = useState(false);
  const [spinDoneToday, setSpinDoneToday] = useState(() => !canSpinToday(loadDailySpinState(), getTodayKey()));
  const prevUnreadRef = useRef<number>(0);
  const [smartReview, setSmartReview] = useState<SmartReviewState>(() => loadSmartReview());

  // Admin Control Center live state (locks, bans, mutes, titles)
  const [controlSettings, setControlSettings] = useState<AdminControlSettingsDoc>(
    DEFAULT_CONTROL_SETTINGS
  );
  const [userTitles, setUserTitles] = useState<Record<string, UserTitleDoc>>({});
  const [myBan, setMyBan] = useState<BannedUserDoc | null>(null);
  const [myMuted, setMyMuted] = useState(false);
  const handledKickTsRef = useRef<number>(Date.now());

  // Unified ecosystem state (Inbox, Public Profile, QR Join)
  const [inboxItems, setInboxItems] = useState<InboxItemDoc[]>([]);
  const [chatUnreadCount, setChatUnreadCount] = useState(0);
  const [publicProfileTarget, setPublicProfileTarget] = useState('');
  const [joinRoomCode, setJoinRoomCode] = useState('');
  const [joinMatchCode, setJoinMatchCode] = useState('');
  const [joinQrToken, setJoinQrToken] = useState('');

  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [lastSummary, setLastSummary] = useState<GameSessionSummary | null>(null);
  const [lastQuestions, setLastQuestions] = useState<Question[]>([]);
  const [lastWorldConfig, setLastWorldConfig] = useState<WorldSessionConfig | undefined>(undefined);
  const [challengeBannerScore, setChallengeBannerScore] = useState<number | null>(null);
  const [multiplayerMode, setMultiplayerMode] = useState<MultiplayerMode>('duel');
  const [inviteRoomCode, setInviteRoomCode] = useState<string>('');
  const signingInRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  useEffect(() => {
    if (!user) {
      prevUnreadRef.current = 0;
      return;
    }
    const totalUnread = countUnreadInbox(inboxItems, user.uid, chatUnreadCount);
    if (prevUnreadRef.current >= 0 && totalUnread > prevUnreadRef.current) {
      playNotifyChime(settings.soundEnabled);
    }
    prevUnreadRef.current = totalUnread;
  }, [inboxItems, chatUnreadCount, user, settings.soundEnabled]);

  const handleFriendshipsChanged = useCallback((acceptedUids: string[]) => {
    setFriendUids((prev) => {
      const prevKey = [...prev].sort().join('|');
      const nextKey = [...acceptedUids].sort().join('|');
      return prevKey === nextKey ? prev : acceptedUids;
    });
  }, []);

  // Apply theme, display prefs (Classic/Modern, TV Rapi, A11y), persist settings, and sync background music
  useEffect(() => {
    applyThemeToDom(settings.theme);
    applyDisplayPrefsToDom(settings);
    saveSettings(settings);
    setBackgroundMusic(
      settings.musicEnabled,
      settings.musicTrack ?? 'chill',
      settings.musicVolume ?? 65
    );
  }, [settings]);

  // Global Ctrl+K / Cmd+K quick search shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Live cloud wallet sync so admin coin grants & cross-device purchases reflect immediately
  useEffect(() => {
    if (!user?.uid) return;
    const unsub = subscribeMyWalletCoins(user.uid, (cloudCoins, data) => {
      setWallet((prev) => {
        const nextOwned = Array.isArray(data.ownedIds)
          ? Array.from(new Set([...prev.ownedIds, ...data.ownedIds]))
          : prev.ownedIds;
        const next: CosmeticWallet = {
          ...prev,
          coins: cloudCoins,
          ownedIds: nextOwned,
          equipped: data.equipped ? { ...prev.equipped, ...data.equipped } : prev.equipped,
          customBadge: data.customBadge !== undefined ? data.customBadge : prev.customBadge,
        };
        saveCosmeticWallet(next);
        return next;
      });
    });
    return unsub;
  }, [user?.uid]);

  // Always publish equipped cosmetics & custom badge to public_appearance/{uid} so other players see them everywhere
  const lastPublishedAppearanceKeyRef = useRef<string>('');
  useEffect(() => {
    if (!user?.uid || !user.emailVerified || !isOnline) return;
    const eq = wallet.equipped;
    const cb = wallet.customBadge;
    const key = [
      user.uid,
      eq?.frame || '',
      eq?.tv_theme || '',
      eq?.profile_theme || '',
      eq?.chat_badge || '',
      cb ? `${cb.text}|${cb.bgHex}|${cb.textHex}|${cb.animation || 'none'}` : '',
    ].join('|');
    if (lastPublishedAppearanceKeyRef.current === key) return;
    lastPublishedAppearanceKeyRef.current = key;
    void syncPublicAppearanceToCloud(user.uid, wallet);
  }, [user?.uid, user?.emailVerified, isOnline, wallet.equipped, wallet.customBadge]);

  const handleAwardCoins = useCallback(
    (coins: number, label?: string) => {
      if (coins <= 0) return;
      setWallet((prev) => {
        const next: CosmeticWallet = { ...prev, coins: prev.coins + Math.floor(coins) };
        saveCosmeticWallet(next);
        if (user?.uid) {
          void syncWalletToCloud(user.uid, next);
        }
        return next;
      });
      if (label) showToast(label);
    },
    [showToast, user?.uid]
  );

  // Combine offline local bank + remote Firestore active questions (deduped by id)
  const allQuestions = useMemo(() => {
    const map = new Map<string, Question>();
    for (const q of LOCAL_QUESTIONS) map.set(q.id, q);
    for (const q of remoteQuestions) {
      if (q.active === false) {
        map.delete(q.id);
      } else {
        map.set(q.id, q);
      }
    }
    return Array.from(map.values());
  }, [remoteQuestions]);

  // Combine local 195 sovereign states + admin Firestore overrides
  const allCountries = useMemo(() => {
    const map = new Map<string, WorldCountry>();
    for (const c of WORLD_COUNTRIES) map.set(c.iso.toLowerCase(), c);
    for (const c of remoteCountries) {
      map.set(c.iso.toLowerCase(), c);
    }
    return Array.from(map.values());
  }, [remoteCountries]);

  const loadRemotePublicData = useCallback(async () => {
    if (!navigator.onLine) return;
    const [qs, anns, daily, countriesData, appCfg] = await Promise.all([
      fetchRemoteActiveQuestions(),
      fetchActiveAnnouncements(),
      fetchDailyChallenge(getTodayKey()),
      fetchRemoteCountries(),
      fetchAppSettings(),
    ]);
    setRemoteQuestions(qs);
    setAnnouncements(anns);
    setDailyCustomIds(daily?.questionIds || []);
    setRemoteCountries(countriesData);
    setRemoteSettings(appCfg);
  }, []);

  // Initial Firebase connectivity check, auth listener, RBAC, extended profile & live events
  useEffect(() => {
    testConnection().catch(() => {});
    loadRemotePublicData().catch(() => {});

    const unsubEvents = subscribeActiveAdminEvents((events) => {
      const now = Date.now();
      const live =
        events.find((e) => e.status === 'active' && e.endTimeMs > now) ||
        events.find((e) => e.status === 'scheduled' && e.startTimeMs > now) ||
        null;
      setActiveEvent(live);
    });

    const unsubControls = subscribeAdminControls(setControlSettings);
    const unsubTitles = subscribeAllUserTitles(setUserTitles);

    let unsubCalls: (() => void) | null = null;
    let unsubBan: (() => void) | null = null;
    let unsubKick: (() => void) | null = null;
    let unsubInbox: (() => void) | null = null;
    let unsubConvs: (() => void) | null = null;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (unsubCalls) {
        unsubCalls();
        unsubCalls = null;
      }
      if (unsubBan) {
        unsubBan();
        unsubBan = null;
      }
      if (unsubKick) {
        unsubKick();
        unsubKick = null;
      }
      if (unsubInbox) {
        unsubInbox();
        unsubInbox = null;
      }
      if (unsubConvs) {
        unsubConvs();
        unsubConvs = null;
      }
      if (nextUser) {
        const role = await getUserAdminRole(nextUser.uid, nextUser.email, nextUser.emailVerified);
        setAdminRole(role);
        setIsAdmin(role !== 'user');

        unsubBan = subscribeMyBanStatus(nextUser.uid, setMyBan);
        unsubKick = subscribeMyKickSignal(nextUser.uid, (kick) => {
          if (kick && kick.kickedAtMs > handledKickTsRef.current) {
            handledKickTsRef.current = kick.kickedAtMs;
            setRoute('home');
            showToast(`Kamu dikeluarkan oleh admin: ${kick.reason}`);
          }
        });
        fetchMyMuteStatus(nextUser.uid)
          .then((m) => setMyMuted(Boolean(m)))
          .catch(() => setMyMuted(false));

        const existing = await fetchExtendedProfile(nextUser.uid);
        if (existing) {
          setExtendedProfile(existing);
          setOnlinePresence(nextUser.uid, true).catch(() => {});
        } else {
          const def = createDefaultExtendedProfile(
            nextUser.uid,
            nextUser.displayName || progress.displayName,
            progress.avatarId,
            progress.friendCode
          );
          setExtendedProfile(def);
          if (nextUser.emailVerified && navigator.onLine) {
            upsertExtendedProfile(def, true).catch(() => {});
          }
        }

        fetchBlockedUsers(nextUser.uid)
          .then((list) => setBlockedIds(list.map((b) => b.blockedUid)))
          .catch(() => {});
        fetchFriendships(nextUser.uid)
          .then((list) =>
            setFriendUids(
              list
                .filter((f) => f.status === 'accepted')
                .map((f) => (f.requesterUid === nextUser.uid ? f.recipientUid : f.requesterUid))
            )
          )
          .catch(() => {});

        unsubCalls = subscribeIncomingVoiceCalls(nextUser.uid, setIncomingCall);
        unsubInbox = subscribeMyInboxItems(nextUser.uid, setInboxItems);
        unsubConvs = subscribeMyConversations(nextUser.uid, (convs) => {
          const total = convs.reduce((sum, c) => sum + (c.unreadBy?.[nextUser.uid] || 0), 0);
          setChatUnreadCount(total);
        });
      } else {
        setAdminRole('user');
        setIsAdmin(false);
        setExtendedProfile(null);
        setIncomingCall(null);
        setBlockedIds([]);
        setFriendUids([]);
        setMyBan(null);
        setMyMuted(false);
        setInboxItems([]);
        setChatUnreadCount(0);
      }
      setAuthReady(true);
    });

    const handleBeforeUnload = () => {
      if (auth.currentUser) {
        setOnlinePresence(auth.currentUser.uid, false).catch(() => {});
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      unsubEvents();
      unsubControls();
      unsubTitles();
      if (unsubCalls) unsubCalls();
      if (unsubBan) unsubBan();
      if (unsubKick) unsubKick();
      if (unsubInbox) unsubInbox();
      if (unsubConvs) unsubConvs();
      unsub();
    };
  }, [loadRemotePublicData]);

  // Start Solo / Daily / Survival / Trap / Speed / Mix / Practice session
  const startGame = useCallback(
    (
      mode: SoloPlayMode,
      category: CategoryId | 'semua' = 'semua',
      difficulty: Difficulty | 'semua' = 'semua',
      options?: { count?: 5 | 10 | 15 | 20 | 30; untimed?: boolean; customQuestions?: Question[] }
    ) => {
      if (!isAdmin) {
        const lock = controlSettings.modes[mode];
        if (isLockBlocking(lock)) {
          showToast(
            lock.message?.trim() ||
              `Mode ${mode.toUpperCase()} sedang ${lock.status === 'closed' ? 'ditutup' : 'dalam pemeliharaan'} oleh admin.`
          );
          return;
        }
      }
      playClickSound(settings.soundEnabled);
      const todayKey = getTodayKey();
      const desiredCount =
        options?.count ??
        (mode === 'daily'
          ? ((Math.min(30, Math.max(5, remoteSettings?.defaultDailyCount || 7)) as 5 | 10 | 15 | 20 | 30))
          : mode === 'survival'
            ? 30
            : mode === 'mix'
              ? 15
              : 10);
      const untimed = options?.untimed ?? mode === 'practice';

      const built =
        options?.customQuestions && options.customQuestions.length > 0
          ? options.customQuestions
          : buildSessionQuestions({
              pool: allQuestions,
              mode,
              category,
              difficulty,
              count: desiredCount,
              dailyKey: todayKey,
              customDailyIds: dailyCustomIds,
              excludeIds: progress.recentQuestionIds.slice(-80),
            });

      if (mode !== 'daily') {
        const updatedRecent = Array.from(
          new Set([...progress.recentQuestionIds.slice(-80), ...built.map((q) => q.id)])
        ).slice(-120);
        const nextProgress = { ...progress, recentQuestionIds: updatedRecent };
        setProgress(nextProgress);
        saveProgress(nextProgress);
      }

      setActiveSession({
        key: Date.now(),
        mode,
        categoryFilter: category,
        difficultyFilter: difficulty,
        count: desiredCount,
        untimed,
        questions: built,
        dailyKey: mode === 'daily' ? todayKey : undefined,
      });
      setLastWorldConfig(undefined);
      setRoute('play');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [allQuestions, dailyCustomIds, progress, remoteSettings?.defaultDailyCount, settings.soundEnabled, isAdmin, controlSettings.modes, showToast]
  );

  // Start World Challenge session
  const startWorldGame = useCallback(
    (config: WorldSessionConfig) => {
      if (!isAdmin && isLockBlocking(controlSettings.modes.world)) {
        const lock = controlSettings.modes.world;
        showToast(
          lock.message?.trim() ||
            `World Challenge sedang ${lock.status === 'closed' ? 'ditutup' : 'dalam pemeliharaan'} oleh admin.`
        );
        return;
      }
      playClickSound(settings.soundEnabled);
      const built = buildWorldChallengeQuestions(allCountries, config);
      if (built.length === 0) {
        showToast('Belum cukup negara aktif untuk filter tersebut.');
        return;
      }
      setLastWorldConfig(config);
      setActiveSession({
        key: Date.now(),
        mode: 'world',
        categoryFilter: 'sejarah',
        difficultyFilter: config.difficulty,
        count: config.count,
        untimed: false,
        questions: built,
        worldConfig: config,
      });
      setRoute('play');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [allCountries, settings.soundEnabled, showToast, isAdmin, controlSettings.modes]
  );

  const openWatch = useCallback((roomId = '') => {
    const clean = roomId.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 16);
    setWatchRoomId(clean);
    setRoute('watch');
    const targetPath = clean ? `/watch/${clean}` : '/watch';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openFamily = useCallback((roomCode = '') => {
    const clean = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    setFamilyRoomCode(clean);
    setRoute('family');
    const targetPath = clean ? `/family/${clean}` : '/family';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openTv = useCallback((broadcastId = '') => {
    const clean = broadcastId.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 16);
    setTvBroadcastId(clean);
    setRoute('tv');
    const targetPath = clean ? `/tv/watch/${clean}` : '/tv';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openPlayroomTv = useCallback(
    (roomCode = '', gameId: PlayroomGameId = 'snake', mode: PlayroomConnectionMode = 'online') => {
      const clean = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
      setPlayroomRoomCode(clean);
      setPlayroomInitialGame(gameId);
      setPlayroomConnMode(mode);
      setRoute('playroom_tv');
      const targetPath = clean ? `/playroom/tv/${clean}` : '/playroom/tv';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    []
  );

  const openPlayroomController = useCallback((roomCode: string, spectate = false) => {
    const clean = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    setPlayroomRoomCode(clean);
    setPlayroomSpectate(spectate);
    setRoute('playroom_controller');
    const targetPath = `/playroom/controller/${clean}${spectate ? '?spectate=1' : ''}`;
    if (window.location.pathname + window.location.search !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const syncRouteFromLocation = useCallback(() => {
    const path = window.location.pathname;
    const params = new URLSearchParams(window.location.search);
    const prCtrlMatch = path.match(/^\/playroom\/controller\/([A-Za-z0-9]{4,10})$/i);
    if (prCtrlMatch) {
      setPlayroomRoomCode(prCtrlMatch[1].toUpperCase());
      setPlayroomSpectate(params.get('spectate') === '1');
      setRoute('playroom_controller');
      return true;
    }
    const prTvMatch = path.match(/^\/playroom\/tv\/([A-Za-z0-9]{4,10})$/i);
    if (prTvMatch) {
      setPlayroomRoomCode(prTvMatch[1].toUpperCase());
      setRoute('playroom_tv');
      return true;
    }
    if (/^\/playroom\/tv\/?$/i.test(path)) {
      setPlayroomRoomCode('');
      setRoute('playroom_tv');
      return true;
    }
    if (/^\/playroom\/?$/i.test(path)) {
      setRoute('playroom');
      return true;
    }
    const tvWatchMatch = path.match(/^\/tv\/watch\/([A-Za-z0-9_-]{4,16})$/i);
    if (tvWatchMatch) {
      setTvBroadcastId(tvWatchMatch[1].toUpperCase());
      setRoute('tv');
      return true;
    }
    if (/^\/tv\/?$/i.test(path)) {
      setTvBroadcastId('');
      setRoute('tv');
      return true;
    }
    if (/^\/inbox\/?$/i.test(path)) {
      setRoute('inbox');
      return true;
    }
    if (/^\/admin\/?$/i.test(path)) {
      setRoute('admin');
      return true;
    }
    if (/^\/settings\/profile\/?$/i.test(path)) {
      setRoute('profile_settings');
      return true;
    }
    const pubProfileMatch = path.match(/^\/profile\/([^/]{2,48})\/?$/i);
    if (pubProfileMatch) {
      setPublicProfileTarget(decodeURIComponent(pubProfileMatch[1]));
      setRoute('profile_public');
      return true;
    }
    if (/^\/arcade\/join\/?$/i.test(path)) {
      setJoinRoomCode((params.get('room') || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12));
      setJoinMatchCode((params.get('match') || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 16));
      setJoinQrToken((params.get('t') || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64));
      setRoute('arcade_join');
      return true;
    }
    if (/^\/arcade\/tv\/?$/i.test(path)) {
      setTvBroadcastId('');
      setRoute('tv');
      return true;
    }
    const arcRoomMatch = path.match(/^\/arcade\/(?:room|controller)\/([A-Za-z0-9]{4,10})$/i);
    if (arcRoomMatch) {
      setPlayroomRoomCode(arcRoomMatch[1].toUpperCase());
      setPlayroomSpectate(params.get('spectate') === '1');
      setRoute('playroom_controller');
      return true;
    }
    if (/^\/arcade\/?$/i.test(path)) {
      setRoute('arcade');
      return true;
    }
    const watchMatch = path.match(/^\/watch\/([A-Za-z0-9_-]{4,16})$/i);
    if (watchMatch) {
      setWatchRoomId(watchMatch[1].toUpperCase());
      setRoute('watch');
      return true;
    }
    if (/^\/watch\/?$/i.test(path)) {
      setWatchRoomId('');
      setRoute('watch');
      return true;
    }
    const famMatch = path.match(/^\/family\/([A-Za-z0-9]{4,8})$/i);
    if (famMatch) {
      setFamilyRoomCode(famMatch[1].toUpperCase().slice(0, 6));
      setRoute('family');
      return true;
    }
    if (/^\/family\/?$/i.test(path)) {
      setFamilyRoomCode('');
      setRoute('family');
      return true;
    }
    if (/^\/friends\/?$/i.test(path)) {
      setRoute('friends');
      return true;
    }
    if (/^\/tournaments\/?$/i.test(path)) {
      setRoute('tournaments');
      return true;
    }
    if (/^\/leaderboard\/?$/i.test(path)) {
      setRoute('leaderboard');
      return true;
    }
    if (/^\/community\/?$/i.test(path)) {
      setRoute('community');
      return true;
    }
    if (/^\/messages\/?$/i.test(path)) {
      setRoute('messages');
      return true;
    }
    if (/^\/settings\/?$/i.test(path)) {
      setRoute('settings');
      return true;
    }
    if (/^\/profile\/?$/i.test(path)) {
      setRoute('profile');
      return true;
    }
    if (/^\/world\/?$/i.test(path)) {
      setRoute('world');
      return true;
    }
    if (/^\/modes\/?$/i.test(path)) {
      setRoute('modes');
      return true;
    }
    if (/^\/bookmarks\/?$/i.test(path)) {
      setRoute('bookmarks');
      return true;
    }
    if (/^\/help\/?$/i.test(path)) {
      setRoute('help');
      return true;
    }
    if (/^\/shop\/?$/i.test(path)) {
      setRoute('shop');
      return true;
    }
    if (/^\/review\/?$/i.test(path)) {
      setRoute('smart_review');
      return true;
    }
    if (/^\/nusantara\/?$/i.test(path)) {
      setRoute('nusantara');
      return true;
    }
    if (/^\/media-quiz\/?$/i.test(path)) {
      setRoute('media_quiz');
      return true;
    }
    if (/^\/creator\/?$/i.test(path)) {
      setRoute('creator');
      return true;
    }
    const mpMatch = path.match(/^\/multiplayer(?:\/(duel|party))?\/?$/i);
    if (mpMatch) {
      const modeParam = (mpMatch[1] || params.get('mode') || '').toLowerCase();
      setMultiplayerMode(modeParam === 'party' ? 'party' : 'duel');
      const roomParam = params.get('room');
      if (roomParam) {
        const cleanCode = roomParam.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
        if (cleanCode.length >= 4) setInviteRoomCode(cleanCode);
      }
      setRoute('multiplayer');
      return true;
    }
    const watchParam = params.get('watch');
    if (watchParam) {
      const clean = watchParam.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 16);
      if (clean.length >= 4) {
        setWatchRoomId(clean);
        setRoute('watch');
        return true;
      }
    }
    const profileParam = params.get('profile');
    if (profileParam && profileParam.length >= 6) {
      setProfileModalUid(profileParam);
    }
    return false;
  }, []);

  const autostartDoneRef = useRef(false);
  useEffect(() => {
    if (autostartDoneRef.current) return;
    autostartDoneRef.current = true;
    if (syncRouteFromLocation()) return;

    const params = new URLSearchParams(window.location.search);
    const challengeVal = Number(params.get('challenge'));
    if (Number.isFinite(challengeVal) && challengeVal > 0 && challengeVal <= 50000) {
      setChallengeBannerScore(Math.floor(challengeVal));
    }
    const roomParam = params.get('room');
    if (roomParam) {
      const cleanCode = roomParam.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (cleanCode.length >= 4) {
        const modeParam = params.get('mode');
        setMultiplayerMode(modeParam === 'party' ? 'party' : 'duel');
        setInviteRoomCode(cleanCode);
        setRoute('multiplayer');
        return;
      }
    }
    if (params.get('intro') === '1') {
      setOpeningOpen(true);
      return;
    }
    if (params.get('autostart') === '1') {
      startGame('solo', 'semua', 'semua');
      return;
    }
    try {
      if (getAutoplayIntroPreference() && !window.sessionStorage.getItem('hah_intro_shown')) {
        window.sessionStorage.setItem('hah_intro_shown', '1');
        setOpeningOpen(true);
      }
    } catch {
      // ignore sessionStorage errors
    }
  }, [startGame, syncRouteFromLocation]);

  useEffect(() => {
    const onPopState = () => {
      if (!syncRouteFromLocation() && route !== 'play' && route !== 'results') {
        setRoute('home');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [syncRouteFromLocation, route]);

  // Sync queued offline leaderboard entries whenever online & signed in
  const flushPendingSync = useCallback(async () => {
    if (!auth.currentUser || !auth.currentUser.emailVerified || !navigator.onLine) return;
    if (progress.pendingSyncEntries.length === 0) return;

    setSyncing(true);
    const remaining: PlayerProgress['pendingSyncEntries'] = [];
    let syncedCount = 0;

    for (const item of progress.pendingSyncEntries) {
      try {
        await submitLeaderboardEntry({
          displayName: progress.displayName,
          avatarId: progress.avatarId,
          mode: item.mode,
          score: item.score,
          correctCount: item.correctCount,
          totalQuestions: item.totalQuestions,
          maxCombo: item.maxCombo,
          durationSec: item.durationSec,
          dailyKey: item.dailyKey,
        });
        await submitBestRecordsForQuizRun({
          mode: item.mode,
          categoryFilter: 'semua',
          score: item.score,
          correctCount: item.correctCount,
          totalQuestions: item.totalQuestions,
          maxCombo: item.maxCombo,
          durationSec: item.durationSec,
          username: progress.displayName,
          avatarId: progress.avatarId,
          dailyKey: item.dailyKey,
          sourceMatchId: item.id,
        }).catch(() => {});
        syncedCount += 1;
      } catch {
        remaining.push(item);
      }
    }

    if (syncedCount > 0) {
      const updated: PlayerProgress = {
        ...progress,
        pendingSyncEntries: remaining,
      };
      setProgress(updated);
      saveProgress(updated);
      await syncUserAccountDocs(updated).catch(() => {});
      showToast(`${syncedCount} skor offline berhasil disinkronkan!`);
    }
    setSyncing(false);
  }, [progress, showToast]);

  useEffect(() => {
    if (authReady && user && isOnline && progress.pendingSyncEntries.length > 0) {
      flushPendingSync().catch(() => {});
    }
  }, [authReady, user, isOnline]);

  useEffect(() => {
    if (authReady && user && user.emailVerified && isOnline && !signingInRef.current) {
      syncUserAccountDocs(progress).catch(() => {});
    }
  }, [authReady, user]);

  const handleSignIn = async () => {
    signingInRef.current = true;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user) {
        const nextName =
          progress.displayName === 'Pemain Tamu' && cred.user.displayName
            ? cred.user.displayName.slice(0, 32)
            : progress.displayName;
        const nextProgress = { ...progress, displayName: nextName };
        setProgress(nextProgress);
        saveProgress(nextProgress);
        if (cred.user.emailVerified && navigator.onLine) {
          await syncUserAccountDocs(nextProgress).catch(() => {});
        }
        showToast(`Selamat datang, ${nextName}!`);
      }
    } catch {
      showToast('Gagal masuk dengan Google. Coba lagi ya.');
    } finally {
      signingInRef.current = false;
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      showToast('Berhasil keluar. Kamu tetap bisa main di Mode Tamu.');
    } catch {
      showToast('Gagal keluar akun.');
    }
  };

  const handleToggleBookmark = useCallback((questionId: string) => {
    setProgress((prev) => {
      const exists = prev.bookmarkedIds.includes(questionId);
      const nextIds = exists
        ? prev.bookmarkedIds.filter((id) => id !== questionId)
        : [questionId, ...prev.bookmarkedIds].slice(0, 200);
      const updated = { ...prev, bookmarkedIds: nextIds };
      saveProgress(updated);
      return updated;
    });
  }, []);

  const handleCompleteSession = useCallback(
    async (answers: AnswerResult[], durationSec: number) => {
      if (!activeSession) return;

      const isEventLive = Boolean(activeEvent && activeEvent.status === 'active' && activeEvent.endTimeMs > Date.now());
      const scoreMultiplier = isEventLive && activeEvent?.effects.includes('double_score') ? 2 : 1;
      const xpMultiplier = isEventLive && activeEvent?.effects.includes('double_xp') ? 2 : 1;

      const baseScore = answers.reduce((sum, a) => sum + a.totalPoints, 0);
      const score = baseScore * scoreMultiplier;
      const correctCount = answers.filter((a) => a.isCorrect).length;
      const totalQuestions = answers.length || activeSession.questions.length;
      const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
      const maxCombo = answers.reduce((m, a) => Math.max(m, a.comboAfter), 0);
      const totalSpeedBonus = answers.reduce((s, a) => s + a.speedBonus, 0);
      const totalComboBonus = answers.reduce((s, a) => s + a.comboBonus, 0);
      const xpEarned =
        calculateXpEarned({
          mode: activeSession.mode,
          score,
          correctCount,
          totalQuestions,
        }) * xpMultiplier;

      const prevBest = progress.bestByMode[activeSession.mode] ?? 0;
      const isNewBest = score > prevBest;
      const todayKey = getTodayKey();
      const yesterdayKey = getYesterdayKey();

      const catSet = new Set<CategoryId>(progress.categoriesPlayed);
      answers.forEach((a) => catSet.add(a.category));
      const updatedCategoriesPlayed = Array.from(catSet);
      const updatedGamesPlayed = progress.gamesPlayed + 1;

      const newlyUnlockedAchievements = evaluateNewAchievements({
        progress,
        mode: activeSession.mode,
        score,
        correctCount,
        totalQuestions,
        maxCombo,
        updatedCategoriesPlayed,
        updatedGamesPlayed,
      });

      let nextDailyStreak = progress.dailyStreak;
      let nextLastDailyKey = progress.lastDailyKey;
      let nextLastDailyScore = progress.lastDailyScore;
      let nextDailyHistory = progress.dailyHistory;
      if (activeSession.mode === 'daily') {
        if (progress.lastDailyKey === yesterdayKey) {
          nextDailyStreak = progress.dailyStreak + 1;
        } else if (progress.lastDailyKey !== todayKey) {
          nextDailyStreak = 1;
        }
        nextLastDailyKey = todayKey;
        nextLastDailyScore = score;
        nextDailyHistory = [
          { dateKey: todayKey, score, correctCount, totalQuestions },
          ...progress.dailyHistory.filter((d) => d.dateKey !== todayKey),
        ].slice(0, 30);
      }

      const summaryId = `run-${Date.now()}`;
      const playedAt = new Date().toISOString();

      const summary: GameSessionSummary = {
        id: summaryId,
        mode: activeSession.mode,
        categoryFilter: activeSession.categoryFilter,
        difficultyFilter: activeSession.difficultyFilter,
        score,
        correctCount,
        totalQuestions,
        accuracy,
        maxCombo,
        totalSpeedBonus,
        totalComboBonus,
        xpEarned,
        durationSec,
        isNewBest,
        playedAt,
        dailyKey: activeSession.dailyKey,
        worldRegion: activeSession.worldConfig?.region,
        worldKind: activeSession.worldConfig?.kind,
        answers,
        newlyUnlockedAchievements,
      };

      const isGlobalMode = REMOTE_LEADERBOARD_MODES.has(activeSession.mode);
      let shouldQueueSync = false;

      if (isGlobalMode) {
        const remoteMode = activeSession.mode as 'solo' | 'daily' | 'survival' | 'trap';
        shouldQueueSync = true;
        if (auth.currentUser && auth.currentUser.emailVerified && navigator.onLine) {
          try {
            await submitLeaderboardEntry({
              displayName: progress.displayName,
              avatarId: progress.avatarId,
              mode: remoteMode,
              score,
              correctCount,
              totalQuestions,
              maxCombo,
              durationSec,
              dailyKey: activeSession.dailyKey,
            });
            shouldQueueSync = false;
          } catch {
            shouldQueueSync = true;
          }
        }
      }

      // Authoritative ONE-ACCOUNT-ONE-BEST-RECORD update for ALL 7 modes (incl. world, speed, mix)
      if (
        activeSession.mode !== 'practice' &&
        auth.currentUser &&
        auth.currentUser.emailVerified &&
        navigator.onLine
      ) {
        submitBestRecordsForQuizRun({
          mode: activeSession.mode as 'solo' | 'daily' | 'survival' | 'trap' | 'speed' | 'mix' | 'world',
          categoryFilter: activeSession.categoryFilter,
          score,
          correctCount,
          totalQuestions,
          maxCombo,
          durationSec,
          username: progress.displayName,
          avatarId: progress.avatarId,
          dailyKey: activeSession.dailyKey,
          sourceMatchId: summaryId,
        }).catch(() => {});
      }

      const pendingItem = isGlobalMode
        ? {
            id: summaryId,
            mode: activeSession.mode as 'solo' | 'daily' | 'survival' | 'trap',
            score,
            correctCount,
            totalQuestions,
            maxCombo,
            durationSec,
            dailyKey: activeSession.dailyKey,
            createdAtIso: playedAt,
          }
        : null;

      const nextProgress: PlayerProgress = {
        ...progress,
        xp: progress.xp + xpEarned,
        bestScore: Math.max(progress.bestScore, score),
        bestByMode: {
          ...progress.bestByMode,
          [activeSession.mode]: Math.max(prevBest, score),
        },
        gamesPlayed: updatedGamesPlayed,
        totalCorrect: progress.totalCorrect + correctCount,
        totalAnswered: progress.totalAnswered + totalQuestions,
        bestCombo: Math.max(progress.bestCombo, maxCombo),
        dailyStreak: nextDailyStreak,
        lastDailyKey: nextLastDailyKey,
        lastDailyScore: nextLastDailyScore,
        dailyHistory: nextDailyHistory,
        unlockedAchievements: Array.from(
          new Set([...progress.unlockedAchievements, ...newlyUnlockedAchievements])
        ),
        categoriesPlayed: updatedCategoriesPlayed,
        history: [
          {
            id: summaryId,
            mode: activeSession.mode,
            score,
            correctCount,
            totalQuestions,
            maxCombo,
            playedAt,
            category: activeSession.categoryFilter,
          },
          ...progress.history,
        ].slice(0, 40),
        pendingSyncEntries:
          shouldQueueSync && pendingItem
            ? [pendingItem, ...progress.pendingSyncEntries].slice(0, 20)
            : progress.pendingSyncEntries,
      };

      setProgress(nextProgress);
      saveProgress(nextProgress);

      const nextLocal = addLocalLeaderboardRow({
        id: summaryId,
        displayName: progress.displayName,
        avatarId: progress.avatarId,
        mode: activeSession.mode,
        score,
        correctCount,
        totalQuestions,
        maxCombo,
        durationSec,
        dailyKey: activeSession.dailyKey,
        playedAt,
      });
      setLocalScores(nextLocal);

      if (auth.currentUser && auth.currentUser.emailVerified && navigator.onLine) {
        syncUserAccountDocs(nextProgress).catch(() => {});
      }

      // Record wrong answers for Smart Review & award cosmetic coins purely from gameplay
      setSmartReview((prev) => {
        const next = applyAnswersToSmartReview(prev, answers);
        saveSmartReview(next);
        return next;
      });
      const earnedCoins = calculateCoinsEarned(correctCount, totalQuestions, isNewBest);
      setWallet((prev) => {
        const next = { ...prev, coins: prev.coins + earnedCoins };
        saveCosmeticWallet(next);
        return next;
      });

      playFinishSound(settings.soundEnabled, isNewBest);
      setLastQuestions(activeSession.questions);
      setLastSummary(summary);
      setRoute('results');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [activeSession, progress, settings.soundEnabled, activeEvent]
  );

  const handleUpdateProfile = (displayName: string, avatarId: string) => {
    const updated: PlayerProgress = {
      ...progress,
      displayName,
      avatarId,
    };
    setProgress(updated);
    saveProgress(updated);
    if (auth.currentUser && auth.currentUser.emailVerified && navigator.onLine) {
      syncUserAccountDocs(updated).catch(() => {});
    }
    showToast('Profil berhasil diperbarui.');
  };

  const handleResetProgress = () => {
    const fresh = clearProgress();
    setProgress(fresh);
    setLocalScores([]);
    showToast('Data lokal berhasil direset.');
  };

  const handleOpenMultiplayer = (mode: MultiplayerMode) => {
    playClickSound(settings.soundEnabled);
    setMultiplayerMode(mode);
    setRoute('multiplayer');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleAwardMultiplayerXp = useCallback(
    (xp: number, scoreCandidate: number, correctCount: number, maxCombo: number) => {
      setProgress((prev) => {
        const updated: PlayerProgress = {
          ...prev,
          xp: prev.xp + Math.max(0, xp),
          bestScore: Math.max(prev.bestScore, scoreCandidate),
          gamesPlayed: prev.gamesPlayed + 1,
          totalCorrect: prev.totalCorrect + Math.max(0, correctCount),
          bestCombo: Math.max(prev.bestCombo, maxCombo),
        };
        saveProgress(updated);
        if (auth.currentUser && auth.currentUser.emailVerified && navigator.onLine) {
          syncUserAccountDocs(updated).catch(() => {});
        }
        return updated;
      });
    },
    []
  );

  const handleCloseTutorial = () => {
    setTutorialOpen(false);
    if (!progress.tutorialSeen) {
      const updated = { ...progress, tutorialSeen: true };
      setProgress(updated);
      saveProgress(updated);
    }
  };

  const handleNavigate = (nextRoute: PageRoute) => {
    playClickSound(settings.soundEnabled);
    if (nextRoute === 'tv') {
      openTv('');
      return;
    }
    if (nextRoute === 'multiplayer') {
      const targetPath = multiplayerMode === 'party' ? '/multiplayer/party' : '/multiplayer/duel';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    } else {
      const targetPath = ROUTE_TO_PATH[nextRoute];
      if (targetPath && window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      } else if (!targetPath && window.location.pathname !== '/') {
        window.history.pushState({}, '', '/');
      }
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleStartPrivateCall = useCallback(
    async (otherUid: string, otherName: string, otherAvatar: string) => {
      if (!user) {
        showToast('Masuk dulu untuk memulai panggilan suara.');
        return;
      }
      const pairRoomId = `private_${[user.uid, otherUid].sort().join('_').slice(0, 32)}`;
      try {
        await sendVoiceCallRequest({
          callerName: progress.displayName,
          callerAvatar: progress.avatarId,
          calleeUid: otherUid,
          calleeName: otherName,
          roomId: pairRoomId,
        });
        setActiveCallRoom({ roomId: pairRoomId, peerName: otherName });
        showToast(`Memanggil ${otherName}...`);
      } catch {
        showToast('Gagal memulai panggilan suara.');
      }
    },
    [user, progress.displayName, progress.avatarId, showToast]
  );

  const handleAcceptIncomingCall = async (call: VoiceCallRequest) => {
    await updateVoiceCallStatus(call.id, 'accepted').catch(() => {});
    setIncomingCall(null);
    setActiveCallRoom({ roomId: call.roomId, peerName: call.callerName });
  };

  const handleDeclineIncomingCall = async (call: VoiceCallRequest) => {
    await updateVoiceCallStatus(call.id, 'declined').catch(() => {});
    setIncomingCall(null);
  };

  const handleBlockIncomingCaller = async (call: VoiceCallRequest) => {
    if (user) {
      await blockUser(user.uid, call.callerUid, call.callerName).catch(() => {});
      setBlockedIds((prev) => (prev.includes(call.callerUid) ? prev : [...prev, call.callerUid]));
    }
    await updateVoiceCallStatus(call.id, 'declined').catch(() => {});
    setIncomingCall(null);
    showToast(`${call.callerName} diblokir.`);
  };

  const handleReplay = () => {
    if (!lastSummary) return;
    if (lastSummary.mode === 'world' && lastWorldConfig) {
      startWorldGame(lastWorldConfig);
      return;
    }
    if (lastSummary.mode === 'world') {
      setRoute('world');
      return;
    }
    startGame(lastSummary.mode, lastSummary.categoryFilter, lastSummary.difficultyFilter, {
      count: (Math.min(30, Math.max(5, lastSummary.totalQuestions)) as 5 | 10 | 15 | 20 | 30) || 10,
      untimed: lastSummary.mode === 'practice',
    });
  };

  const websiteLockedForUser = !isAdmin && controlSettings.website.status === 'maintenance';
  const activeBanForUser = !isAdmin && isBanCurrentlyActive(myBan);
  const currentPageLock =
    !isAdmin && route !== 'home' && route !== 'admin' && route !== 'settings'
      ? controlSettings.pages[route]
      : undefined;
  const pageLocked = isLockBlocking(currentPageLock);

  if (activeBanForUser && myBan) {
    return (
      <div className="min-h-screen bg-[#0B1120] text-white flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-3xl bg-slate-900 border-2 border-rose-500 p-8 text-center space-y-4">
          <p className="text-xs font-extrabold uppercase tracking-widest text-rose-400">
            Akun Dibatasi
          </p>
          <h1 className="font-display font-extrabold text-2xl">Akun Kamu Sedang Di-Ban</h1>
          <p className="text-sm text-slate-300">
            Alasan: <strong>{myBan.reason}</strong>
          </p>
          <p className="text-xs text-slate-400">
            {myBan.permanent
              ? 'Durasi: Permanen'
              : `Berakhir pada: ${new Date(myBan.expiresAtMs).toLocaleString('id-ID')}`}
          </p>
          <button
            type="button"
            onClick={() => signOut(auth).catch(() => {})}
            className="w-full rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm py-3 cursor-pointer"
          >
            Keluar Akun
          </button>
        </div>
      </div>
    );
  }

  return (
    <UserTitlesProvider value={userTitles}>
    <MotionConfig reducedMotion={settings.animationsEnabled ? 'user' : 'always'}>
      {websiteLockedForUser && route !== 'admin' ? (
        <div className="min-h-screen bg-[#0B1120] text-white flex items-center justify-center p-6">
          <div className="w-full max-w-lg rounded-3xl bg-slate-900 border-2 border-[#FACC15] p-8 text-center space-y-4 shadow-2xl">
            <p className="font-display font-extrabold text-4xl text-[#FACC15]">HAH?!</p>
            <h1 className="font-display font-extrabold text-2xl">Website Sedang Maintenance</h1>
            <p className="text-sm text-slate-300">
              {controlSettings.website.message ||
                'Kami sedang melakukan pembaruan agar permainan makin seru. Silakan kembali sebentar lagi!'}
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-2">
              {!user && (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="rounded-xl bg-[#2563EB] text-white text-xs font-bold px-4 py-2.5 cursor-pointer"
                >
                  Login Admin
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
      <AppShell
        route={route}
        onNavigate={handleNavigate}
        theme={settings.theme}
        onToggleTheme={() =>
          setSettings((prev) => ({
            ...prev,
            theme: prev.theme === 'dark' ? 'light' : 'dark',
          }))
        }
        soundEnabled={settings.soundEnabled}
        onToggleSound={() =>
          setSettings((prev) => ({
            ...prev,
            soundEnabled: !prev.soundEnabled,
          }))
        }
        unreadInboxCount={user ? countUnreadInbox(inboxItems, user.uid, chatUnreadCount) : 0}
        onOpenSearch={() => setSearchOpen(true)}
        tvLayout={Boolean(settings.tvLayout)}
        onToggleTvLayout={() =>
          setSettings((prev) => ({ ...prev, tvLayout: !prev.tvLayout }))
        }
      >
        {remoteSettings?.maintenanceMode && route !== 'admin' && (
          <div className="mb-6 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border-2 border-amber-500 p-4 text-sm font-semibold text-amber-900 dark:text-amber-200">
            Aplikasi sedang dalam mode pemeliharaan singkat. Mode offline tetap bisa dimainkan sementara fitur online diperbarui.
          </div>
        )}

        {pageLocked && currentPageLock && (
          <div className="mb-6 rounded-3xl bg-white dark:bg-slate-900 border-2 border-amber-500 p-8 text-center space-y-4">
            <h2 className="font-display font-extrabold text-2xl">
              Halaman Ini Sedang {currentPageLock.status === 'closed' ? 'Ditutup' : 'Maintenance'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
              {currentPageLock.message ||
                'Admin sedang menonaktifkan atau memperbarui halaman ini sementara waktu.'}
            </p>
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="rounded-xl bg-[#2563EB] text-white text-sm font-bold px-5 py-2.5 cursor-pointer"
            >
              Kembali ke Beranda
            </button>
          </div>
        )}

        <React.Suspense fallback={<RouteFallback />}>
        {route === 'home' && (
          <HomePage
            progress={progress}
            totalQuestionCount={allQuestions.length}
            announcements={announcements}
            remoteSettings={remoteSettings}
            activeEvent={activeEvent}
            onStartGame={(m, c, d) => startGame(m, c || 'semua', d || 'semua')}
            onNavigate={handleNavigate}
            onOpenTutorial={() => setTutorialOpen(true)}
            onOpenIntro={() => setOpeningOpen(true)}
            challengeBannerScore={challengeBannerScore}
            user={user}
            canSpinDaily={!spinDoneToday}
            onOpenSpinWheel={() => setSpinWheelOpen(true)}
            onQuickInviteFriend={() => handleNavigate('friends')}
          />
        )}

        {route === 'modes' && !pageLocked && (
          <ModesPage
            progress={progress}
            isOnline={isOnline}
            totalQuestionCount={allQuestions.length}
            onStartGame={(m, c, d, opts) => startGame(m, c, d, opts)}
            onOpenWorld={() => handleNavigate('world')}
            onOpenMultiplayer={handleOpenMultiplayer}
            onOpenFamily={() => openFamily('')}
            onOpenWatch={() => openWatch('')}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'world' && !pageLocked && (
          <WorldChallengePage
            countries={allCountries}
            bestWorldScore={progress.bestByMode.world ?? 0}
            onStartWorld={startWorldGame}
            onBack={() => handleNavigate('modes')}
          />
        )}

        {route === 'bookmarks' && !pageLocked && (
          <BookmarksPage
            allQuestions={allQuestions}
            bookmarkedIds={progress.bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onPracticeQuestions={(qs) =>
              startGame('practice', 'semua', 'semua', {
                count: Math.min(30, Math.max(5, qs.length)) as 5 | 10 | 15 | 20 | 30,
                untimed: true,
                customQuestions: qs,
              })
            }
          />
        )}

        {route === 'help' && (
          <HelpFeedbackPage
            isSignedIn={Boolean(user)}
            onRequestSignIn={handleSignIn}
            onOpenTutorial={() => setTutorialOpen(true)}
          />
        )}

        {route === 'multiplayer' && !pageLocked && (
          <MultiplayerPage
            user={user}
            progress={progress}
            allQuestions={allQuestions}
            isOnline={isOnline}
            soundEnabled={settings.soundEnabled}
            initialMode={multiplayerMode}
            initialRoomCode={inviteRoomCode}
            onToggleSound={() =>
              setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
            }
            onSignIn={handleSignIn}
            onAwardXp={handleAwardMultiplayerXp}
            onBackToModes={() => handleNavigate('modes')}
            onOpenWatch={openWatch}
          />
        )}

        {route === 'community' && !pageLocked && (
          <CommunityPage
            user={user}
            progress={progress}
            adminRole={adminRole}
            isOnline={isOnline}
            onSignIn={handleSignIn}
            onJoinRoomCode={(code) => {
              setInviteRoomCode(code);
              setMultiplayerMode('party');
              handleNavigate('multiplayer');
            }}
            onViewProfile={(uid) => setProfileModalUid(uid)}
            onOpenMessages={() => handleNavigate('messages')}
          />
        )}

        {route === 'messages' && !pageLocked && (
          <MessagesPage
            user={user}
            progress={progress}
            myExtendedProfile={extendedProfile}
            initialTargetProfile={dmTargetProfile}
            onSignIn={handleSignIn}
            onStartVoiceCall={handleStartPrivateCall}
            onViewProfile={(uid) => setProfileModalUid(uid)}
            onProfileUpdated={setExtendedProfile}
          />
        )}

        {route === 'tournaments' && !pageLocked && (
          <TournamentsPage
            user={user}
            progress={progress}
            onSignIn={handleSignIn}
            onJoinRoomCode={(code) => {
              setInviteRoomCode(code);
              setMultiplayerMode('duel');
              handleNavigate('multiplayer');
            }}
          />
        )}

        {route === 'watch' && !pageLocked && (
          <WatchBroadcastPage
            roomId={watchRoomId}
            allQuestions={allQuestions}
            soundEnabled={settings.soundEnabled}
            onSelectCode={(code) => {
              setWatchRoomId(code);
              window.history.replaceState({}, '', `/watch/${code}`);
            }}
            onExit={() => handleNavigate('home')}
          />
        )}

        {route === 'family' && !pageLocked && (
          <FamilyModePage
            allQuestions={allQuestions}
            progress={progress}
            soundEnabled={settings.soundEnabled}
            userUid={user?.uid || ''}
            initialRoomCode={familyRoomCode}
            onExit={() => handleNavigate('modes')}
            onOpenWatch={openWatch}
          />
        )}

        {route === 'arcade' && !pageLocked && (
          <ArcadeHubPage
            user={user}
            displayName={progress.displayName}
            avatarId={progress.avatarId}
            isOnline={isOnline}
            isMuted={myMuted}
            arcadeGameLocks={isAdmin ? undefined : controlSettings.arcadeGames}
            onSignIn={handleSignIn}
            onOpenTv={(id) => openTv(id || '')}
            onOpenTournaments={() => handleNavigate('tournaments')}
            onOpenPlayroom={(gId) =>
              openPlayroomTv('', (gId as PlayroomGameId) || 'snake', 'online')
            }
            onOpenFamily={() => openFamily('')}
            onOpenJoinPage={(code) => {
              const clean = (code || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12);
              setJoinRoomCode(clean);
              setJoinMatchCode('');
              setJoinQrToken('');
              setRoute('arcade_join');
              window.history.pushState({}, '', clean ? `/arcade/join?room=${clean}` : '/arcade/join');
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
            onOpenDailyQuiz={() => startGame('daily', 'semua', 'semua')}
            onShowToast={showToast}
          />
        )}

        {route === 'arcade_join' && (
          <ArcadeJoinPage
            roomCode={joinRoomCode}
            matchCode={joinMatchCode}
            qrToken={joinQrToken}
            onJoinPlayroom={(code) => openPlayroomController(code, false)}
            onJoinArcadeMatch={(code) => {
              setInviteRoomCode(code);
              setMultiplayerMode('duel');
              handleNavigate('multiplayer');
            }}
            onBack={() => handleNavigate('arcade')}
          />
        )}

        {route === 'inbox' && (
          <InboxPage
            user={user}
            progress={progress}
            items={inboxItems}
            onSignIn={handleSignIn}
            onOpenMessages={() => handleNavigate('messages')}
            onJoinInvite={(targetCode, targetRoute, inviteKind) => {
              const dest = resolveInviteDestination({ inviteKind, targetCode, targetRoute });
              if (dest.dest === 'playroom_controller') {
                openPlayroomController(dest.code, false);
                return;
              }
              if (dest.dest === 'family') {
                openFamily(dest.code);
                return;
              }
              if (dest.dest === 'tournaments') {
                handleNavigate('tournaments');
                return;
              }
              if (dest.dest === 'arcade_join') {
                setJoinRoomCode(dest.code);
                setJoinMatchCode('');
                setJoinQrToken('');
                setRoute('arcade_join');
                window.history.pushState(
                  {},
                  '',
                  dest.code ? `/arcade/join?room=${dest.code}` : '/arcade/join'
                );
                window.scrollTo({ top: 0, behavior: 'auto' });
                return;
              }
              if (dest.dest === 'multiplayer') {
                setInviteRoomCode(dest.code);
                setMultiplayerMode(dest.mode);
                handleNavigate('multiplayer');
                return;
              }
              handleNavigate('arcade');
            }}
            onShowToast={showToast}
          />
        )}

        {route === 'profile_settings' && (
          <ProfileSettingsPage
            user={user}
            progress={progress}
            extendedProfile={extendedProfile}
            onUpdatedProfile={setExtendedProfile}
            onUpdateBasicProfile={handleUpdateProfile}
            onBack={() => handleNavigate('profile')}
            onViewPublicProfile={(username) => {
              setPublicProfileTarget(username);
              setRoute('profile_public');
              window.history.pushState({}, '', `/profile/${encodeURIComponent(username)}`);
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
            onShowToast={showToast}
          />
        )}

        {route === 'profile_public' && (
          <PublicProfilePage
            usernameOrUid={publicProfileTarget}
            myUid={user?.uid || ''}
            friendUids={friendUids}
            onBack={() => handleNavigate('friends')}
            onAddFriend={async (target) => {
              if (!user) {
                showToast('Masuk dulu untuk menambah teman.');
                return;
              }
              try {
                const status = await sendFriendRequest(
                  { uid: user.uid, displayName: progress.displayName, avatarId: progress.avatarId },
                  {
                    uid: target.uid,
                    displayName: target.displayName,
                    avatarId: target.avatarId,
                    friendCode: target.friendCode || '000000',
                    level: target.level,
                    xp: target.xp,
                    bestScore: target.bestScore || 0,
                    gamesPlayed: target.gamesPlayed || 0,
                    totalCorrect: target.totalCorrect || 0,
                    bestCombo: target.bestCombo || 0,
                    dailyStreak: target.dailyStreak || 0,
                    unlockedAchievements: target.unlockedAchievements || [],
                  }
                );
                if (status === 'sent') showToast(`Permintaan teman dikirim ke ${target.displayName}.`);
                else if (status === 'already_friends') showToast(`Kamu sudah berteman dengan ${target.displayName}.`);
                else showToast('Permintaan pertemanan sudah diproses.');
              } catch {
                showToast('Gagal mengirim permintaan teman.');
              }
            }}
            onOpenMessage={(target) => {
              setDmTargetProfile(target);
              handleNavigate('messages');
            }}
            onChallengeDuel={async (target) => {
              if (!user) {
                showToast('Masuk dulu untuk menantang duel.');
                return;
              }
              try {
                const duelCode = Math.random().toString(36).slice(2, 8).toUpperCase();
                await sendGameInviteInbox({
                  recipientUid: target.uid,
                  senderName: progress.displayName,
                  inviteKind: 'duel',
                  title: `Tantangan Duel dari ${progress.displayName}!`,
                  body: `Ayo duel HAH?! sekarang. Gunakan kode room ${duelCode}.`,
                  targetCode: duelCode,
                  targetRoute: '/arcade',
                });
                setInviteRoomCode(duelCode);
                setMultiplayerMode('duel');
                handleNavigate('multiplayer');
                showToast(`Undangan duel dikirim ke Inbox ${target.displayName}!`);
              } catch {
                setMultiplayerMode('duel');
                handleNavigate('multiplayer');
              }
            }}
            onShowToast={showToast}
          />
        )}

        {route === 'tv' && !pageLocked && (
          <ArcadeTvPage
            broadcastId={tvBroadcastId}
            viewerName={progress.displayName}
            onSelectBroadcast={(id) => openTv(id)}
            onExit={() => handleNavigate('home')}
            onOpenArcade={() => handleNavigate('arcade')}
          />
        )}

        {route === 'playroom' && !pageLocked && (
          <PlayroomDashboardPage
            displayName={progress.displayName}
            avatarId={progress.avatarId}
            userUid={user?.uid}
            onOpenTv={(code, gId, mode) => openPlayroomTv(code || '', gId || 'snake', mode || 'online')}
            onOpenController={(code) => openPlayroomController(code, false)}
            onOpenArcade={() => handleNavigate('arcade')}
            onOpenDailyQuiz={() => startGame('daily', 'semua', 'semua')}
            onShowToast={showToast}
          />
        )}

        {route === 'playroom_tv' && (
          <PlayroomTvPage
            initialRoomCode={playroomRoomCode}
            initialGameId={playroomInitialGame}
            initialConnectionMode={playroomConnMode}
            soundEnabled={settings.soundEnabled}
            onToggleSound={() =>
              setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
            }
            onRoomCodeReady={(code) => {
              setPlayroomRoomCode(code);
              window.history.replaceState({}, '', `/playroom/tv/${code}`);
            }}
            onExit={() => handleNavigate('playroom')}
            onShowToast={showToast}
          />
        )}

        {route === 'playroom_controller' && (
          <PlayroomControllerPage
            roomCode={playroomRoomCode}
            spectateMode={playroomSpectate}
            defaultDisplayName={progress.displayName}
            defaultAvatarId={progress.avatarId}
            userUid={user?.uid}
            onExit={() => handleNavigate('playroom')}
            onShowToast={showToast}
          />
        )}

        {route === 'play' && activeSession && (
          <QuizPlayPage
            key={activeSession.key}
            mode={activeSession.mode}
            categoryFilter={activeSession.categoryFilter}
            difficultyFilter={activeSession.difficultyFilter}
            questions={activeSession.questions}
            untimed={activeSession.untimed}
            soundEnabled={settings.soundEnabled}
            onToggleSound={() =>
              setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
            }
            bookmarkedIds={progress.bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onComplete={handleCompleteSession}
            onRestart={() => {
              if (activeSession.mode === 'world' && activeSession.worldConfig) {
                startWorldGame(activeSession.worldConfig);
              } else if (activeSession.mode !== 'world') {
                startGame(
                  activeSession.mode,
                  activeSession.categoryFilter,
                  activeSession.difficultyFilter,
                  { count: activeSession.count, untimed: activeSession.untimed }
                );
              }
            }}
            onExit={() => handleNavigate('home')}
            isSignedIn={Boolean(user)}
            onRequestSignIn={handleSignIn}
          />
        )}

        {route === 'results' && lastSummary && (
          <ResultsPage
            summary={lastSummary}
            questions={lastQuestions}
            playerName={progress.displayName}
            totalXp={progress.xp}
            onReplay={handleReplay}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'leaderboard' && !pageLocked && (
          <LeaderboardPage
            localScores={localScores}
            isOnline={isOnline}
            currentUserUid={user?.uid || ''}
            currentDisplayName={progress.displayName}
            onStartPlay={(m) => {
              if (m === 'world') handleNavigate('world');
              else startGame(m, 'semua', 'semua');
            }}
          />
        )}

        {route === 'profile' && (
          <ProfilePage
            progress={progress}
            user={user}
            isAdmin={isAdmin}
            extendedProfile={extendedProfile}
            onUpdateProfile={handleUpdateProfile}
            onExtendedProfileUpdated={setExtendedProfile}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'friends' && !pageLocked && (
          <FriendsPage
            user={user}
            progress={progress}
            isOnline={isOnline}
            onSignIn={handleSignIn}
            onViewProfile={(uid) => setProfileModalUid(uid)}
            onOpenMessage={(target) => {
              setDmTargetProfile(target);
              handleNavigate('messages');
            }}
            onStartVoiceCall={(target) => {
              handleStartPrivateCall(target.uid, target.displayName, target.avatarId);
            }}
            onOpenInviteDestination={(preset: InvitePresetId, code: string) => {
              if (preset === 'family') {
                openFamily(code);
              } else if (preset === 'party') {
                setInviteRoomCode(code);
                setMultiplayerMode('party');
                handleNavigate('multiplayer');
              } else if (preset === 'duel') {
                setInviteRoomCode(code);
                setMultiplayerMode('duel');
                handleNavigate('multiplayer');
              } else if (preset === 'tournament') {
                handleNavigate('tournaments');
              } else {
                handleNavigate('arcade');
              }
            }}
            onFriendshipsChanged={handleFriendshipsChanged}
            onShowToast={showToast}
          />
        )}

        {route === 'settings' && (
          <SettingsPage
            settings={settings}
            progress={progress}
            isOnline={isOnline}
            isSignedIn={Boolean(user)}
            syncing={syncing}
            onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
            onSyncNow={flushPendingSync}
            onResetProgress={handleResetProgress}
            onNavigate={handleNavigate}
            onOpenTutorial={() => setTutorialOpen(true)}
            onOpenIntro={() => setOpeningOpen(true)}
          />
        )}

        {route === 'admin' && (
          <AdminDashboardPage
            user={user}
            isAdmin={isAdmin}
            adminRole={adminRole}
            displayName={progress.displayName}
            localQuestionCount={LOCAL_QUESTIONS.length}
            allQuestions={allQuestions}
            allCountries={allCountries}
            remoteSettings={remoteSettings}
            onSignIn={handleSignIn}
            onRefreshRemoteData={loadRemotePublicData}
            onOpenWatch={openWatch}
            onOpenTv={openTv}
            onViewProfile={(uid) => setProfileModalUid(uid)}
          />
        )}

        {route === 'shop' && (
          <CosmeticShopPage
            wallet={wallet}
            displayName={progress.displayName}
            avatarId={progress.avatarId}
            photoUrl={user?.photoURL || null}
            userUid={user?.uid}
            onWalletChange={setWallet}
            onBack={() => handleNavigate('modes')}
            onShowToast={showToast}
            onOpenSpinWheel={() => setSpinWheelOpen(true)}
            canSpinDaily={!spinDoneToday}
          />
        )}

        {route === 'smart_review' && (
          <SmartReviewPage
            allQuestions={allQuestions}
            reviewState={smartReview}
            history={progress.history}
            onStartReviewSession={(qs) =>
              startGame('practice', 'semua', 'semua', {
                count: Math.min(30, Math.max(5, qs.length)) as 5 | 10 | 15 | 20 | 30,
                untimed: true,
                customQuestions: qs,
              })
            }
            onStartCategoryPractice={(cat) =>
              startGame('practice', cat, 'semua', { count: 10, untimed: true })
            }
            onBack={() => handleNavigate('modes')}
          />
        )}

        {route === 'nusantara' && (
          <AtlasNusantaraPage
            hostName={progress.displayName}
            onOpenMultiplayerRoom={(code) => {
              setFamilyRoomCode(code);
              handleNavigate('family');
            }}
            onBack={() => handleNavigate('modes')}
            onAwardCoins={handleAwardCoins}
          />
        )}

        {route === 'media_quiz' && (
          <MediaQuizPage
            hostName={progress.displayName}
            onOpenMultiplayerRoom={(code) => {
              setFamilyRoomCode(code);
              handleNavigate('family');
            }}
            onBack={() => handleNavigate('modes')}
            onAwardCoins={handleAwardCoins}
          />
        )}

        {route === 'creator' && (
          <CreatorQuestionsPage
            user={user}
            displayName={progress.displayName}
            onSignIn={handleSignIn}
            onBack={() => handleNavigate('modes')}
            onShowToast={showToast}
          />
        )}
        </React.Suspense>
      </AppShell>
      )}

      <TutorialModal open={tutorialOpen} onClose={handleCloseTutorial} />

      <GlobalSearchModal
        open={searchOpen}
        questions={allQuestions}
        onClose={() => setSearchOpen(false)}
        onNavigate={handleNavigate}
      />

      <OpeningVideoModal
        open={openingOpen}
        totalQuestionCount={allQuestions.length}
        initialSoundEnabled={settings.soundEnabled}
        onClose={() => setOpeningOpen(false)}
        onStartQuiz={() => {
          setOpeningOpen(false);
          startGame('solo', 'semua', 'semua');
        }}
      />

      {profileModalUid && (
        <React.Suspense fallback={null}>
        <PublicProfileModal
          targetUid={profileModalUid}
          myUid={user?.uid || ''}
        isFriend={Boolean(profileModalUid && friendUids.includes(profileModalUid))}
        isBlocked={Boolean(profileModalUid && blockedIds.includes(profileModalUid))}
        onClose={() => setProfileModalUid(null)}
        onAddFriend={async (target) => {
          if (!user) {
            showToast('Masuk dulu untuk menambah teman.');
            return;
          }
          try {
            const status = await sendFriendRequest(
              { uid: user.uid, displayName: progress.displayName, avatarId: progress.avatarId },
              {
                uid: target.uid,
                displayName: target.displayName,
                avatarId: target.avatarId,
                friendCode: target.friendCode || '000000',
                level: target.level,
                xp: target.xp,
                bestScore: target.bestScore || 0,
                gamesPlayed: target.gamesPlayed || 0,
                totalCorrect: target.totalCorrect || 0,
                bestCombo: target.bestCombo || 0,
                dailyStreak: target.dailyStreak || 0,
                unlockedAchievements: target.unlockedAchievements || [],
              }
            );
            if (status === 'sent') {
              showToast(`Permintaan teman dikirim ke ${target.displayName}.`);
            } else if (status === 'already_friends') {
              showToast(`Kamu sudah berteman dengan ${target.displayName}.`);
            } else if (status === 'already_sent') {
              showToast(`Permintaan ke ${target.displayName} sudah terkirim.`);
            } else if (status === 'incoming_exists') {
              showToast(`${target.displayName} sudah mengajak berteman. Cek menu Teman!`);
            } else {
              showToast('Tidak bisa menambahkan akunmu sendiri.');
            }
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Gagal mengirim permintaan teman.');
          }
        }}
        onRemoveFriend={async (targetUid) => {
          if (!user) return;
          try {
            const sorted = [user.uid, targetUid].sort();
            const docId = `${sorted[0].slice(0, 24)}_${sorted[1].slice(0, 24)}`;
            await removeFriendship(docId);
            setFriendUids((prev) => prev.filter((id) => id !== targetUid));
            showToast('Teman dihapus.');
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Gagal menghapus teman.');
          }
        }}
        onOpenMessage={(target) => {
          setDmTargetProfile(target);
          setProfileModalUid(null);
          handleNavigate('messages');
        }}
        onStartVoiceCall={(target) => {
          setProfileModalUid(null);
          handleStartPrivateCall(target.uid, target.displayName, target.avatarId);
        }}
        onBlockChanged={(uid, blocked) => {
          setBlockedIds((prev) =>
            blocked ? (prev.includes(uid) ? prev : [...prev, uid]) : prev.filter((x) => x !== uid)
          );
        }}
      />
        </React.Suspense>
      )}

      <IncomingCallModal
        call={incomingCall}
        onAccept={handleAcceptIncomingCall}
        onDecline={handleDeclineIncomingCall}
        onBlock={handleBlockIncomingCaller}
      />

      {activeCallRoom && user && (
        <div className="fixed bottom-4 right-4 z-50 w-80 max-w-[calc(100vw-2rem)] shadow-2xl rounded-3xl">
          <VoicePanel
            roomId={activeCallRoom.roomId}
            scope="private"
            myUid={user.uid}
            displayName={progress.displayName}
            avatarId={progress.avatarId}
            title={`Telepon: ${activeCallRoom.peerName}`}
            compact
            onLeft={() => setActiveCallRoom(null)}
          />
        </div>
      )}

      <DailySpinWheelModal
        isOpen={spinWheelOpen}
        onClose={() => setSpinWheelOpen(false)}
        wallet={wallet}
        soundEnabled={settings.soundEnabled}
        onReward={(nextWallet, rewardCoins) => {
          saveCosmeticWallet(nextWallet);
          setWallet(nextWallet);
          setSpinDoneToday(true);
          if (user?.uid) void syncWalletToCloud(user.uid, nextWallet);
          showToast(`Selamat! Kamu mendapat +${rewardCoins} koin dari Spin Wheel!`);
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 right-4 z-50 rounded-2xl bg-[#111827] text-[#FACC15] border-2 border-[#FACC15] px-4 py-2.5 text-xs font-bold shadow-xl max-w-xs"
        >
          {toast}
        </div>
      )}
    </MotionConfig>
    </UserTitlesProvider>
  );
}
