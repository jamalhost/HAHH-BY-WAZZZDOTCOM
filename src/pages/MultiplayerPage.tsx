import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Link2,
  Loader2,
  LogIn,
  LogOut,
  MessageCircle,
  Play,
  Share2,
  Swords,
  Trophy,
  Tv,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  WifiOff,
  XCircle,
} from 'lucide-react';
import {
  CategoryId,
  Difficulty,
  MultiplayerMode,
  MultiplayerRoom,
  PlayerProgress,
  Question,
  RoomPlayer,
} from '../types';
import { CATEGORY_META } from '../game/engine';
import {
  buildRoomInviteUrl,
  computePlayerAnswerUpdate,
  computeRemainingSeconds,
  getMultiplayerXpReward,
  haveAllPlayersAnswered,
  normalizeRoomCode,
  resolveRoomQuestions,
  sortPlayersByRank,
} from '../game/multiplayer';
import {
  playClickSound,
  playCorrectSound,
  playFinishSound,
  playWrongSound,
} from '../game/sound';
import {
  advanceMultiplayerRound,
  createMultiplayerRoom,
  findAndJoinPublicDuel,
  joinMultiplayerRoom,
  leaveMultiplayerRoom,
  startMultiplayerRoom,
  subscribeRoom,
  subscribeRoomPlayers,
  submitRoomAnswer,
  togglePlayerReady,
} from '../lib/multiplayerService';
import { AvatarBadge } from '../components/AvatarBadge';
import { PlayerTitleBadge } from '../components/PlayerTitleBadge';
import { QuestionFormulaHint } from '../components/QuestionFormulaHint';
import { isSafeHttpsAvatarUrl, usePlayerAvatars } from '../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  getPlayerProfileThemeClass,
  getTvThemeClass,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from '../components/PlayerCosmeticUI';
import { InviteFriendModal } from '../components/InviteFriendModal';
import { RoomChatDrawer } from '../components/RoomChatDrawer';
import { BroadcastControlsModal } from '../components/BroadcastControlsModal';
import { fetchWordFilters } from '../lib/chatService';
import { publishBroadcastSession } from '../lib/broadcastService';
import { BroadcastSession, WordFilterEntry } from '../types/social';

interface MultiplayerPageProps {
  user: FirebaseUser | null;
  progress: PlayerProgress;
  allQuestions: Question[];
  isOnline: boolean;
  soundEnabled: boolean;
  initialMode?: MultiplayerMode;
  initialRoomCode?: string;
  onToggleSound: () => void;
  onSignIn: () => void;
  onAwardXp: (xp: number, bestScoreCandidate: number, correctCount: number, maxCombo: number) => void;
  onBackToModes: () => void;
  onOpenWatch?: (roomId: string) => void;
}

const CATEGORIES: Array<{ id: CategoryId | 'semua'; label: string }> = [
  { id: 'semua', label: 'Semua Kategori' },
  ...Object.values(CATEGORY_META).map((c) => ({ id: c.id, label: c.name })),
];

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

