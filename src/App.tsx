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
import { playClickSound, playFinishSound, setBackgroundMusic } from './game/sound';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  checkIsAdmin,
  fetchActiveAnnouncements,
  fetchAppSettings,
  fetchDailyChallenge,
  fetchRemoteActiveQuestions,
  fetchRemoteCountries,
  submitLeaderboardEntry,
  syncUserAccountDocs,
} from './lib/firestoreService';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { AppShell } from './components/AppShell';
import { TutorialModal } from './components/TutorialModal';
import { HomePage } from './pages/HomePage';
import { ModesPage } from './pages/ModesPage';
import { WorldChallengePage } from './pages/WorldChallengePage';
import { BookmarksPage } from './pages/BookmarksPage';
import { HelpFeedbackPage } from './pages/HelpFeedbackPage';
import { QuizPlayPage } from './pages/QuizPlayPage';
import { ResultsPage } from './pages/ResultsPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { FriendsPage } from './pages/FriendsPage';
import { SettingsPage } from './pages/SettingsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { MultiplayerPage } from './pages/MultiplayerPage';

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
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const [remoteQuestions, setRemoteQuestions] = useState<Question[]>([]);
  const [remoteCountries, setRemoteCountries] = useState<WorldCountry[]>([]);
  const [remoteSettings, setRemoteSettings] = useState<RemoteAppSettings | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [dailyCustomIds, setDailyCustomIds] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [tutorialOpen, setTutorialOpen] = useState(false);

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

  // Apply theme, persist settings, and sync background music
  useEffect(() => {
    applyThemeToDom(settings.theme);
    saveSettings(settings);
    setBackgroundMusic(settings.musicEnabled);
  }, [settings]);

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

  // Initial Firebase connectivity check & auth listener
  useEffect(() => {
    testConnection().catch(() => {});
    loadRemotePublicData().catch(() => {});

    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const adminFlag = await checkIsAdmin(nextUser.uid, nextUser.email, nextUser.emailVerified);
        setIsAdmin(adminFlag);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [loadRemotePublicData]);

  // Start Solo / Daily / Survival / Trap / Speed / Mix / Practice session
  const startGame = useCallback(
    (
      mode: SoloPlayMode,
      category: CategoryId | 'semua' = 'semua',
      difficulty: Difficulty | 'semua' = 'semua',
      options?: { count?: 5 | 10 | 15 | 20 | 30; untimed?: boolean; customQuestions?: Question[] }
    ) => {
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
    [allQuestions, dailyCustomIds, progress, remoteSettings?.defaultDailyCount, settings.soundEnabled]
  );

  // Start World Challenge session
  const startWorldGame = useCallback(
    (config: WorldSessionConfig) => {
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
    [allCountries, settings.soundEnabled, showToast]
  );

  const autostartDoneRef = useRef(false);
  useEffect(() => {
    if (autostartDoneRef.current) return;
    autostartDoneRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const challengeVal = Number(params.get('challenge'));
    if (Number.isFinite(challengeVal) && challengeVal > 0 && challengeVal <= 50000) {
      setChallengeBannerScore(Math.floor(challengeVal));
    }
    const roomParam = params.get('room');
    if (roomParam) {
      const cleanCode = roomParam.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (cleanCode.length === 6) {
        setInviteRoomCode(cleanCode);
        setRoute('multiplayer');
        return;
      }
    }
    if (params.get('autostart') === '1') {
      startGame('solo', 'semua', 'semua');
    }
  }, [startGame]);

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

      const score = answers.reduce((sum, a) => sum + a.totalPoints, 0);
      const correctCount = answers.filter((a) => a.isCorrect).length;
      const totalQuestions = answers.length || activeSession.questions.length;
      const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
      const maxCombo = answers.reduce((m, a) => Math.max(m, a.comboAfter), 0);
      const totalSpeedBonus = answers.reduce((s, a) => s + a.speedBonus, 0);
      const totalComboBonus = answers.reduce((s, a) => s + a.comboBonus, 0);
      const xpEarned = calculateXpEarned({
        mode: activeSession.mode,
        score,
        correctCount,
        totalQuestions,
      });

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

      playFinishSound(settings.soundEnabled, isNewBest);
      setLastQuestions(activeSession.questions);
      setLastSummary(summary);
      setRoute('results');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [activeSession, progress, settings.soundEnabled]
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
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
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

  return (
    <MotionConfig reducedMotion={settings.animationsEnabled ? 'user' : 'always'}>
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
      >
        {remoteSettings?.maintenanceMode && route !== 'admin' && (
          <div className="mb-6 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border-2 border-amber-500 p-4 text-sm font-semibold text-amber-900 dark:text-amber-200">
            Aplikasi sedang dalam mode pemeliharaan singkat. Mode offline tetap bisa dimainkan sementara fitur online diperbarui.
          </div>
        )}

        {route === 'home' && (
          <HomePage
            progress={progress}
            totalQuestionCount={allQuestions.length}
            announcements={announcements}
            remoteSettings={remoteSettings}
            onStartGame={(m, c, d) => startGame(m, c || 'semua', d || 'semua')}
            onNavigate={handleNavigate}
            onOpenTutorial={() => setTutorialOpen(true)}
            challengeBannerScore={challengeBannerScore}
          />
        )}

        {route === 'modes' && (
          <ModesPage
            progress={progress}
            isOnline={isOnline}
            totalQuestionCount={allQuestions.length}
            onStartGame={(m, c, d, opts) => startGame(m, c, d, opts)}
            onOpenWorld={() => handleNavigate('world')}
            onOpenMultiplayer={handleOpenMultiplayer}
          />
        )}

        {route === 'world' && (
          <WorldChallengePage
            countries={allCountries}
            bestWorldScore={progress.bestByMode.world ?? 0}
            onStartWorld={startWorldGame}
            onBack={() => handleNavigate('modes')}
          />
        )}

        {route === 'bookmarks' && (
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

        {route === 'multiplayer' && (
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

        {route === 'leaderboard' && (
          <LeaderboardPage
            localScores={localScores}
            isOnline={isOnline}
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
            onUpdateProfile={handleUpdateProfile}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'friends' && (
          <FriendsPage
            user={user}
            progress={progress}
            isOnline={isOnline}
            onSignIn={handleSignIn}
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
          />
        )}

        {route === 'admin' && (
          <AdminDashboardPage
            user={user}
            isAdmin={isAdmin}
            localQuestionCount={LOCAL_QUESTIONS.length}
            allQuestions={allQuestions}
            allCountries={allCountries}
            remoteSettings={remoteSettings}
            onSignIn={handleSignIn}
            onRefreshRemoteData={loadRemotePublicData}
          />
        )}
      </AppShell>

      <TutorialModal open={tutorialOpen} onClose={handleCloseTutorial} />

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
  );
}