function getTimestampMs(ts: unknown): number | null {
  if (!ts) return null;
  if (typeof (ts as { toMillis?: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return null;
}

export const MultiplayerPage: React.FC<MultiplayerPageProps> = ({
  user,
  progress,
  allQuestions,
  isOnline,
  soundEnabled,
  initialMode = 'duel',
  initialRoomCode = '',
  onToggleSound,
  onSignIn,
  onAwardXp,
  onBackToModes,
  onOpenWatch,
}) => {
  const [tab, setTab] = useState<MultiplayerMode>(initialMode);
  const [partyCategory, setPartyCategory] = useState<CategoryId | 'semua'>('semua');
  const [partyDifficulty] = useState<Difficulty | 'semua'>('semua');
  const [partyQuestions, setPartyQuestions] = useState<number>(7);
  const [partyMaxPlayers, setPartyMaxPlayers] = useState<number>(6);
  const [customDurationSec, setCustomDurationSec] = useState<number>(15);
  const [joinCodeInput, setJoinCodeInput] = useState<string>(normalizeRoomCode(initialRoomCode));

  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [room, setRoom] = useState<MultiplayerRoom | null>(null);
  const [players, setPlayers] = useState<RoomPlayer[]>([]);
  const [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | 'result' | null>(null);

  // Per-round local UI state
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [answeredRound, setAnsweredRound] = useState<number>(-1);
  const [lastRoundPoints, setLastRoundPoints] = useState<number>(0);
  const [lastRoundSpeed, setLastRoundSpeed] = useState<number>(0);
  const [lastRoundCombo, setLastRoundCombo] = useState<number>(0);
  const [lastRoundCorrect, setLastRoundCorrect] = useState<boolean>(false);
  const [lastRoundTimedOut, setLastRoundTimedOut] = useState<boolean>(false);
  const [remainingTime, setRemainingTime] = useState<number>(15);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [autoAdvanceSec, setAutoAdvanceSec] = useState<number | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatEnabled, setChatEnabled] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [broadcastLive, setBroadcastLive] = useState(false);
  const [broadcastConfig, setBroadcastConfig] = useState<{
    title?: string;
    isPublic: boolean;
    showQuestion: boolean;
    showAnswers: boolean;
    showChat: boolean;
    showLeaderboard: boolean;
  }>({
    isPublic: true,
    showQuestion: true,
    showAnswers: true,
    showChat: true,
    showLeaderboard: true,
  });
  const [wordFilters, setWordFilters] = useState<WordFilterEntry[]>([]);

  const localRoundStartMsRef = useRef<number>(Date.now());
  const xpAwardedRoomsRef = useRef<Set<string>>(new Set());
  const autoAdvanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setTab(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialRoomCode) {
      setJoinCodeInput(normalizeRoomCode(initialRoomCode));
    }
  }, [initialRoomCode]);

  // Real-time subscriptions when inside a room
  useEffect(() => {
    if (!activeRoomCode) {
      setRoom(null);
      setPlayers([]);
      return;
    }

    const unsubRoom = subscribeRoom(
      activeRoomCode,
      (nextRoom) => {
        setRoom(nextRoom);
        if (!nextRoom) {
          setErrorMsg('Ruangan sudah ditutup atau tidak ditemukan.');
        }
      },
      () => {
        setErrorMsg('Koneksi real-time ke ruangan terputus. Coba muat ulang.');
      }
    );

    const unsubPlayers = subscribeRoomPlayers(
      activeRoomCode,
      (nextPlayers) => {
        setPlayers(nextPlayers);
      },
      () => {}
    );

    return () => {
      unsubRoom();
      unsubPlayers();
    };
  }, [activeRoomCode]);

  const myUid = user?.uid || '';
  const me = useMemo(() => players.find((p) => p.uid === myUid) || null, [players, myUid]);
  const isHost = Boolean(room && myUid && room.hostUid === myUid);
  const rankedPlayers = useMemo(() => sortPlayersByRank(players), [players]);
  const avatarMap = usePlayerAvatars(players.map((p) => p.uid));
  const { appearanceMap, adminCosmetics } = usePublicAppearances([
    myUid || undefined,
    room?.hostUid || undefined,
    ...players.map((p) => p.uid),
  ]);
  const getPlayerApp = (uid?: string | null) =>
    resolvePlayerAppearance({
      uid,
      isMe: Boolean(uid && uid === myUid),
      appearanceMap,
      localUserUid: myUid,
    });
  const roomTvThemeClass = getTvThemeClass(getPlayerApp(room?.hostUid || myUid), adminCosmetics);

  const roomQuestions = useMemo(() => {
    if (!room) return [];
    return resolveRoomQuestions(room.questionIds, allQuestions);
  }, [room, allQuestions]);

  const currentQuestion =
    room && room.status === 'playing' ? roomQuestions[room.currentIndex] || null : null;

  const effectiveTimeLimit = Math.max(
    5,
    Math.min(60, Number(room?.questionDurationSec || currentQuestion?.timeLimit || 15))
  );

  const isAnswered = room ? answeredRound === room.currentIndex : false;

  useEffect(() => {
    if (!activeRoomCode || !user) return;
    fetchWordFilters().then(setWordFilters).catch(() => {});
  }, [activeRoomCode, user]);

  const broadcastSessionPayload = useMemo<BroadcastSession | null>(() => {
    if (!room) return null;
    const winnerName =
      room.status === 'finished' && rankedPlayers[0] ? rankedPlayers[0].displayName : '';
    const base: BroadcastSession = {
      roomId: room.code,
      title:
        broadcastConfig.title ||
        (room.mode === 'duel' ? `Duel HAH?! #${room.code}` : `Room Party HAH?! #${room.code}`),
      hostUid: room.hostUid,
      hostName: players.find((p) => p.uid === room.hostUid)?.displayName || progress.displayName,
      mode: room.mode === 'duel' ? 'duel' : 'party',
      isPublic: broadcastConfig.isPublic,
      active: broadcastLive || room.status !== 'finished',
      status: room.status,
      showQuestion: broadcastConfig.showQuestion,
      showAnswers: broadcastConfig.showAnswers,
      showChat: broadcastConfig.showChat,
      showLeaderboard: broadcastConfig.showLeaderboard,
      currentIndex: room.currentIndex,
      totalQuestions: room.questionCount,
      timeRemainingSec: Math.max(0, Math.ceil(remainingTime)),
      currentQuestionText: currentQuestion?.question || '',
      currentOptions: currentQuestion?.options || [],
      currentCorrectIndex: currentQuestion?.correctIndex,
      winnerName,
      players: rankedPlayers.map((p) => {
        const photo = avatarMap[p.uid];
        return {
          uid: p.uid,
          displayName: p.displayName,
          avatarId: p.avatarId,
          score: p.score,
          correctCount: p.correctCount,
          combo: p.combo,
          answeredCurrent: p.lastAnsweredIndex >= room.currentIndex,
          ...(isSafeHttpsAvatarUrl(photo) ? { photoUrl: photo } : {}),
        };
      }),
      viewerCount: 0,
      updatedAtMs: Date.now(),
    };
    if (currentQuestion?.flagIso) {
      base.currentFlagIso = currentQuestion.flagIso;
    }
    return base;
  }, [
    room,
    rankedPlayers,
    players,
    progress.displayName,
    broadcastLive,
    broadcastConfig,
    remainingTime,
    currentQuestion,
    avatarMap,
  ]);

  useEffect(() => {
    if (!isHost || !broadcastLive || !broadcastSessionPayload) return;
    publishBroadcastSession(broadcastSessionPayload).catch(() => {});
  }, [
    isHost,
    broadcastLive,
    room?.status,
    room?.currentIndex,
    players.length,
    rankedPlayers.map((p) => `${p.uid}:${p.score}:${p.lastAnsweredIndex}`).join(','),
  ]);

  // Reset local round state whenever room.currentIndex advances
  useEffect(() => {
    if (!room || room.status !== 'playing' || !currentQuestion) return;
    setSelectedIndex(null);
    setAnsweredRound(-1);
    setLastRoundPoints(0);
    setLastRoundSpeed(0);
    setLastRoundCombo(0);
    setLastRoundCorrect(false);
    setLastRoundTimedOut(false);
    setAutoAdvanceSec(null);
    if (autoAdvanceTimerRef.current) {
      window.clearInterval(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    const serverStart = getTimestampMs(room.roundStartedAt);
    const now = Date.now();
    // Clamp skew to avoid instant timeout if client clock is slightly ahead
    localRoundStartMsRef.current =
      serverStart && Math.abs(now - serverStart) < 5000 ? serverStart : now;
    setRemainingTime(effectiveTimeLimit);
  }, [room?.code, room?.status, room?.currentIndex, currentQuestion?.id, effectiveTimeLimit]);

  // Award XP once when room finishes
  useEffect(() => {
    if (!room || room.status !== 'finished' || !me) return;
    if (xpAwardedRoomsRef.current.has(room.code)) return;
    xpAwardedRoomsRef.current.add(room.code);
    const myRank = Math.max(1, rankedPlayers.findIndex((p) => p.uid === myUid) + 1);
    const xp = getMultiplayerXpReward({
      rank: myRank,
      totalPlayers: Math.max(1, rankedPlayers.length),
      score: me.score,
      correctCount: me.correctCount,
      mode: room.mode,
    });
    if (players.length >= 2 || me.correctCount > 0) {
      onAwardXp(xp, me.score, me.correctCount, me.maxCombo);
      playFinishSound(soundEnabled, myRank === 1 && rankedPlayers.length >= 2);
    }
  }, [room?.code, room?.status, me, rankedPlayers, myUid, players.length, onAwardXp, soundEnabled]);

  const handleAnswer = useCallback(
    async (choiceIndex: number | null) => {
      if (!room || !currentQuestion || !me || isAnswered || submittingAnswer) return;

      const rem = computeRemainingSeconds({
        timeLimit: effectiveTimeLimit,
        roundStartedAtMs: localRoundStartMsRef.current,
        nowMs: Date.now(),
      });

      const { result, patch } = computePlayerAnswerUpdate({
        player: me,
        question: { ...currentQuestion, timeLimit: effectiveTimeLimit },
        selectedIndex: choiceIndex,
        remainingTime: choiceIndex === null ? 0 : rem,
        questionIndex: room.currentIndex,
      });

      setSelectedIndex(choiceIndex);
      setAnsweredRound(room.currentIndex);
      setLastRoundPoints(result.totalPoints);
      setLastRoundSpeed(result.speedBonus);
      setLastRoundCombo(result.comboBonus);
      setLastRoundCorrect(result.isCorrect);
      setLastRoundTimedOut(result.timedOut);

      if (result.isCorrect) playCorrectSound(soundEnabled, result.comboAfter);
      else playWrongSound(soundEnabled);

      setSubmittingAnswer(true);
      try {
        await submitRoomAnswer(room.code, patch);
      } catch {
        setErrorMsg('Gagal mengirim jawaban ke server. Periksa koneksi internetmu.');
      } finally {
        setSubmittingAnswer(false);
      }
    },
    [room, currentQuestion, effectiveTimeLimit, me, isAnswered, submittingAnswer, soundEnabled]
  );

  // Live countdown ticker
  useEffect(() => {
    if (!room || room.status !== 'playing' || !currentQuestion || isAnswered) return;
    const interval = window.setInterval(() => {
      const rem = computeRemainingSeconds({
        timeLimit: effectiveTimeLimit,
        roundStartedAtMs: localRoundStartMsRef.current,
        nowMs: Date.now(),
      });
      setRemainingTime(rem);
      if (rem <= 0) {
        window.clearInterval(interval);
        handleAnswer(null);
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [room?.status, room?.currentIndex, currentQuestion, effectiveTimeLimit, isAnswered, handleAnswer]);

  // Host auto-advances smoothly once all players have answered
  const allAnswered = room ? haveAllPlayersAnswered(players, room.currentIndex) : false;

  const handleNextRound = useCallback(async () => {
    if (!room || !isHost) return;
    if (autoAdvanceTimerRef.current) {
      window.clearInterval(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    setAutoAdvanceSec(null);
    playClickSound(soundEnabled);
    try {
      await advanceMultiplayerRound(room.code, room.currentIndex + 1, room.questionCount);
    } catch {
      setErrorMsg('Gagal lanjut ke soal berikutnya.');
    }
  }, [room, isHost, soundEnabled]);

  useEffect(() => {
    if (!room || room.status !== 'playing' || !isHost || !allAnswered) {
      if (autoAdvanceTimerRef.current) {
        window.clearInterval(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
      setAutoAdvanceSec(null);
      return;
    }
    if (autoAdvanceTimerRef.current) return;
    let countdown = 3;
    setAutoAdvanceSec(countdown);
    autoAdvanceTimerRef.current = window.setInterval(() => {
      countdown -= 1;
      if (countdown <= 0) {
        if (autoAdvanceTimerRef.current) {
          window.clearInterval(autoAdvanceTimerRef.current);
          autoAdvanceTimerRef.current = null;
        }
        setAutoAdvanceSec(null);
        advanceMultiplayerRound(room.code, room.currentIndex + 1, room.questionCount).catch(() => {});
      } else {
        setAutoAdvanceSec(countdown);
      }
    }, 1000);

    return () => {
      if (autoAdvanceTimerRef.current) {
        window.clearInterval(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
    };
  }, [room?.code, room?.status, room?.currentIndex, room?.questionCount, isHost, allAnswered]);

  // Keyboard shortcuts (1-4 or A-D)
  useEffect(() => {
    if (!room || room.status !== 'playing' || !currentQuestion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (isAnswered) {
        if (e.key === 'Enter' && isHost) handleNextRound();
        return;
      }
      const key = e.key.toLowerCase();
      if (key === '1' || key === 'a') handleAnswer(0);
      else if (key === '2' || key === 'b') handleAnswer(1);
      else if (key === '3' || key === 'c') handleAnswer(2);
      else if (key === '4' || key === 'd') handleAnswer(3);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [room?.status, currentQuestion, isAnswered, isHost, handleAnswer, handleNextRound]);

  const copyText = async (text: string, type: 'code' | 'link' | 'result') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 2000);
    } catch {
      setErrorMsg('Tidak bisa menyalin otomatis. Salin manual dari layar ya.');
    }
  };

  const handleQuickDuel = async () => {
    if (!isOnline || !user) return;
    setBusy(true);
    setBusyLabel('Mencari lawan duel...');
    setErrorMsg(null);
    try {
      const joinedCode = await findAndJoinPublicDuel({
        displayName: progress.displayName,
        avatarId: progress.avatarId,
      });
      if (joinedCode) {
        setActiveRoomCode(joinedCode);
      } else {
        setBusyLabel('Membuat ruang duel publik...');
        const code = await createMultiplayerRoom({
          mode: 'duel',
          category: 'semua',
          difficulty: 'semua',
          questionCount: 7,
          questionDurationSec: customDurationSec,
          maxPlayers: 2,
          isPublic: true,
          displayName: progress.displayName,
          avatarId: progress.avatarId,
          questionPool: allQuestions,
        });
        setActiveRoomCode(code);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memulai duel.');
    } finally {
      setBusy(false);
      setBusyLabel('');
    }
  };

  const handleCreatePrivateRoom = async (mode: MultiplayerMode) => {
    if (!isOnline || !user) return;
    setBusy(true);
    setBusyLabel(mode === 'duel' ? 'Membuat ruang duel...' : 'Membuat Room Party...');
    setErrorMsg(null);
    try {
      const code = await createMultiplayerRoom({
        mode,
        category: mode === 'party' ? partyCategory : 'semua',
        difficulty: mode === 'party' ? partyDifficulty : 'semua',
        questionCount: mode === 'party' ? partyQuestions : 7,
        questionDurationSec: customDurationSec,
        maxPlayers: mode === 'party' ? partyMaxPlayers : 2,
        isPublic: false,
        displayName: progress.displayName,
        avatarId: progress.avatarId,
        questionPool: allQuestions,
      });
      setActiveRoomCode(code);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat ruangan.');
    } finally {
      setBusy(false);
      setBusyLabel('');
    }
  };

  const handleJoinByCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isOnline || !user) return;
    const normalized = normalizeRoomCode(joinCodeInput);
    if (normalized.length !== 6) {
      setErrorMsg('Masukkan kode ruangan 6 karakter dulu ya.');
      return;
    }
    setBusy(true);
    setBusyLabel(`Gabung ke ${normalized}...`);
    setErrorMsg(null);
    try {
      await joinMultiplayerRoom({
        roomCode: normalized,
        displayName: progress.displayName,
        avatarId: progress.avatarId,
      });
      setActiveRoomCode(normalized);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal gabung ke ruangan.');
    } finally {
      setBusy(false);
      setBusyLabel('');
    }
  };

  const handleLeaveRoom = async () => {
    if (room) {
      await leaveMultiplayerRoom(room.code, isHost);
    }
    setActiveRoomCode(null);
    setRoom(null);
    setPlayers([]);
    setErrorMsg(null);
  };

  const handleStartRoom = async () => {
    if (!room || !isHost) return;
    setErrorMsg(null);
    try {
      await startMultiplayerRoom(room.code, players.length);
      playClickSound(soundEnabled);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memulai pertandingan.');
    }
  };

  const handleToggleReady = async () => {
    if (!room || !me) return;
    try {
      await togglePlayerReady(room.code, !me.ready);
      playClickSound(soundEnabled);
    } catch {
      setErrorMsg('Gagal mengubah status siap.');
    }
  };

  // --- GATE: Offline or Not Signed In ---
  if (!isOnline) {
    return (
      <div className="max-w-xl mx-auto rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-8 text-center space-y-4 hah-card-shadow-soft">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          <WifiOff className="w-7 h-7" />
        </div>
        <h1 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
          Mode Multiplayer Butuh Internet
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          1 VS 1 Duel dan Room Party berjalan real-time secara online. Saat offline, kamu tetap bisa main <strong>Solo Mode</strong> sepuasnya!
        </p>
        <button
          type="button"
          onClick={onBackToModes}
          className="inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] text-white font-bold text-sm px-6 py-3 hah-card-shadow-blue hah-btn-press cursor-pointer"
        >
          Kembali ke Mode Solo
        </button>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-8 text-center space-y-5 hah-card-shadow-soft">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#2563EB] text-[#FACC15] border-2 border-slate-900 flex items-center justify-center">
          <Swords className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
            Masuk untuk Mabar Real-Time
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Duel 1 VS 1 dan Room Party pakai akun Google supaya nama, avatar, dan skor pertandingan tersinkron aman secara live.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onSignIn}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-6 py-3.5 hah-card-shadow-yellow hah-btn-press cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Masuk dengan Google
          </button>
          <button
            type="button"
            onClick={onBackToModes}
            className="w-full sm:w-auto rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-sm px-5 py-3.5 cursor-pointer"
          >
            Kembali
          </button>
        </div>
      </div>
    );
  }

  // --- VIEW 1: ROOM HUB (Create / Quick Match / Join) ---
  if (!activeRoomCode) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-extrabold text-2xl md:text-3xl text-slate-900 dark:text-white">
              Multiplayer Real-Time
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Main bareng secara live pakai sinkronisasi real-time. Pilih duel cepat atau bikin ruang mabar buat satu tongkrongan!
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToModes}
            className="self-start rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            ← Semua Mode
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 px-4 py-3 text-sm font-semibold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-3 max-w-md">
          <button
            type="button"
            onClick={() => setTab('duel')}
            className={`inline-flex items-center justify-center gap-2 rounded-2xl py-3 px-4 font-display font-extrabold text-sm cursor-pointer transition ${
              tab === 'duel'
                ? 'bg-[#2563EB] text-white hah-card-shadow-blue'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-2 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Swords className="w-4 h-4" />
            1 VS 1 Duel
          </button>
          <button
            type="button"
            onClick={() => setTab('party')}
            className={`inline-flex items-center justify-center gap-2 rounded-2xl py-3 px-4 font-display font-extrabold text-sm cursor-pointer transition ${
              tab === 'party'
                ? 'bg-[#A855F7] text-white hah-card-shadow-purple'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-2 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Users className="w-4 h-4" />
            Room Party
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Primary Create/Match Panel */}
          <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 md:p-7 hah-card-shadow-soft">
            {tab === 'duel' ? (
              <div className="space-y-5">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#2563EB] text-[#FACC15] border-2 border-slate-900 flex items-center justify-center shrink-0">
                    <Swords className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                      2 Pemain · 7 Soal · +60 Bonus XP Pemenang
                    </p>
                    <h2 className="font-display font-extrabold text-xl text-slate-900 dark:text-white">
                      1 VS 1 Duel
                    </h2>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      Tanding kecepatan dan ketepatan jawab soal yang sama melawan satu lawan secara real-time.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                      <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
                      Durasi per Soal (Duel)
                    </span>
                    <span className="text-xs font-extrabold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                      {customDurationSec} detik
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[5, 8, 10, 15, 20, 30, 45, 60].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setCustomDurationSec(sec)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                          customDurationSec === sec
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-[#2563EB]'
                        }`}
                      >
                        {sec}d
                      </button>
                    ))}
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={60}
                    step={1}
                    value={customDurationSec}
                    aria-label="Durasi kustom per soal duel"
                    onChange={(e) => setCustomDurationSec(Number(e.target.value))}
                    className="w-full accent-[#2563EB]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleQuickDuel}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-5 py-4 hah-card-shadow-yellow hah-btn-press cursor-pointer disabled:opacity-60"
                  >
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
                    {busy ? busyLabel : 'Cari Lawan Cepat'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleCreatePrivateRoom('duel')}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2563EB] text-white font-display font-extrabold text-sm px-5 py-4 hah-card-shadow-blue hah-btn-press cursor-pointer disabled:opacity-60"
                  >
                    <Link2 className="w-4 h-4" />
                    Buat Duel Privat
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#A855F7] text-white border-2 border-slate-900 flex items-center justify-center shrink-0">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#A855F7] dark:text-purple-300">
                      2–8 Pemain · Kode Ruangan Privat · Live Podium
                    </p>
                    <h2 className="font-display font-extrabold text-xl text-slate-900 dark:text-white">
                      Room Party
                    </h2>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      Atur kategori dan jumlah soal, lalu bagikan kode ruangan ke teman tongkronganmu.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                  <div>
                    <label htmlFor="party-cat" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Kategori
                    </label>
                    <select
                      id="party-cat"
                      value={partyCategory}
                      onChange={(e) => setPartyCategory(e.target.value as CategoryId | 'semua')}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-medium text-slate-900 dark:text-white"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="party-count" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Jumlah Soal
                    </label>
                    <select
                      id="party-count"
                      value={partyQuestions}
                      onChange={(e) => setPartyQuestions(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-medium text-slate-900 dark:text-white"
                    >
                      <option value={5}>5 Soal (Cepat)</option>
                      <option value={7}>7 Soal (Pas)</option>
                      <option value={10}>10 Soal (Seru)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="party-max" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Maks. Pemain
                    </label>
                    <select
                      id="party-max"
                      value={partyMaxPlayers}
                      onChange={(e) => setPartyMaxPlayers(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-medium text-slate-900 dark:text-white"
                    >
                      <option value={4}>4 Pemain</option>
                      <option value={6}>6 Pemain</option>
                      <option value={8}>8 Pemain</option>
                    </select>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                      <Clock className="w-3.5 h-3.5 text-[#A855F7]" />
                      Durasi Kustom per Soal
                    </span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={5}
                        max={60}
                        value={customDurationSec}
                        aria-label="Input durasi detik per soal"
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (!Number.isNaN(v)) setCustomDurationSec(Math.max(5, Math.min(60, v)));
                        }}
                        className="w-16 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1 text-center text-xs font-extrabold tabular-nums"
                      />
                      <span className="text-xs font-bold text-slate-500">dtk</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[5, 8, 10, 15, 20, 30, 45, 60].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setCustomDurationSec(sec)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                          customDurationSec === sec
                            ? 'bg-[#A855F7] text-white'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-[#A855F7]'
                        }`}
                      >
                        {sec}d
                      </button>
                    ))}
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={60}
                    step={1}
                    value={customDurationSec}
                    aria-label="Slider durasi kustom per soal party"
                    onChange={(e) => setCustomDurationSec(Number(e.target.value))}
                    className="w-full accent-[#A855F7]"
                  />
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleCreatePrivateRoom('party')}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#A855F7] hover:bg-purple-600 text-white font-display font-extrabold text-sm px-5 py-4 hah-card-shadow-purple hah-btn-press cursor-pointer disabled:opacity-60"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Users className="w-4 h-4" />}
                  {busy ? busyLabel : 'Buat Room Party Sekarang'}
                </button>
              </div>
            )}
          </div>

          {/* Join By Code Panel */}
          <form
            onSubmit={handleJoinByCode}
            className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 flex flex-col justify-between space-y-4 hah-card-shadow-soft"
          >
            <div className="space-y-3">
              <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
                Gabung Pakai Kode
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Punya kode 6 karakter dari teman? Ketik di bawah untuk langsung masuk lobi.
              </p>
              <input
                type="text"
                inputMode="text"
                maxLength={6}
                placeholder="H7K2MP"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(normalizeRoomCode(e.target.value))}
                aria-label="Kode ruangan"
                className="w-full rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3 text-center font-display font-extrabold text-2xl tracking-[0.25em] text-slate-900 dark:text-white uppercase focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy || joinCodeInput.length !== 6}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FF5C8A] hover:bg-pink-600 text-white font-display font-extrabold text-sm py-3.5 hah-card-shadow-pink hah-btn-press cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Masuk Ruangan
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- LOADING ROOM ---
  if (!room) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-8 text-center space-y-4">
        {errorMsg ? (
          <>
            <XCircle className="w-10 h-10 mx-auto text-rose-500" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{errorMsg}</p>
            <button
              type="button"
              onClick={handleLeaveRoom}
              className="rounded-xl bg-[#2563EB] text-white font-bold text-xs px-5 py-2.5 cursor-pointer"
            >
              Kembali ke Lobi Utama
            </button>
          </>
        ) : (
          <>
            <Loader2 className="w-8 h-8 mx-auto animate-spin text-[#2563EB]" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Menghubungkan ke ruangan {activeRoomCode}...
            </p>
          </>
        )}
      </div>
    );
  }

  // --- VIEW 2: WAITING LOBBY ---
  if (room.status === 'waiting') {
    const inviteUrl = buildRoomInviteUrl(room.code);
    const canStart = isHost && players.length >= 2;

    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <div className={`rounded-3xl border-2 border-slate-800 p-6 md:p-7 space-y-5 ${roomTvThemeClass ? `${roomTvThemeClass} text-white` : 'bg-[#111827] text-white'}`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#FACC15]">
                {room.mode === 'duel'
                  ? room.isPublic
                    ? `1 VS 1 Duel Publik · ${room.questionDurationSec || 15} dtk/soal`
                    : `1 VS 1 Duel Privat · ${room.questionDurationSec || 15} dtk/soal`
                  : `Room Party · ${room.questionCount} Soal · ${room.questionDurationSec || 15} dtk/soal`}
              </p>
              <h1 className="mt-1 font-display font-extrabold text-3xl md:text-4xl tracking-[0.18em]">
                {room.code}
              </h1>
            </div>
            <button
              type="button"
              onClick={handleLeaveRoom}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-bold text-slate-200 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => copyText(room.code, 'code')}
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
            >
              {copiedType === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedType === 'code' ? 'Kode Disalin!' : 'Salin Kode'}
            </button>
            <button
              type="button"
              onClick={() => copyText(inviteUrl, 'link')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] hover:bg-blue-600 px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
            >
              {copiedType === 'link' ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
              {copiedType === 'link' ? 'Link Disalin!' : 'Salin Link Undang'}
            </button>
            {user && (
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF5C8A] hover:bg-pink-600 px-4 py-2.5 text-xs font-extrabold text-white cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Undang Teman
              </button>
            )}
            <button
              type="button"
              onClick={() => setChatOpen((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#A855F7] hover:bg-purple-600 px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Chat & Voice
            </button>
            {isHost ? (
              <button
                type="button"
                onClick={() => {
                  setBroadcastLive(true);
                  setBroadcastOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FACC15] text-[#111827] px-4 py-2.5 text-xs font-extrabold cursor-pointer"
              >
                <Tv className="w-3.5 h-3.5" />
                TV Mode
              </button>
            ) : (
              onOpenWatch && (
                <button
                  type="button"
                  onClick={() => onOpenWatch(room.code)}
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
                >
                  <Tv className="w-3.5 h-3.5" />
                  Tonton TV
                </button>
              )
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 px-4 py-3 text-sm font-semibold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-4 hah-card-shadow-soft">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
              Pemain ({players.length}/{room.maxPlayers})
            </h2>
            {players.length < 2 && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Menunggu pemain masuk...
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {players.map((p) => {
              const app = getPlayerApp(p.uid);
              const pTheme = getPlayerProfileThemeClass(app, adminCosmetics);
              return (
              <div
                key={p.uid}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3 ${
                  pTheme
                    ? `${pTheme} border-slate-300/70 dark:border-slate-600/70`
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FramedAvatar avatarId={p.avatarId} photoUrl={avatarMap[p.uid]} size="md" appearance={app} adminCosmetics={adminCosmetics} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="font-bold text-sm truncate">
                        {p.displayName} {p.uid === myUid ? '(Kamu)' : ''}
                      </p>
                      <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                      <PlayerTitleBadge uid={p.uid} />
                    </div>
                    <p className="text-xs font-semibold opacity-75">
                      {p.uid === room.hostUid ? 'Host Ruangan' : p.ready ? 'Siap Main' : 'Belum Siap'}
                    </p>
                  </div>
                </div>
                {p.uid === room.hostUid ? (
                  <Crown className="w-4 h-4 text-[#FACC15] shrink-0" />
                ) : p.ready ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : (
                  <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                )}
              </div>
              );
            })}
          </div>

          <div className="pt-2">
            {isHost ? (
              <button
                type="button"
                disabled={!canStart}
                onClick={handleStartRoom}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm py-4 hah-card-shadow-yellow hah-btn-press cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Play className="w-4 h-4 fill-current" />
                {canStart
                  ? room.mode === 'duel'
                    ? 'Mulai Duel Sekarang!'
                    : 'Mulai Room Party!'
                  : 'Tunggu minimal 2 pemain untuk mulai'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleToggleReady}
                className={`w-full rounded-2xl font-display font-extrabold text-sm py-4 cursor-pointer hah-btn-press ${
                  me?.ready
                    ? 'bg-emerald-500 text-white border-b-4 border-emerald-700'
                    : 'bg-[#2563EB] text-white hah-card-shadow-blue'
                }`}
              >
                {me?.ready ? '✓ Kamu Siap! Menunggu Host...' : 'Tandai Siap Main'}
              </button>
            )}
          </div>
        </div>

        <RoomChatDrawer
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          roomCode={room.code}
          myUid={myUid}
          myName={progress.displayName}
          myAvatar={progress.avatarId}
          isHost={isHost}
          chatEnabled={chatEnabled}
          wordFilters={wordFilters}
          onToggleChatEnabled={setChatEnabled}
        />
        <InviteFriendModal
          open={inviteOpen}
          myUid={user?.uid || ''}
          myDisplayName={progress.displayName}
          fixedPreset={room.mode === 'party' ? 'party' : 'duel'}
          roomCode={room.code}
          onClose={() => setInviteOpen(false)}
        />
        {broadcastSessionPayload && (
          <BroadcastControlsModal
            open={broadcastOpen}
            onClose={() => setBroadcastOpen(false)}
            session={broadcastSessionPayload}
            onOpenWatchView={(id) => onOpenWatch?.(id)}
            onConfigSaved={(cfg) => {
              setBroadcastConfig({
                title: cfg.title,
                isPublic: cfg.isPublic,
                showQuestion: cfg.showQuestion,
                showAnswers: cfg.showAnswers,
                showChat: cfg.showChat,
                showLeaderboard: cfg.showLeaderboard,
              });
              setBroadcastLive(cfg.active);
            }}
          />
        )}
      </div>
    );
  }

  // --- VIEW 3: LIVE GAMEPLAY ---
  if (room.status === 'playing' && currentQuestion) {
    const pct = effectiveTimeLimit > 0 ? Math.max(0, Math.min(100, (remainingTime / effectiveTimeLimit) * 100)) : 0;
    const isUrgent = !isAnswered && remainingTime <= 4;
    const answeredCount = players.filter((p) => p.lastAnsweredIndex >= room.currentIndex).length;
    const categoryMeta = CATEGORY_META[currentQuestion.category];

    return (
      <div className="max-w-3xl mx-auto space-y-4">
        {/* Header HUD */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="rounded-xl bg-[#111827] text-[#FACC15] px-3 py-1.5 text-xs font-display font-extrabold tracking-wider">
              {room.code}
            </span>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Soal {room.currentIndex + 1} / {room.questionCount}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-slate-900 text-[#FACC15] px-3 py-1.5 text-xs font-display font-extrabold">
              {me?.score ?? 0} poin
            </span>
            <button
              type="button"
              onClick={() => setChatOpen((v) => !v)}
              aria-label="Buka chat dan voice room"
              className="w-9 h-9 rounded-xl border-2 border-slate-900 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-[#A855F7]" />
            </button>
            {isHost && (
              <button
                type="button"
                onClick={() => {
                  setBroadcastLive(true);
                  setBroadcastOpen(true);
                }}
                aria-label="Kontrol TV Mode"
                className="w-9 h-9 rounded-xl border-2 border-slate-900 dark:border-slate-700 bg-[#FACC15] text-[#111827] flex items-center justify-center cursor-pointer"
              >
                <Tv className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Matikan suara' : 'Nyalakan suara'}
              className="w-9 h-9 rounded-xl border-2 border-slate-900 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-slate-900 dark:text-white" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>
          </div>
        </div>

        {/* Timer Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-600 dark:text-slate-400">
              {categoryMeta.name} · {currentQuestion.difficulty.charAt(0).toUpperCase() + currentQuestion.difficulty.slice(1)}
            </span>
            <span
              className={
                isAnswered
                  ? lastRoundCorrect
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                  : isUrgent
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-700 dark:text-slate-200'
              }
            >
              {isAnswered ? 'Dijawab' : `${Math.ceil(remainingTime)} dtk`}
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-100 ${
                isAnswered
                  ? lastRoundCorrect
                    ? 'bg-emerald-500'
                    : 'bg-rose-500'
                  : isUrgent
                    ? 'bg-rose-500'
                    : 'bg-[#2563EB]'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Compact Live Scoreboard Strip */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {rankedPlayers.map((p, idx) => {
            const done = p.lastAnsweredIndex >= room.currentIndex;
            const app = getPlayerApp(p.uid);
            const pTheme = getPlayerProfileThemeClass(app, adminCosmetics);
            return (
              <div
                key={p.uid}
                className={`flex items-center gap-2 rounded-xl px-3 py-1.5 border shrink-0 text-xs ${
                  pTheme
                    ? `${pTheme} ${p.uid === myUid ? 'border-[#2563EB]' : 'border-slate-300/70 dark:border-slate-600/70'}`
                    : p.uid === myUid
                      ? 'bg-blue-50 dark:bg-blue-950/50 border-[#2563EB]'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                }`}
              >
                <span className="font-display font-extrabold opacity-70">#{idx + 1}</span>
                <FramedAvatar avatarId={p.avatarId} photoUrl={avatarMap[p.uid]} size="sm" appearance={app} adminCosmetics={adminCosmetics} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="font-bold max-w-[90px] truncate">
                      {p.displayName}
                    </span>
                    <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                    <PlayerTitleBadge uid={p.uid} className="text-[9px] py-0.5 px-1" />
                  </div>
                </div>
                <span className="font-display font-extrabold text-[#2563EB] dark:text-[#60A5FA]">
                  {p.score}
                </span>
                {done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                )}
              </div>
            );
          })}
        </div>

        {/* Question Card */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 md:p-7 space-y-5 hah-card-shadow-soft">
          <h2 className="font-display font-extrabold text-xl md:text-2xl text-slate-900 dark:text-white leading-snug">
            {currentQuestion.question}
          </h2>

          <QuestionFormulaHint question={currentQuestion} className="w-full" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selectedIndex === idx;
              const isCorrectOpt = idx === currentQuestion.correctIndex;
              let btnClass =
                'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-[#2563EB]';
              if (isAnswered) {
                if (isCorrectOpt) {
                  btnClass =
                    'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-200';
                } else if (isSelected && !isCorrectOpt) {
                  btnClass =
                    'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-900 dark:text-rose-200';
                } else {
                  btnClass =
                    'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleAnswer(idx)}
                  className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left font-semibold text-sm transition cursor-pointer disabled:cursor-default ${btnClass}`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-display font-extrabold text-xs shrink-0 ${
                      isAnswered && isCorrectOpt
                        ? 'bg-emerald-500 text-white'
                        : isAnswered && isSelected && !isCorrectOpt
                          ? 'bg-rose-500 text-white'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {OPTION_LABELS[idx]}
                  </span>
                  <span className="flex-1">{opt}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Feedback & Round Sync Card */}
        {isAnswered && (
          <section
            className={`rounded-3xl border-2 p-5 space-y-3 ${
              lastRoundCorrect
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-500'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <p className={`font-display font-extrabold text-base ${lastRoundCorrect ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>
                {lastRoundCorrect
                  ? 'Mantap, Benar!'
                  : lastRoundTimedOut
                    ? 'Waktu Habis!'
                    : 'Yah, Belum Tepat!'}
              </p>
              {lastRoundCorrect && (
                <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                  +{lastRoundPoints} poin
                  {lastRoundSpeed > 0 ? ` (cepat +${lastRoundSpeed})` : ''}
                  {lastRoundCombo > 0 ? ` (combo +${lastRoundCombo})` : ''}
                </span>
              )}
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-200">
              {currentQuestion.explanation}
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {answeredCount}/{players.length} pemain sudah jawab
                {autoAdvanceSec !== null ? ` · Lanjut otomatis dalam ${autoAdvanceSec} dtk` : ''}
              </span>

              {isHost ? (
                <button
                  type="button"
                  onClick={handleNextRound}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] font-display font-extrabold text-xs px-5 py-3 cursor-pointer hah-btn-press"
                >
                  {room.currentIndex + 1 >= room.questionCount ? 'Lihat Podium Final' : 'Soal Berikutnya'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Menunggu host melanjutkan...
                </span>
              )}
            </div>
          </section>
        )}

        <RoomChatDrawer
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          roomCode={room.code}
          myUid={myUid}
          myName={progress.displayName}
          myAvatar={progress.avatarId}
          isHost={isHost}
          chatEnabled={chatEnabled}
          wordFilters={wordFilters}
          onToggleChatEnabled={setChatEnabled}
        />
        {broadcastSessionPayload && (
          <BroadcastControlsModal
            open={broadcastOpen}
            onClose={() => setBroadcastOpen(false)}
            session={broadcastSessionPayload}
            onOpenWatchView={(id) => onOpenWatch?.(id)}
            onConfigSaved={(cfg) => {
              setBroadcastConfig({
                title: cfg.title,
                isPublic: cfg.isPublic,
                showQuestion: cfg.showQuestion,
                showAnswers: cfg.showAnswers,
                showChat: cfg.showChat,
                showLeaderboard: cfg.showLeaderboard,
              });
              setBroadcastLive(cfg.active);
            }}
          />
        )}
      </div>
    );
  }

  // --- VIEW 4: FINAL PODIUM & RESULTS ---
  const winner = rankedPlayers[0] || null;
  const myRank = Math.max(1, rankedPlayers.findIndex((p) => p.uid === myUid) + 1);
  const myXpEarned = me
    ? getMultiplayerXpReward({
        rank: myRank,
        totalPlayers: Math.max(1, rankedPlayers.length),
        score: me.score,
        correctCount: me.correctCount,
        mode: room.mode,
      })
    : 0;

  const shareSummaryText = `Aku finis #${myRank} di ${room.mode === 'duel' ? '1 VS 1 Duel' : 'Room Party'} HAH?! dengan skor ${me?.score ?? 0} (${me?.correctCount ?? 0}/${room.questionCount} benar)! Ayo tanding ulang di ${window.location.origin}/?challenge=${me?.score ?? 0}`;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className={`rounded-3xl border-2 border-slate-800 p-7 text-center space-y-3 ${roomTvThemeClass ? `${roomTvThemeClass} text-white` : 'bg-[#111827] text-white'}`}>
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FACC15] text-[#111827] flex items-center justify-center">
          <Trophy className="w-8 h-8" />
        </div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#FACC15]">
          {room.mode === 'duel' ? 'Hasil 1 VS 1 Duel' : 'Podium Room Party'} · {room.code}
        </p>
        <h1 className="font-display font-extrabold text-2xl md:text-3xl">
          {winner
            ? winner.uid === myUid
              ? 'Kamu Juara 1!'
              : `${winner.displayName} Menang!`
            : 'Pertandingan Selesai!'}
        </h1>
        {me && (
          <p className="text-sm text-slate-300">
            Peringkat kamu: <strong>#{myRank}</strong> · Skor: <strong>{me.score}</strong> · Bonus: <strong className="text-[#FACC15]">+{myXpEarned} XP</strong>
          </p>
        )}
      </div>

      <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-3 hah-card-shadow-soft">
        <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
          Klasemen Akhir
        </h2>
        <div className="space-y-2.5">
          {rankedPlayers.map((p, idx) => {
            const app = getPlayerApp(p.uid);
            const pTheme = getPlayerProfileThemeClass(app, adminCosmetics);
            return (
            <div
              key={p.uid}
              className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 ${
                pTheme
                  ? `${pTheme} ${idx === 0 ? 'border-[#FACC15]' : 'border-slate-300/70 dark:border-slate-600/70'}`
                  : idx === 0
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-[#FACC15]'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 font-display font-extrabold text-base opacity-70">
                  #{idx + 1}
                </span>
                <FramedAvatar avatarId={p.avatarId} photoUrl={avatarMap[p.uid]} size="md" appearance={app} adminCosmetics={adminCosmetics} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="font-bold text-sm truncate">
                      {p.displayName} {p.uid === myUid ? '(Kamu)' : ''}
                    </p>
                    <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                    <PlayerTitleBadge uid={p.uid} />
                  </div>
                  <p className="text-xs opacity-75">
                    {p.correctCount}/{room.questionCount} benar · Max combo {p.maxCombo}x
                  </p>
                </div>
              </div>
              <span className="font-display font-extrabold text-lg text-[#2563EB] dark:text-[#60A5FA]">
                {p.score}
              </span>
            </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => {
            setActiveRoomCode(null);
            setRoom(null);
            setPlayers([]);
            setErrorMsg(null);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm py-3.5 hah-card-shadow-yellow hah-btn-press cursor-pointer"
        >
          <Swords className="w-4 h-4" />
          Main Lagi
        </button>
        <button
          type="button"
          onClick={() => copyText(shareSummaryText, 'result')}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2563EB] text-white font-display font-extrabold text-sm py-3.5 hah-card-shadow-blue hah-btn-press cursor-pointer"
        >
          {copiedType === 'result' ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
          {copiedType === 'result' ? 'Tersalin!' : 'Salin Hasil'}
        </button>
        <button
          type="button"
          onClick={onBackToModes}
          className="rounded-2xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold text-sm py-3.5 cursor-pointer"
        >
          Semua Mode
        </button>
      </div>
    </div>
  );
};
