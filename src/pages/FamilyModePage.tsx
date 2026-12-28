import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Clock,
  Copy,
  Crown,
  Keyboard,
  ListChecks,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Send,
  Shuffle,
  SkipForward,
  Smartphone,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trophy,
  Tv,
  UserPlus,
  Users,
  Volume2,
  XCircle,
} from 'lucide-react';
import { CategoryId, Difficulty, PlayerProgress, Question } from '../types';
import {
  FamilyAnswer,
  FamilyAnswerMode,
  FamilyBuzz,
  FamilyGameVariant,
  FamilyPlayer,
  FamilyPowerUpId,
  FamilyReaction,
  FamilyReactionEmoji,
  FamilyRoom,
  FamilyRoomHistoryEntry,
  FamilyTeamId,
  FamilyVote,
} from '../types/family';
import { AVATAR_OPTIONS, CATEGORY_META } from '../game/engine';
import {
  computeFamilyAwards,
  computeTeamStandings,
  FAMILY_ALLOWED_REACTIONS,
  FAMILY_GAME_VARIANTS,
  FAMILY_POWERUPS,
  FAMILY_PRESETS,
  FAMILY_TEAM_META,
  FAMILY_TEAM_ORDER,
  isDoublePointsRound,
  isTypedAnswerMatch,
  loadFamilyHistory,
  pickFiftyFiftyEliminated,
  sortFamilyPlayers,
  tallyVotes,
} from '../game/family';
import { normalizeRoomCode } from '../game/multiplayer';
import {
  playBellSound,
  playClickSound,
  playCorrectSound,
  playFinishSound,
  playWrongSound,
} from '../game/sound';
import {
  addFamilyBonusTime,
  adjustFamilyPlayerScore,
  advanceClueStage,
  advanceFamilyRound,
  assignFamilyPlayerTeam,
  awardLateOverridePoint,
  buildFamilyJoinUrl,
  castFamilyVote,
  createFamilyRoom,
  emitFamilySound,
  explodeFamilyBomb,
  finishFamilyRoom,
  getFamilyHostToken,
  getOrCreateFamilyDeviceId,
  joinFamilyRoom,
  judgeBuzzerWinner,
  judgeYouTubeBuzzerWinner,
  passFamilyBomb,
  pressFamilyBuzzer,
  rematchFamilyRoom,
  resolveFamilyQuestion,
  resumeYouTubeBuzzerRound,
  revealCurrentFamilyRound,
  scoreAndRevealMcqOrTyping,
  sendFamilyReaction,
  setFamilyYouTubePlaying,
  setPlayerWager,
  spinFamilyWheel,
  startFamilyGame,
  submitFamilyAnswer,
  submitPollVote,
  subscribeFamilyAnswers,
  subscribeFamilyBuzzes,
  subscribeFamilyPlayers,
  subscribeFamilyReactions,
  subscribeFamilyRoom,
  subscribeFamilyVotes,
  toggleFamilyPause,
  toggleWagerPhase,
  updateFamilyYouTubeSettings,
  updateFamilyYouTubeVideo,
  useFamilyPowerUp,
} from '../lib/familyService';
import {
  extractYouTubeVideoId,
  formatPointDelta,
  parseCustomPointDelta,
} from '../game/youtubeHelper';
import {
  FamilyAiDifficulty,
  FamilyCustomQuestion,
  FamilySoundEffect,
} from '../types/family';
import {
  buildProgressiveClues,
  clampWager,
  createPollQuestionItem,
  detectLeaderComeback,
  loadCustomDecks,
  saveCustomDecks,
  tallyPollVotes,
} from '../game/familyExtras';
import {
  playFamilySound,
  speakFamilyText,
  stopFamilySpeech,
} from '../game/familyAudio';
import { FamilyWheelOfLuck } from '../components/family/FamilyWheelOfLuck';
import { FamilyConfetti } from '../components/family/FamilyConfetti';
import { FamilyCustomDeckEditor } from '../components/family/FamilyCustomDeckEditor';
import { FamilySoundboard } from '../components/family/FamilySoundboard';
import { FamilyHostRemote } from '../components/family/FamilyHostRemote';
import { FamilyYouTubePlayer } from '../components/family/FamilyYouTubePlayer';
import { HostSoundboardBar, FloatingEmojiLayer } from '../components/HostSoundboardBar';
import { TeamBattlePanel } from '../components/TeamBattlePanel';
import { fetchPlaylistByCode } from '../lib/playlistService';
import { sanitizePlaylistCode } from '../game/featuresStore';
import { AvatarBadge } from '../components/AvatarBadge';
import { PlayerTitleBadge } from '../components/PlayerTitleBadge';
import { FlagIcon } from '../components/FlagIcon';
import { QuestionFormulaHint } from '../components/QuestionFormulaHint';
import { InviteFriendModal } from '../components/InviteFriendModal';
import { fetchSyncedAvatarUrl } from '../lib/avatarStorageService';
import { isSafeHttpsAvatarUrl, usePlayerAvatars } from '../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  getPlayerProfileThemeClass,
  getTvThemeClass,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from '../components/PlayerCosmeticUI';

interface FamilyModePageProps {
  allQuestions: Question[];
  progress: PlayerProgress;
  soundEnabled: boolean;
  userUid?: string;
  initialRoomCode?: string;
  onExit: () => void;
  onOpenWatch: (roomCode: string) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const ANSWER_MODES: Array<{ id: FamilyAnswerMode; label: string; desc: string; icon: React.ReactNode }> = [
  {
    id: 'buzzer',
    label: 'Tombol Bel',
    desc: 'Duluan tekan bel, jawab lisan di dunia nyata, lalu voting Betul/Salah!',
    icon: <BellRing className="w-5 h-5" />,
  },
  {
    id: 'mcq',
    label: 'Pilihan Ganda',
    desc: 'Balapan pilih A / B / C / D langsung dari layar HP masing-masing.',
    icon: <ListChecks className="w-5 h-5" />,
  },
  {
    id: 'typing',
    label: 'Jawab Ngetik',
    desc: 'Ketik jawaban cepat di HP! Otomatis dicek & bisa divoting kalau typo.',
    icon: <Keyboard className="w-5 h-5" />,
  },
  {
    id: 'mix',
    label: 'Campuran',
    desc: 'Bergantian tiap ronde: Bel → Pilihan Ganda → Ngetik.',
    icon: <Shuffle className="w-5 h-5" />,
  },
];

const AVATAR_CHOICES = AVATAR_OPTIONS.slice(0, 6).map((a) => a.id);

export const FamilyModePage: React.FC<FamilyModePageProps> = ({
  allQuestions,
  progress,
  soundEnabled,
  userUid = '',
  initialRoomCode = '',
  onExit,
  onOpenWatch,
}) => {
  const tvRef = useRef<HTMLDivElement | null>(null);
  const lastBuzzRef = useRef<string>('');
  const deviceId = useMemo(() => getOrCreateFamilyDeviceId(), []);

  // View state: hub | hostConfig | roomHost | roomPlayer | remoteHost
  const initialRemoteParam = useMemo(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return normalizeRoomCode(params.get('remote') || '');
    } catch {
      return '';
    }
  }, []);
  const [role, setRole] = useState<'hub' | 'hostConfig' | 'roomHost' | 'roomPlayer' | 'remoteHost'>(
    initialRemoteParam ? 'remoteHost' : 'hub'
  );
  const [roomCode, setRoomCode] = useState<string>(normalizeRoomCode(initialRoomCode));

  // Host creation config
  const [roomTitle, setRoomTitle] = useState('Malam Kuis Keluarga');
  const [category, setCategory] = useState<CategoryId | 'semua'>('semua');
  const [difficulty, setDifficulty] = useState<Difficulty | 'semua'>('semua');
  const [answerMode, setAnswerMode] = useState<FamilyAnswerMode>('buzzer');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [unlimitedTime, setUnlimitedTime] = useState<boolean>(false);
  const [durationSec, setDurationSec] = useState<number>(30);
  const [showOptionsOnTv, setShowOptionsOnTv] = useState<boolean>(true);
  // Additive Host Config options
  const [gameVariant, setGameVariant] = useState<FamilyGameVariant>('classic');
  const [doublePointsFinal, setDoublePointsFinal] = useState<boolean>(true);
  const [powerUpsEnabled, setPowerUpsEnabled] = useState<boolean>(true);
  const [teamCount, setTeamCount] = useState<number>(2);
  const [maxLives, setMaxLives] = useState<number>(3);
  const [wagerFinalEnabled, setWagerFinalEnabled] = useState<boolean>(false);
  const [aiDifficulty, setAiDifficulty] = useState<FamilyAiDifficulty>('sedang');
  const [customQuestions, setCustomQuestions] = useState<FamilyCustomQuestion[]>(() => loadCustomDecks());
  const [customOnly, setCustomOnly] = useState<boolean>(false);
  // YouTube Quiz (Bel + Lisan) config & live draft states
  const [youtubeUrl, setYoutubeUrl] = useState<string>('');
  const [youtubePtsCorrect, setYoutubePtsCorrect] = useState<number>(100);
  const [youtubePtsWrong, setYoutubePtsWrong] = useState<number>(-50);
  const [youtubeAllowPlayerQueue, setYoutubeAllowPlayerQueue] = useState<boolean>(true);
  const [ytLinkDraft, setYtLinkDraft] = useState<string>('');
  const [ytPtsCorrectDraft, setYtPtsCorrectDraft] = useState<number>(100);
  const [ytPtsWrongDraft, setYtPtsWrongDraft] = useState<number>(-50);
  const [ytAllowQueueDraft, setYtAllowQueueDraft] = useState<boolean>(true);
  const [ytBusy, setYtBusy] = useState<boolean>(false);
  const [ytNotice, setYtNotice] = useState<string | null>(null);
  const [ytManualMode, setYtManualMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('hah_yt_manual_mode') === '1';
    } catch {
      return false;
    }
  });
  const [ytSelectedPlayerId, setYtSelectedPlayerId] = useState<string>('');
  const [ytCustomDelta, setYtCustomDelta] = useState<string>('');
  const [historyList, setHistoryList] = useState<FamilyRoomHistoryEntry[]>(() => loadFamilyHistory());
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [plImportCode, setPlImportCode] = useState<string>('');
  const [plImportBusy, setPlImportBusy] = useState<boolean>(false);
  const [plImportMsg, setPlImportMsg] = useState<string | null>(null);

  // Player join form
  const [joinCode, setJoinCode] = useState<string>(normalizeRoomCode(initialRoomCode));
  const [playerName, setPlayerName] = useState<string>(progress.displayName || 'Pemain');
  const [playerAvatar, setPlayerAvatar] = useState<string>(progress.avatarId || 'petir');

  // Active room data
  const [room, setRoom] = useState<FamilyRoom | null>(null);
  const [players, setPlayers] = useState<FamilyPlayer[]>([]);
  const [buzzes, setBuzzes] = useState<FamilyBuzz[]>([]);
  const [answers, setAnswers] = useState<FamilyAnswer[]>([]);
  const [votes, setVotes] = useState<FamilyVote[]>([]);
  const [reactions, setReactions] = useState<FamilyReaction[]>([]);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [remainingSec, setRemainingSec] = useState<number>(0);
  const [boardTab, setBoardTab] = useState<'individu' | 'tim'>('individu');
  const [rxCooldown, setRxCooldown] = useState(false);

  // Additive live TV / game-show states
  const [autoTtsEnabled, setAutoTtsEnabled] = useState(false);
  const [showWheelPanel, setShowWheelPanel] = useState(false);
  const [wheelSpinning, setWheelSpinning] = useState(false);
  const [comebackBanner, setComebackBanner] = useState<string | null>(null);
  const [bombRemainingSec, setBombRemainingSec] = useState<number>(0);
  const [wagerDraft, setWagerDraft] = useState<number>(0);
  const [wagerSaved, setWagerSaved] = useState(false);
  const [pollVotedId, setPollVotedId] = useState<string>('');
  const lastSoundIdRef = useRef<string>('');
  const lastLeaderIdRef = useRef<string | null>(null);
  const lastTtsKeyRef = useRef<string>('');
  const bombExplodedRoundRef = useRef<number>(-1);

  // Local player round inputs
  const [typedInput, setTypedInput] = useState('');
  const [estimateInput, setEstimateInput] = useState('');
  const [submittedRound, setSubmittedRound] = useState<number>(-1);
  const [myVote, setMyVote] = useState<'yes' | 'no' | null>(null);
  const [hiddenMcqIndices, setHiddenMcqIndices] = useState<number[]>([]);

  useEffect(() => {
    if (initialRoomCode) {
      setJoinCode(normalizeRoomCode(initialRoomCode));
    }
  }, [initialRoomCode]);

  useEffect(() => {
    if (role === 'hub') {
      setHistoryList(loadFamilyHistory());
    }
  }, [role]);

  // Subscribe to active room
  useEffect(() => {
    if (!roomCode || (role !== 'roomHost' && role !== 'roomPlayer')) return;
    const u1 = subscribeFamilyRoom(roomCode, setRoom);
    const u2 = subscribeFamilyPlayers(roomCode, setPlayers);
    const u3 = subscribeFamilyBuzzes(roomCode, setBuzzes);
    const u4 = subscribeFamilyAnswers(roomCode, setAnswers);
    const u5 = subscribeFamilyVotes(roomCode, setVotes);
    const u6 = subscribeFamilyReactions(roomCode, setReactions);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
    };
  }, [roomCode, role]);

  // Play dramatic bell chime when someone wins buzzer
  useEffect(() => {
    if (!room?.buzzerWinnerId) {
      lastBuzzRef.current = '';
      return;
    }
    const key = `${room.currentIndex}_${room.buzzerWinnerId}_${room.buzzerWinnerAtMs}`;
    if (key !== lastBuzzRef.current) {
      lastBuzzRef.current = key;
      playBellSound(soundEnabled);
    }
  }, [room?.currentIndex, room?.buzzerWinnerId, room?.buzzerWinnerAtMs, soundEnabled]);

  // Persist custom family questions to localStorage
  useEffect(() => {
    saveCustomDecks(customQuestions);
  }, [customQuestions]);

  // Play remote soundboard/game-show sound events synced from Firestore
  useEffect(() => {
    const evt = room?.soundEvent;
    if (!evt || !evt.id) return;
    if (evt.id === lastSoundIdRef.current) return;
    lastSoundIdRef.current = evt.id;
    if (Date.now() - evt.atMs < 8000) {
      playFamilySound(evt.kind, soundEnabled);
    }
  }, [room?.soundEvent?.id, room?.soundEvent?.atMs, soundEnabled]);

  // Pass-the-Bomb countdown ticker (Host triggers explode when fuse hits 0)
  useEffect(() => {
    if (!room || room.phase !== 'question' || room.currentRoundMode !== 'bomb' || !room.bombDeadlineMs) {
      setBombRemainingSec(0);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((room.bombDeadlineMs! - Date.now()) / 1000));
      setBombRemainingSec(rem);
      if (
        rem === 0 &&
        role === 'roomHost' &&
        !room.paused &&
        bombExplodedRoundRef.current !== room.currentIndex
      ) {
        bombExplodedRoundRef.current = room.currentIndex;
        const holder = players.find((p) => p.id === room.bombHolderId);
        explodeFamilyBomb(room, holder).catch(() => {});
      }
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [room?.phase, room?.currentRoundMode, room?.bombDeadlineMs, room?.currentIndex, room?.paused, room?.bombHolderId, role, players]);

  // Reset local inputs on new round
  useEffect(() => {
    setTypedInput('');
    setEstimateInput('');
    setSubmittedRound(-1);
    setMyVote(null);
    setHiddenMcqIndices([]);
    setPollVotedId('');
    setWagerSaved(false);
    bombExplodedRoundRef.current = -1;
  }, [room?.currentIndex, room?.phase === 'waiting']);

  // Keep YouTube live point settings synced with room document
  useEffect(() => {
    if (!room || room.gameVariant !== 'youtube_quiz') return;
    setYtPtsCorrectDraft(room.youtubePointsCorrect ?? 100);
    setYtPtsWrongDraft(room.youtubePointsWrong ?? -50);
    setYtAllowQueueDraft(room.youtubeAllowPlayerQueue ?? true);
  }, [
    room?.code,
    room?.gameVariant,
    room?.youtubePointsCorrect,
    room?.youtubePointsWrong,
    room?.youtubeAllowPlayerQueue,
  ]);

  // Keep manual target player defaulted to the buzzer winner (or first player)
  useEffect(() => {
    if (!room || room.gameVariant !== 'youtube_quiz') return;
    if (room.buzzerWinnerId && players.some((p) => p.id === room.buzzerWinnerId)) {
      setYtSelectedPlayerId(room.buzzerWinnerId);
      return;
    }
    setYtSelectedPlayerId((prev) =>
      prev && players.some((p) => p.id === prev) ? prev : players[0]?.id || ''
    );
  }, [room?.gameVariant, room?.buzzerWinnerId, players]);

  const toggleYtManualMode = () => {
    setYtManualMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('hah_yt_manual_mode', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      setYtNotice(
        next
          ? 'Mode Manual Penuh aktif: kontrol Pause/Play video sepenuhnya manual!'
          : 'Mode Otomatis Bel aktif: menekan bel mengirim perintah pause ke video.'
      );
      return next;
    });
  };

  // Celebrate game end
  useEffect(() => {
    if (room?.phase === 'finished') {
      playFinishSound(soundEnabled, true);
      setHistoryList(loadFamilyHistory());
    }
  }, [room?.phase, soundEnabled]);

  // Countdown ticker (respects pause & bonusTimeSec)
  useEffect(() => {
    if (!room || room.phase !== 'question' || room.durationSec <= 0) {
      const eff = room && room.durationSec > 0 ? room.durationSec + (room.bonusTimeSec || 0) : 0;
      setRemainingSec(eff);
      return;
    }
    const effDuration = room.durationSec + (room.bonusTimeSec || 0);
    if (room.paused) {
      const refNow = room.pausedAtMs || Date.now();
      const elapsed = Math.max(0, (refNow - room.roundStartedAtMs) / 1000);
      setRemainingSec(Math.max(0, Math.ceil(effDuration - elapsed)));
      return;
    }
    const tick = () => {
      const elapsed = Math.max(0, (Date.now() - room.roundStartedAtMs) / 1000);
      setRemainingSec(Math.max(0, Math.ceil(effDuration - elapsed)));
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [room?.phase, room?.durationSec, room?.bonusTimeSec, room?.roundStartedAtMs, room?.paused, room?.pausedAtMs]);

  const sortedPlayers = useMemo(() => sortFamilyPlayers(players), [players]);
  const playerAvatarMap = usePlayerAvatars([
    userUid || undefined,
    ...players.map((p) => p.uid),
  ]);
  const { appearanceMap: playerAppearanceMap, adminCosmetics } = usePublicAppearances([
    userUid || undefined,
    ...players.map((p) => p.uid),
  ]);
  const getPlayerApp = (uid?: string | null, isMe = false) =>
    resolvePlayerAppearance({
      uid,
      isMe,
      appearanceMap: playerAppearanceMap,
      localUserUid: userUid,
    });
  const tvThemeClass = getTvThemeClass(getPlayerApp(userUid, true), adminCosmetics);
  const teamStandings = useMemo(
    () => computeTeamStandings(players, room?.teamCount || teamCount),
    [players, room?.teamCount, teamCount]
  );
  const familyAwards = useMemo(() => computeFamilyAwards(sortedPlayers), [sortedPlayers]);
  const recentReactions = useMemo(() => {
    const cutoff = Date.now() - 6000;
    return reactions.filter((r) => r.createdAtMs >= cutoff).slice(-6);
  }, [reactions]);
  const me = useMemo(() => players.find((p) => p.id === deviceId) || null, [players, deviceId]);
  const myRank = useMemo(() => {
    const idx = sortedPlayers.findIndex((p) => p.id === deviceId);
    return idx >= 0 ? idx + 1 : null;
  }, [sortedPlayers, deviceId]);

  const currentQuestion = useMemo(() => {
    if (!room) return null;
    if (room.currentRoundMode === 'poll') {
      return createPollQuestionItem(
        room.currentIndex,
        room.pollPrompt || 'Siapa yang paling seru di keluarga ini?'
      ) as unknown as Question;
    }
    const id = room.questionIds[room.currentIndex];
    return resolveFamilyQuestion(room, id, allQuestions);
  }, [room, allQuestions]);

  // Detect leader comeback banner when #1 strictly changes
  useEffect(() => {
    if (!room || room.phase === 'waiting' || sortedPlayers.length < 2) {
      if (room?.phase === 'waiting') lastLeaderIdRef.current = null;
      return;
    }
    const top = sortedPlayers[0];
    if (!lastLeaderIdRef.current && top && top.score > 0) {
      lastLeaderIdRef.current = top.id;
      return;
    }
    const newcomer = detectLeaderComeback(lastLeaderIdRef.current, sortedPlayers);
    if (newcomer) {
      lastLeaderIdRef.current = newcomer.id;
      setComebackBanner(`🔥 COMEBACK! ${newcomer.displayName} sekarang memimpin!`);
      const t = window.setTimeout(() => setComebackBanner(null), 4500);
      return () => window.clearTimeout(t);
    }
  }, [sortedPlayers, room?.phase]);

  // Auto-TTS reader on TV when enabled
  useEffect(() => {
    if (role !== 'roomHost' || !autoTtsEnabled || !room) return;
    if (room.phase === 'question' && currentQuestion) {
      const key = `q_${room.currentIndex}`;
      if (lastTtsKeyRef.current !== key) {
        lastTtsKeyRef.current = key;
        const text =
          room.currentRoundMode === 'truefalse' && room.currentQuestionStatement
            ? `${currentQuestion.question}. ${room.currentQuestionStatement}`
            : currentQuestion.question;
        speakFamilyText(text, true);
      }
    } else if (room.phase === 'buzzed' && room.buzzerWinnerName) {
      const key = `b_${room.currentIndex}_${room.buzzerWinnerId}`;
      if (lastTtsKeyRef.current !== key) {
        lastTtsKeyRef.current = key;
        speakFamilyText(`${room.buzzerWinnerName} menekan bel pertama!`, true);
      }
    } else if (room.phase === 'finished' && sortedPlayers[0]) {
      const key = `f_${room.code}`;
      if (lastTtsKeyRef.current !== key) {
        lastTtsKeyRef.current = key;
        speakFamilyText(
          `Selamat! Juara keluarga adalah ${sortedPlayers[0].displayName} dengan ${sortedPlayers[0].score} poin!`,
          true
        );
      }
    }
    return () => {
      if (!autoTtsEnabled) stopFamilySpeech();
    };
  }, [role, autoTtsEnabled, room?.phase, room?.currentIndex, room?.buzzerWinnerId, room?.buzzerWinnerName, currentQuestion, sortedPlayers]);

  const roundAnswers = useMemo(
    () => (room ? answers.filter((a) => a.roundIndex === room.currentIndex) : []),
    [answers, room?.currentIndex]
  );

  const pollTally = useMemo(() => {
    if (!room || room.currentRoundMode !== 'poll') return [];
    return tallyPollVotes(roundAnswers, room.currentIndex, players);
  }, [room, roundAnswers, players]);

  const clueView = useMemo(() => {
    if (!room || room.currentRoundMode !== 'clue' || !currentQuestion) return null;
    return buildProgressiveClues(
      {
        question: currentQuestion.question,
        options: currentQuestion.options,
        answerIndex: currentQuestion.correctIndex,
        category: currentQuestion.category,
        explanation: currentQuestion.explanation,
      },
      room.clueStage || 1
    );
  }, [room, currentQuestion]);

  const myAnswer = useMemo(
    () => roundAnswers.find((a) => a.playerId === deviceId) || null,
    [roundAnswers, deviceId]
  );

  const buzzerVoteStats = useMemo(() => {
    if (!room || !room.buzzerWinnerId) return { yes: 0, no: 0, total: 0, verdict: 'tie' as const };
    return tallyVotes(votes, room.buzzerWinnerId, room.currentIndex);
  }, [votes, room?.buzzerWinnerId, room?.currentIndex]);

  const isHostAuthorized = useMemo(() => {
    if (!room) return role === 'roomHost';
    return role === 'roomHost' || getFamilyHostToken(room.code) === room.hostToken;
  }, [room, role]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const { code } = await createFamilyRoom({
        title: roomTitle,
        hostName: playerName || progress.displayName,
        category,
        difficulty,
        answerMode,
        durationSec: unlimitedTime ? 0 : durationSec,
        questionCount,
        showOptionsOnTv,
        questionPool: allQuestions,
        gameVariant,
        doublePointsFinal,
        powerUpsEnabled,
        teamCount,
        maxLives,
        wagerFinalEnabled,
        aiDifficulty,
        customQuestions: customQuestions.length > 0 ? customQuestions : undefined,
        customOnly: customOnly && customQuestions.length >= 3,
        ...(gameVariant === 'youtube_quiz'
          ? {
              youtubeUrl: youtubeUrl.trim(),
              youtubePointsCorrect: Number.isFinite(youtubePtsCorrect) ? youtubePtsCorrect : 100,
              youtubePointsWrong: Number.isFinite(youtubePtsWrong) ? youtubePtsWrong : -50,
              youtubeAllowPlayerQueue,
            }
          : {}),
      });
      setRoomCode(code);
      setJoinCode(code);
      setBoardTab(gameVariant === 'team' ? 'tim' : 'individu');
      setShowWheelPanel(gameVariant === 'wheel');
      setRole('roomHost');
      playClickSound(soundEnabled);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat room Mode Keluarga.');
    } finally {
      setBusy(false);
    }
  };

  const applyPreset = (presetId: string) => {
    const p = FAMILY_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    setCategory(p.category);
    setDifficulty(p.difficulty);
    setAnswerMode(p.answerMode);
    setGameVariant(p.gameVariant);
    setQuestionCount(p.questionCount);
    setUnlimitedTime(p.durationSec === 0);
    if (p.durationSec > 0) setDurationSec(p.durationSec);
    setDoublePointsFinal(p.doublePointsFinal);
    setPowerUpsEnabled(p.powerUpsEnabled);
    setTeamCount(p.teamCount);
    setMaxLives(p.maxLives);
    playClickSound(soundEnabled);
  };

  const speakCurrentQuestion = () => {
    try {
      if (!currentQuestion || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const text =
        room?.currentRoundMode === 'truefalse' && room.currentQuestionStatement
          ? `${currentQuestion.question}. ${room.currentQuestionStatement}`
          : currentQuestion.question;
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = 'id-ID';
      utt.rate = 0.96;
      window.speechSynthesis.speak(utt);
    } catch {
      // ignore if speech synthesis unavailable
    }
  };

  const handleSendReaction = async (emoji: FamilyReactionEmoji) => {
    if (!room || rxCooldown) return;
    setRxCooldown(true);
    await sendFamilyReaction({
      roomCode: room.code,
      playerId: me?.id || deviceId,
      senderName: me?.displayName || playerName || 'Pemain',
      emoji,
    }).catch(() => {});
    window.setTimeout(() => setRxCooldown(false), 900);
  };

  const handleUsePowerUp = async (powerUp: FamilyPowerUpId) => {
    if (!room || !me || !currentQuestion) return;
    if ((me.usedPowerUps || []).includes(powerUp)) return;
    if (powerUp === 'fifty') {
      if (room.currentRoundMode !== 'mcq') return;
      setHiddenMcqIndices(pickFiftyFiftyEliminated(currentQuestion.correctIndex, `${room.code}_${room.currentIndex}_${me.id}`));
    }
    await useFamilyPowerUp({
      room,
      player: me,
      powerUp,
      questionPool: allQuestions,
    });
    playClickSound(soundEnabled);
  };

  const handleEstimateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!room || !me || !estimateInput.trim()) return;
    const num = Number(estimateInput.replace(/,/g, '.'));
    if (!Number.isFinite(num)) return;
    setSubmittedRound(room.currentIndex);
    const isExact = typeof room.currentQuestionNumericAnswer === 'number' && Math.abs(num - room.currentQuestionNumericAnswer) < 0.001;
    await submitFamilyAnswer({
      roomCode: room.code,
      roundIndex: room.currentIndex,
      roundMode: 'estimate',
      player: me,
      numericGuess: num,
      usedDoublePoints: Boolean(me.activeDoublePoints),
      isAutoCorrect: isExact,
    });
    playClickSound(soundEnabled);
  };

  const handleTrueFalseAnswer = async (choice: boolean) => {
    if (!room || !me || myAnswer || submittedRound === room.currentIndex) return;
    setSubmittedRound(room.currentIndex);
    const isCorrect = typeof room.currentQuestionIsTrue === 'boolean' && choice === room.currentQuestionIsTrue;
    await submitFamilyAnswer({
      roomCode: room.code,
      roundIndex: room.currentIndex,
      roundMode: 'truefalse',
      player: me,
      tfChoice: choice,
      usedDoublePoints: Boolean(me.activeDoublePoints),
      isAutoCorrect: isCorrect,
    });
    if (isCorrect) playCorrectSound(soundEnabled, me.streak + 1);
    else playWrongSound(soundEnabled);
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeRoomCode(joinCode);
    if (norm.length !== 6) {
      setErrorMsg('Masukkan kode room 6 karakter dulu ya.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const myPhotoUrl = userUid ? await fetchSyncedAvatarUrl(userUid).catch(() => null) : null;
      await joinFamilyRoom({
        roomCode: norm,
        playerId: deviceId,
        displayName: playerName,
        avatarId: playerAvatar,
        ...(userUid ? { uid: userUid } : {}),
        ...(isSafeHttpsAvatarUrl(myPhotoUrl) ? { photoUrl: myPhotoUrl } : {}),
      });
      setRoomCode(norm);
      setRole('roomPlayer');
      playClickSound(soundEnabled);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal bergabung ke room keluarga.');
    } finally {
      setBusy(false);
    }
  };

  const handleBuzz = async () => {
    if (!room || !me || room.phase !== 'question') return;
    if (room.buzzerBlockedIds?.includes(me.id)) return;
    setYtNotice(null);
    try {
      const won = await pressFamilyBuzzer({ roomCode: room.code, player: me });
      if (won) playBellSound(soundEnabled);
      else playClickSound(soundEnabled);
    } catch (err) {
      setYtNotice(
        err instanceof Error
          ? `Gagal menekan bel: ${err.message}`
          : 'Gagal menekan bel. Periksa koneksi internet.'
      );
    }
  };

  const handlePasteYouTubeUrl = async (target: 'config' | 'live') => {
    setYtNotice(null);
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
        setYtNotice('Browser tidak mengizinkan baca clipboard otomatis. Silakan tekan tahan/Ctrl+V di kolom link.');
        return;
      }
      const clipText = (await navigator.clipboard.readText()).trim();
      if (!clipText) {
        setYtNotice('Clipboard masih kosong. Salin link YouTube terlebih dahulu.');
        return;
      }
      if (target === 'config') setYoutubeUrl(clipText);
      else setYtLinkDraft(clipText);
      const vid = extractYouTubeVideoId(clipText);
      if (vid) {
        setYtNotice(`Link berhasil ditempel (ID: ${vid}).`);
      } else {
        setYtNotice('Teks ditempel, tapi belum terlihat seperti link YouTube valid.');
      }
      playClickSound(soundEnabled);
    } catch {
      setYtNotice('Izin clipboard ditolak browser. Gunakan Ctrl+V atau tekan tahan untuk tempel.');
    }
  };

  const handleMcqAnswer = async (choiceIdx: number) => {
    if (!room || !me || !currentQuestion || myAnswer || submittedRound === room.currentIndex) return;
    setSubmittedRound(room.currentIndex);
    const isCorrect = choiceIdx === currentQuestion.correctIndex;
    await submitFamilyAnswer({
      roomCode: room.code,
      roundIndex: room.currentIndex,
      roundMode: 'mcq',
      player: me,
      selectedIndex: choiceIdx,
      isAutoCorrect: isCorrect,
    });
    if (isCorrect) playCorrectSound(soundEnabled, me.streak + 1);
    else playWrongSound(soundEnabled);
  };

  const handleTypingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!room || !me || !currentQuestion || !typedInput.trim()) return;
    setSubmittedRound(room.currentIndex);
    const correctOption = currentQuestion.options[currentQuestion.correctIndex];
    const isMatch = isTypedAnswerMatch(typedInput, correctOption);
    await submitFamilyAnswer({
      roomCode: room.code,
      roundIndex: room.currentIndex,
      roundMode: 'typing',
      player: me,
      typedText: typedInput.trim(),
      isAutoCorrect: isMatch,
    });
    playClickSound(soundEnabled);
  };

  const handleVote = async (verdict: 'yes' | 'no') => {
    if (!room || !me || !room.buzzerWinnerId || room.buzzerWinnerId === me.id) return;
    setMyVote(verdict);
    await castFamilyVote({
      roomCode: room.code,
      roundIndex: room.currentIndex,
      targetPlayerId: room.buzzerWinnerId,
      voterId: me.id,
      voterName: me.displayName,
      verdict,
    });
    playClickSound(soundEnabled);
  };

  const handleCopyCode = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const toggleTvFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await (tvRef.current || document.documentElement).requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // ignore
    }
  };

  // --- VIEW 0: HOST REMOTE CONTROL (HP) ---
  if (role === 'remoteHost') {
    return (
      <div className="max-w-lg mx-auto py-4">
        <FamilyHostRemote
          initialRoomCode={initialRemoteParam || joinCode || roomCode}
          questionPool={allQuestions}
          onClose={() => setRole('hub')}
        />
      </div>
    );
  }

  // --- VIEW 1: HUB ---
  if (role === 'hub') {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-block rounded-lg bg-[#FF5C8A] text-white px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider">
              Game Show Ruang Tamu · Tanpa Login
            </span>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-slate-900 dark:text-white">
              Mode Keluarga TV
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
              Tampilkan soal besar di layar TV / laptop, lalu semua anggota keluarga balapan menjawab dari HP masing-masing — pakai <strong>Tombol Bel (jawab lisan + voting Betul/Salah)</strong>, <strong>Pilihan Ganda</strong>, atau <strong>Ngetik</strong>!
            </p>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-bold cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-4 h-4" /> Semua Mode
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 px-4 py-3 text-sm font-semibold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Option 1: Host / TV */}
          <div className="rounded-3xl bg-[#111827] text-white border-2 border-slate-800 p-6 flex flex-col justify-between space-y-5 hah-card-shadow-soft">
            <div className="space-y-3">
              <span className="w-12 h-12 rounded-2xl bg-[#FACC15] text-[#111827] inline-flex items-center justify-center">
                <Tv className="w-6 h-6" />
              </span>
              <h2 className="font-display font-extrabold text-xl">Buat Room (Layar TV)</h2>
              <p className="text-sm text-slate-300">
                Cocok untuk laptop, proyektor, atau Smart TV di ruang tamu. Atur mode Bel, Pilihan Ganda, Ngetik, atau Campuran plus durasi kustom.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRole('hostConfig')}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-5 py-3.5 cursor-pointer hover:opacity-95"
            >
              <Play className="w-4 h-4 fill-current" /> Buat Room Keluarga
            </button>
          </div>

          {/* Option 2: Join from Phone */}
          <form
            onSubmit={handleJoinRoom}
            className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 flex flex-col justify-between space-y-4 hah-card-shadow-soft"
          >
            <div className="space-y-3">
              <span className="w-12 h-12 rounded-2xl bg-[#2563EB] text-white inline-flex items-center justify-center">
                <Smartphone className="w-6 h-6" />
              </span>
              <h2 className="font-display font-extrabold text-xl text-slate-900 dark:text-white">
                Gabung dari HP
              </h2>
              <input
                type="text"
                maxLength={6}
                placeholder="KODE 6 HURUF"
                value={joinCode}
                onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
                aria-label="Kode Room Keluarga"
                className="w-full rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-center font-display font-extrabold text-xl tracking-[0.22em] uppercase"
              />
              <input
                type="text"
                maxLength={24}
                placeholder="Nama kamu (contoh: Ayah, Dita)"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                aria-label="Nama Pemain Keluarga"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-semibold"
              />
              <div className="flex items-center gap-1.5 flex-wrap">
                {AVATAR_CHOICES.map((av) => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setPlayerAvatar(av)}
                    className={`rounded-xl p-1 border-2 cursor-pointer ${
                      playerAvatar === av ? 'border-[#2563EB] bg-blue-50 dark:bg-blue-950/60' : 'border-transparent'
                    }`}
                  >
                    <AvatarBadge avatarId={av} size="sm" />
                  </button>
                ))}
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2563EB] text-white font-display font-extrabold text-sm px-5 py-3.5 cursor-pointer disabled:opacity-60"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Users className="w-4 h-4" />}
              Masuk ke Room
            </button>
          </form>

          {/* Option 3: Watch TV Only */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 flex flex-col justify-between space-y-5 hah-card-shadow-soft">
            <div className="space-y-3">
              <span className="w-12 h-12 rounded-2xl bg-[#A855F7] text-white inline-flex items-center justify-center">
                <BellRing className="w-6 h-6" />
              </span>
              <h2 className="font-display font-extrabold text-xl text-slate-900 dark:text-white">
                Tonton di TV Saja
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Punya kode dari host? Buka layar TV fullscreen 16:9 (read-only) <strong>tanpa login Google</strong> dan tanpa ikut menjawab.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenWatch(joinCode || '')}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#A855F7] text-white font-display font-extrabold text-sm px-5 py-3.5 cursor-pointer hover:opacity-95"
            >
              <Tv className="w-4 h-4" /> Buka Layar TV
            </button>
          </div>
        </div>

        {/* Additive: Remote Host di HP entry card */}
        <div className="rounded-3xl bg-gradient-to-r from-[#111827] via-slate-900 to-[#1E3A8A] text-white border-2 border-slate-800 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-2xl bg-[#2563EB] text-[#FACC15] inline-flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h3 className="font-display font-extrabold text-base">
                Remote Kontrol Host di HP
              </h3>
              <p className="text-xs text-slate-300">
                Pegang kendali layar TV dari HP: mulai, jeda, putar roda, buka clue, soundboard, dan rematch instan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRole('remoteHost')}
            className="shrink-0 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-xs sm:text-sm px-5 py-3 cursor-pointer hover:opacity-95"
          >
            Buka Remote Host
          </button>
        </div>

        {/* Additive: Local Hall of Fame History */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#FACC15]" />
              <h3 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
                Riwayat Hall of Fame Keluarga
              </h3>
              <span className="text-xs font-bold text-slate-500">
                ({historyList.length} pertandingan tersimpan di perangkat ini)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {showHistory ? 'Tutup Riwayat' : 'Lihat Riwayat'}
            </button>
          </div>
          {showHistory && (
            historyList.length === 0 ? (
              <p className="text-xs text-slate-500">
                Belum ada pertandingan selesai. Selesaikan satu sesi Mode Keluarga TV untuk mencatat juaranya di sini!
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {historyList.slice(0, 9).map((h) => {
                  const vMeta = FAMILY_GAME_VARIANTS.find((v) => v.id === h.gameVariant);
                  return (
                    <div
                      key={`${h.roomCode}_${h.finishedAtMs}`}
                      className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display font-extrabold text-sm truncate">{h.title}</p>
                        <span className="text-[11px] font-bold text-slate-500 shrink-0">#{h.roomCode}</span>
                      </div>
                      <p className="text-xs font-bold text-[#2563EB] dark:text-sky-400">
                        Juara: {h.winnerName} · {h.winnerScore} poin
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {vMeta ? `${vMeta.emoji} ${vMeta.label}` : h.answerMode} · {h.playerCount} pemain · {h.questionCount} soal
                      </p>
                    </div>
                  );
                })}
              </div>
            )
          )}
        </div>
      </div>
    );
  }

  // --- VIEW 2: HOST CONFIG ---
  if (role === 'hostConfig') {
    return (
      <form
        onSubmit={handleCreateRoom}
        className="max-w-3xl mx-auto rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 sm:p-8 space-y-6 hah-card-shadow-soft"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 dark:text-white">
              Atur Room Mode Keluarga
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Pilih gaya menjawab, kategori, dan durasi kustom sebelum tampil di TV.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRole('hub')}
            className="shrink-0 whitespace-nowrap rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold cursor-pointer"
          >
            ← Kembali
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 px-4 py-3 text-sm font-semibold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#A855F7]" /> Preset Cepat 1-Klik
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {FAMILY_PRESETS.map((pr) => (
              <button
                key={pr.id}
                type="button"
                onClick={() => applyPreset(pr.id)}
                className="text-left rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-[#2563EB] p-3 cursor-pointer transition"
              >
                <p className="font-display font-extrabold text-xs text-slate-900 dark:text-white">
                  {pr.emoji} {pr.label}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{pr.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
            Judul Layar TV
          </label>
          <input
            type="text"
            maxLength={60}
            value={roomTitle}
            onChange={(e) => setRoomTitle(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-sm font-bold"
          />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Varian Mode Permainan TV (Baru + Klasik)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {FAMILY_GAME_VARIANTS.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setGameVariant(v.id);
                  if (v.id === 'marathon') setDoublePointsFinal(true);
                }}
                className={`text-left rounded-2xl p-3.5 border-2 transition cursor-pointer ${
                  gameVariant === v.id
                    ? 'border-[#FF5C8A] bg-pink-50 dark:bg-pink-950/40'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40'
                }`}
              >
                <p className="font-display font-extrabold text-sm text-slate-900 dark:text-white">
                  {v.emoji} {v.label}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">{v.desc}</p>
              </button>
            ))}
          </div>
          {gameVariant === 'team' && (
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Jumlah Tim:</span>
                {[2, 3, 4].map((tc) => (
                  <button
                    key={tc}
                    type="button"
                    onClick={() => setTeamCount(tc)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      teamCount === tc
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {tc} Tim
                  </button>
                ))}
              </div>
              <TeamBattlePanel
                teamCount={Math.min(4, Math.max(2, teamCount)) as 2 | 3 | 4}
                soundEnabled={soundEnabled}
              />
            </div>
          )}
          {gameVariant === 'survival_family' && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Jumlah Nyawa Awal:</span>
              {[1, 2, 3, 4, 5].map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setMaxLives(lv)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    maxLives === lv
                      ? 'bg-[#FF5C8A] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {lv} ❤️
                </button>
              ))}
            </div>
          )}
          {gameVariant === 'coop_ai' && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Tingkat Bot HAH?!:</span>
              {(['mudah', 'sedang', 'sulit'] as FamilyAiDifficulty[]).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setAiDifficulty(diff)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                    aiDifficulty === diff
                      ? 'bg-[#A855F7] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700'
                  }`}
                >
                  🤖 {diff}
                </button>
              ))}
            </div>
          )}
          {gameVariant === 'youtube_quiz' && (
            <div className="mt-2 rounded-2xl border-2 border-red-400/70 bg-red-50/70 dark:bg-red-950/30 p-4 space-y-3">
              <p className="text-xs font-extrabold text-red-700 dark:text-red-300">
                📺 Pengaturan YouTube Quiz (Bel &amp; Jawab Lisan)
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Tempel link video YouTube quiz (opsional, bisa diganti kapan saja di layar TV). Tersedia mode <strong>Otomatis Bel</strong> &amp; <strong>Manual Penuh</strong> (Putar/Pause, Betul/Salah, dan tombol +/− poin kapan saja)!
              </p>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Link Video YouTube Awal <span className="text-emerald-700 dark:text-emerald-400">(Opsional — boleh dikosongkan)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="Kosongkan jika mau diisi nanti setelah room dibuat..."
                    className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() => handlePasteYouTubeUrl('config')}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-700 dark:bg-white dark:text-slate-900 text-white font-bold text-xs px-3 py-2 cursor-pointer"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" /> Paste
                  </button>
                </div>
                {ytNotice && (
                  <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">{ytNotice}</p>
                )}
                {youtubeUrl.trim() ? (
                  <p className={`text-[11px] font-bold ${extractYouTubeVideoId(youtubeUrl) ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {extractYouTubeVideoId(youtubeUrl)
                      ? `✅ Video valid (ID: ${extractYouTubeVideoId(youtubeUrl)})`
                      : '⚠️ Link YouTube belum valid (atau kosongkan saja untuk diisi nanti).'}
                  </p>
                ) : (
                  <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                    ✅ Boleh dikosongkan — room tetap bisa langsung dibuat &amp; link diisi nanti di layar TV.
                  </p>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-[11px] font-bold">
                  <span>Poin BETUL (bisa + atau −)</span>
                  <input
                    type="number"
                    min={-500}
                    max={1000}
                    step={5}
                    value={youtubePtsCorrect}
                    onChange={(e) => setYoutubePtsCorrect(Number(e.target.value))}
                    className="w-full rounded-xl border border-emerald-400 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-extrabold text-emerald-700 dark:text-emerald-300"
                  />
                </label>
                <label className="space-y-1 text-[11px] font-bold">
                  <span>Poin SALAH (contoh: −50 atau 0)</span>
                  <input
                    type="number"
                    min={-500}
                    max={1000}
                    step={5}
                    value={youtubePtsWrong}
                    onChange={(e) => setYoutubePtsWrong(Number(e.target.value))}
                    className="w-full rounded-xl border border-rose-400 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-extrabold text-rose-700 dark:text-rose-300"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={youtubeAllowPlayerQueue}
                  onChange={(e) => setYoutubeAllowPlayerQueue(e.target.checked)}
                  className="w-4 h-4 accent-red-500"
                />
                Izinkan pemain ikut mengirim / mengganti link video YouTube dari HP
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] hover:bg-yellow-300 text-[#111827] border-2 border-[#111827] font-display font-extrabold text-sm px-5 py-3 cursor-pointer disabled:opacity-60"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Tv className="w-4 h-4" />}
                Buat Room YouTube Quiz Sekarang{youtubeUrl.trim() ? '' : ' (Link Boleh Kosong)'}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Pilih Cara Menjawab</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ANSWER_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setAnswerMode(m.id)}
                className={`text-left rounded-2xl p-4 border-2 transition cursor-pointer ${
                  answerMode === m.id
                    ? 'border-[#2563EB] bg-blue-50 dark:bg-blue-950/50'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center gap-2 font-display font-extrabold text-sm text-slate-900 dark:text-white">
                  <span className="text-[#2563EB]">{m.icon}</span> {m.label}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{m.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="space-y-1 text-xs font-bold">
            <span>Kategori</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryId | 'semua')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-semibold"
            >
              <option value="semua">Semua Kategori</option>
              {Object.values(CATEGORY_META).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-bold">
            <span>Tingkat Kesulitan</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty | 'semua')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-semibold"
            >
              <option value="semua">Semua Tingkat</option>
              <option value="mudah">Mudah</option>
              <option value="sedang">Sedang</option>
              <option value="sulit">Sulit</option>
            </select>
          </label>
          <label className="space-y-1 text-xs font-bold">
            <span>Jumlah Soal</span>
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-semibold"
            >
              {[5, 10, 15, 20, 30].map((n) => (
                <option key={n} value={n}>{n} Soal</option>
              ))}
            </select>
          </label>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <Clock className="w-4 h-4 text-[#2563EB]" /> Durasi per Soal
            </span>
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={unlimitedTime}
                onChange={(e) => setUnlimitedTime(e.target.checked)}
                className="w-4 h-4 accent-[#2563EB]"
              />
              Tanpa Batas Waktu
            </label>
          </div>
          {!unlimitedTime && (
            <>
              <div className="flex flex-wrap gap-1.5">
                {[10, 15, 20, 30, 45, 60, 90, 120].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setDurationSec(s)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      durationSec === s
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {s}d
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={5}
                max={120}
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                className="w-full accent-[#2563EB]"
              />
            </>
          )}
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={showOptionsOnTv}
              onChange={(e) => setShowOptionsOnTv(e.target.checked)}
              className="w-4 h-4 accent-[#2563EB]"
            />
            Tampilkan pilihan A–D di layar TV pada mode Pilihan Ganda
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={doublePointsFinal}
              onChange={(e) => setDoublePointsFinal(e.target.checked)}
              className="w-4 h-4 accent-[#FF5C8A]"
            />
            Babak Klimaks: 2× Poin otomatis di 3 soal terakhir
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={powerUpsEnabled}
              onChange={(e) => setPowerUpsEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#A855F7]"
            />
            Aktifkan Power-Up Pemain (50/50, 2× Poin, +10d, Lewati)
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={wagerFinalEnabled}
              onChange={(e) => setWagerFinalEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#FACC15]"
            />
            🎲 Taruhan Poin di Soal Terakhir (Final Jeopardy)
          </label>
        </div>

        <div className="rounded-2xl border border-indigo-300 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/30 p-3.5 space-y-2">
          <p className="text-xs font-extrabold text-indigo-800 dark:text-indigo-200">
            📦 Impor Playlist Soal Kustom (Kode 6 Karakter)
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              maxLength={6}
              value={plImportCode}
              onChange={(e) => setPlImportCode(sanitizePlaylistCode(e.target.value))}
              placeholder="Contoh: PL7K2M"
              className="flex-1 min-w-[140px] rounded-xl border border-indigo-200 bg-white dark:bg-slate-900 px-3 py-2 font-mono font-black uppercase text-xs"
            />
            <button
              type="button"
              disabled={plImportBusy}
              onClick={async () => {
                setPlImportMsg(null);
                const code = sanitizePlaylistCode(plImportCode);
                if (code.length < 4) {
                  setPlImportMsg('Masukkan kode 6 karakter yang valid.');
                  return;
                }
                setPlImportBusy(true);
                try {
                  const found = await fetchPlaylistByCode(code);
                  if (!found) {
                    setPlImportMsg(`Playlist "${code}" tidak ditemukan.`);
                    return;
                  }
                  const mapped: FamilyCustomQuestion[] = found.questions.slice(0, 15).map((q, idx) => ({
                    id: `pl_${found.code}_${idx}`,
                    question: q.question,
                    options: q.options,
                    answerIndex: q.correctIndex,
                    category: found.category,
                  }));
                  setCustomQuestions(mapped);
                  setCustomOnly(true);
                  setPlImportCode('');
                  setPlImportMsg(`✅ Berhasil memuat "${found.title}" (${mapped.length} soal)!`);
                } finally {
                  setPlImportBusy(false);
                }
              }}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
            >
              {plImportBusy ? 'Memuat...' : 'Muat Playlist'}
            </button>
          </div>
          {plImportMsg && <p className="text-[11px] font-bold text-indigo-800 dark:text-indigo-200">{plImportMsg}</p>}
        </div>

        <FamilyCustomDeckEditor
          questions={customQuestions}
          onChange={setCustomQuestions}
          customOnly={customOnly}
          onCustomOnlyChange={setCustomOnly}
        />

        <button
          type="submit"
          disabled={busy}
          className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] font-display font-extrabold text-base px-6 py-4 cursor-pointer disabled:opacity-60"
        >
          {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Tv className="w-5 h-5" />}
          Buka Layar TV & Buat Kode Room
        </button>
      </form>
    );
  }

  // --- LOADING ROOM ---
  if (!room) {
    return (
      <div className="max-w-md mx-auto rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 p-8 text-center space-y-4">
        <Loader2 className="w-8 h-8 mx-auto animate-spin text-[#2563EB]" />
        <p className="text-sm font-bold">Menghubungkan ke Room Keluarga {roomCode}…</p>
        <button
          type="button"
          onClick={() => setRole('hub')}
          className="rounded-xl bg-slate-200 dark:bg-slate-800 px-4 py-2 text-xs font-bold cursor-pointer"
        >
          Batal
        </button>
      </div>
    );
  }

  // --- VIEW 3: HOST / TV STAGE ---
  if (role === 'roomHost') {
    const joinUrl = buildFamilyJoinUrl(room.code);
    const variantMeta = FAMILY_GAME_VARIANTS.find((v) => v.id === (room.gameVariant || 'classic'));
    const isDoubleNow = isDoublePointsRound({
      roundIndex: room.currentIndex,
      questionCount: room.questionCount,
      doublePointsFinal: room.doublePointsFinal,
      gameVariant: room.gameVariant,
    });
    const roundBadge =
      room.currentRoundMode === 'youtube_buzzer' || room.gameVariant === 'youtube_quiz'
        ? '📺 YouTube Quiz (Bel + Lisan)'
        : room.currentRoundMode === 'buzzer'
          ? '🔔 Tombol Bel (Lisan + Voting)'
          : room.currentRoundMode === 'typing'
            ? '⌨️ Jawab Ngetik'
            : room.currentRoundMode === 'estimate'
              ? '🎯 Tebak Dekat (Angka)'
              : room.currentRoundMode === 'truefalse'
                ? '✅ Benar / Salah Kilat'
                : room.currentRoundMode === 'clue'
                  ? `🕵️ Petunjuk Tahap ${room.clueStage || 1}/3`
                  : room.currentRoundMode === 'bomb'
                    ? '💣 Jawab Estafet (Bom)'
                    : room.currentRoundMode === 'poll'
                      ? '📊 Voting Paling...'
                      : '🅰️ Pilihan Ganda';
    const winnerPlayer = players.find((p) => p.id === room.buzzerWinnerId);
    const totalFamilyScore = players.reduce((acc, p) => acc + p.score, 0);
    const isFinalRound = room.currentIndex === room.questionCount - 1;

    return (
      <div
        ref={tvRef}
        className={`relative min-h-[85vh] rounded-3xl p-5 sm:p-8 flex flex-col justify-between gap-6 border-2 border-slate-800 overflow-hidden ${
          tvThemeClass ? `${tvThemeClass} text-white` : 'bg-[#0B1120] text-white'
        }`}
      >
        <FamilyConfetti active={room.phase === 'finished'} />
        {comebackBanner && (
          <div className="rounded-2xl bg-gradient-to-r from-[#FF5C8A] via-[#A855F7] to-[#2563EB] px-5 py-3 text-center font-display font-extrabold text-base sm:text-lg text-white shadow-xl animate-pulse">
            {comebackBanner}
          </div>
        )}
        {/* Floating Live Emoji Reactions Overlay */}
        {recentReactions.length > 0 && (
          <div className="pointer-events-none fixed bottom-6 right-6 z-40 flex flex-col items-end gap-1.5">
            {recentReactions.map((rx) => (
              <div
                key={rx.id}
                className="rounded-2xl bg-[#111827]/90 border border-white/20 px-3 py-1.5 text-sm font-bold text-white shadow-lg flex items-center gap-2 animate-bounce"
              >
                <span className="text-xl">{rx.emoji}</span>
                <span className="text-xs text-slate-200 max-w-[110px] truncate">{rx.senderName}</span>
              </div>
            ))}
          </div>
        )}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setRole('hub')}
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer"
              aria-label="Kembali ke Hub"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#FACC15]">
                MODE KELUARGA · KODE {room.code}
              </p>
              <h1 className="font-display font-extrabold text-xl sm:text-3xl">{room.title}</h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopyCode(room.code)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Disalin!' : room.code}
            </button>
            <button
              type="button"
              onClick={() => {
                setAutoTtsEnabled((v) => {
                  const next = !v;
                  if (!next) stopFamilySpeech();
                  return next;
                });
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold cursor-pointer ${
                autoTtsEnabled ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              {autoTtsEnabled ? 'TTS ON' : 'TTS'}
            </button>
            <button
              type="button"
              onClick={() => setShowWheelPanel((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold cursor-pointer ${
                showWheelPanel ? 'bg-[#FACC15] text-[#111827]' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              🎡 Roda
            </button>
            <button
              type="button"
              onClick={() => onOpenWatch(room.code)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-bold cursor-pointer"
            >
              <Tv className="w-4 h-4" /> Layar TV Terpisah
            </button>
            <button
              type="button"
              onClick={toggleTvFullscreen}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3 py-2 text-xs font-bold cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              {isFullscreen ? 'Keluar' : 'Fullscreen'}
            </button>
          </div>
        </header>

        {room.phase === 'waiting' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center py-4">
            <div className="lg:col-span-5 flex flex-col items-center text-center space-y-4">
              <div className="p-4 rounded-3xl bg-white border-4 border-[#FACC15]">
                <QRCodeSVG value={joinUrl} size={185} level="M" />
              </div>
              <p className="font-display font-extrabold text-5xl tracking-[0.22em] text-[#FACC15]">
                {room.code}
              </p>
              {room.remotePin && (
                <div className="rounded-xl border border-blue-400/40 bg-blue-500/15 px-3.5 py-1.5 text-xs font-bold text-blue-200">
                  PIN Remote Host HP: <span className="font-mono text-sm font-black text-yellow-300 tracking-widest">{room.remotePin}</span>
                </div>
              )}
              <p className="text-xs text-slate-300">
                Scan QR dari HP keluarga atau buka <strong>/family</strong> lalu masukkan kode di atas. Tanpa login!
              </p>
            </div>
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-extrabold text-xl">
                  Pemain Bergabung ({sortedPlayers.length})
                </h2>
                <span className="text-xs font-bold text-[#FACC15]">
                  {room.questionCount} Soal · {room.durationSec > 0 ? `${room.durationSec}d` : 'Tanpa Batas'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5 min-h-[76px] rounded-2xl bg-white/5 border border-white/10 p-4">
                {sortedPlayers.length === 0 ? (
                  <p className="text-sm text-slate-400">Menunggu anggota keluarga gabung dari HP…</p>
                ) : (
                  sortedPlayers.map((p) => {
                    const photo = (p.uid ? playerAvatarMap[p.uid] : null) || p.photoUrl || null;
                    const app = getPlayerApp(p.uid, p.id === deviceId);
                    const pTheme = getPlayerProfileThemeClass(app, adminCosmetics);
                    return (
                      <span
                        key={p.id}
                        className={`inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 font-bold text-sm border border-white/15 ${
                          pTheme ? `${pTheme} text-slate-900 dark:text-white` : 'bg-white/10'
                        }`}
                      >
                        <FramedAvatar avatarId={p.avatarId} photoUrl={photo} size="sm" appearance={app} adminCosmetics={adminCosmetics} />
                        <span className="truncate">{p.displayName}</span>
                        <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                        {p.uid && <PlayerTitleBadge uid={p.uid} />}
                      </span>
                    );
                  })
                )}
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    setErrorMsg(null);
                    setYtNotice(null);
                    try {
                      await startFamilyGame(room, allQuestions, players);
                    } catch (err) {
                      const msg = err instanceof Error ? err.message : 'Gagal memulai permainan.';
                      setErrorMsg(msg);
                      setYtNotice(msg);
                    }
                  }}
                  disabled={room.gameVariant !== 'youtube_quiz' && sortedPlayers.length === 0}
                  className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-base px-6 py-4 cursor-pointer disabled:opacity-40"
                >
                  <Play className="w-5 h-5 fill-current" />{' '}
                  {room.gameVariant === 'youtube_quiz'
                    ? 'Buka Layar YouTube Quiz!'
                    : 'Mulai Permainan Keluarga!'}
                </button>
                {userUid && (
                  <button
                    type="button"
                    onClick={() => setInviteOpen(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#A855F7] hover:bg-purple-600 text-white font-display font-extrabold text-sm px-5 py-4 cursor-pointer"
                  >
                    <UserPlus className="w-5 h-5" /> Undang Teman
                  </button>
                )}
              </div>
              {room.gameVariant === 'youtube_quiz' && (
                <div className="rounded-2xl border border-red-400/40 bg-red-950/30 p-4 space-y-2">
                  <p className="text-xs font-extrabold text-red-200">
                    📺 Atau langsung tempel link YouTube Quiz untuk langsung mulai:
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={ytLinkDraft}
                      onChange={(e) => setYtLinkDraft(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=... atau https://youtu.be/..."
                      className="flex-1 min-w-0 rounded-xl border border-white/20 bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
                    />
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handlePasteYouTubeUrl('live')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs px-3 py-2 cursor-pointer"
                      >
                        <ClipboardPaste className="w-3.5 h-3.5" /> Paste
                      </button>
                      <button
                        type="button"
                        disabled={ytBusy || !ytLinkDraft.trim()}
                        onClick={async () => {
                          setYtBusy(true);
                          setYtNotice(null);
                          try {
                            await updateFamilyYouTubeVideo(room.code, ytLinkDraft, true);
                            setYtLinkDraft('');
                          } catch (err) {
                            setYtNotice(err instanceof Error ? err.message : 'Link tidak valid.');
                          } finally {
                            setYtBusy(false);
                          }
                        }}
                        className="rounded-xl bg-red-600 hover:bg-red-500 text-white font-display font-extrabold text-xs px-4 py-2 cursor-pointer disabled:opacity-50"
                      >
                        Putar Video
                      </button>
                    </div>
                  </div>
                  {ytNotice && <p className="text-xs font-bold text-amber-300">{ytNotice}</p>}
                </div>
              )}
            </div>
          </div>
        )}

        {room.phase !== 'waiting' && room.phase !== 'finished' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 flex flex-col justify-between rounded-3xl bg-white/5 border border-white/15 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs sm:text-sm font-extrabold text-[#FACC15] uppercase">
                    Soal {room.currentIndex + 1} / {room.questionCount} · {roundBadge}
                  </span>
                  {variantMeta && (
                    <span className="rounded-lg bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-slate-200">
                      {variantMeta.emoji} {variantMeta.label}
                    </span>
                  )}
                  {isDoubleNow && (
                    <span className="rounded-lg bg-[#FF5C8A] text-white px-2.5 py-0.5 text-[11px] font-extrabold animate-pulse">
                      2× POIN
                    </span>
                  )}
                  {room.stealActive && (
                    <span className="rounded-lg bg-[#A855F7] text-white px-2.5 py-0.5 text-[11px] font-extrabold">
                      ⚡ REBUT +40
                    </span>
                  )}
                  {room.paused && (
                    <span className="rounded-lg bg-amber-400 text-[#111827] px-2.5 py-0.5 text-[11px] font-extrabold">
                      ⏸ JEDA
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-1.5 font-display font-extrabold text-xl">
                  <Clock className="w-5 h-5" />
                  {room.durationSec > 0 ? `${remainingSec}d` : '∞'}
                </span>
              </div>

              {/* Co-op vs AI Score Bar */}
              {room.gameVariant === 'coop_ai' && (
                <div className="grid grid-cols-2 gap-3 rounded-2xl border border-purple-400/35 bg-purple-950/40 p-3 text-center">
                  <div>
                    <p className="text-[11px] font-bold uppercase text-emerald-300">👨‍👩‍👧‍👦 Tim Keluarga</p>
                    <p className="font-display font-extrabold text-2xl text-white">{totalFamilyScore}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase text-pink-300">🤖 {room.aiName || 'Bot HAH?!'}</p>
                    <p className="font-display font-extrabold text-2xl text-white">{room.aiScore || 0}</p>
                  </div>
                </div>
              )}

              {/* Wager Final Round Banner */}
              {room.wagerFinalEnabled && isFinalRound && room.phase === 'question' && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-yellow-400/40 bg-yellow-400/10 px-4 py-2.5 text-xs">
                  <span className="font-extrabold text-yellow-300">
                    🎲 {room.wagerOpen ? 'TARUHAN DIBUKA! Pemain sedang memasang poin di HP.' : 'Soal Terakhir — Taruhan Poin siap dibuka!'}
                  </span>
                  {isHostAuthorized && (
                    <button
                      type="button"
                      onClick={() => toggleWagerPhase(room, !room.wagerOpen)}
                      className="rounded-lg bg-yellow-400 px-3 py-1 font-extrabold text-slate-950 cursor-pointer"
                    >
                      {room.wagerOpen ? 'Tutup Taruhan' : 'Buka Taruhan'}
                    </button>
                  )}
                </div>
              )}

              {/* Wheel of Luck Panel */}
              {showWheelPanel && (
                <div className="rounded-3xl border border-yellow-400/30 bg-slate-950/75 p-4">
                  <FamilyWheelOfLuck
                    wheelState={room.wheelState}
                    spinning={wheelSpinning}
                    canSpin={isHostAuthorized}
                    onSpin={async () => {
                      setWheelSpinning(true);
                      try {
                        await spinFamilyWheel(room, players);
                      } finally {
                        window.setTimeout(() => setWheelSpinning(false), 3200);
                      }
                    }}
                  />
                </div>
              )}

              {room.gameVariant === 'youtube_quiz' ? (
                <div className="space-y-4">
                  <div className="relative rounded-3xl overflow-hidden">
                    <FamilyYouTubePlayer
                      videoId={room.youtubeVideoId || ''}
                      playing={Boolean(room.youtubePlaying)}
                      buzzedByName={room.phase === 'buzzed' ? room.buzzerWinnerName : undefined}
                      manualMode={ytManualMode}
                      canControl={isHostAuthorized}
                      onToggleManualMode={toggleYtManualMode}
                      onManualPlayPause={
                        isHostAuthorized
                          ? (playNow) => {
                              setFamilyYouTubePlaying(room.code, playNow).catch((err) => {
                                setYtNotice(err instanceof Error ? err.message : 'Gagal mengatur video.');
                              });
                            }
                          : undefined
                      }
                    />
                    <FloatingEmojiLayer
                      items={reactions.slice(-6).map((rx, idx) => ({
                        id: rx.id || `rx_${idx}`,
                        emoji: rx.emoji,
                        leftPct: 12 + ((idx * 17) % 74),
                        sender: rx.senderName,
                      }))}
                    />
                  </div>

                  {/* Auto-popup Mini Scoreboard while YouTube video is paused */}
                  {!room.youtubePlaying && sortedPlayers.length > 0 && (
                    <div className="rounded-2xl bg-slate-900/90 border border-[#FACC15]/50 p-3 flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-[#FACC15] mr-1">
                        Skor Sementara:
                      </span>
                      {sortedPlayers.slice(0, 6).map((p, idx) => (
                        <span
                          key={p.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 text-white text-xs font-bold"
                        >
                          <span className="text-[#FACC15]">#{idx + 1}</span>
                          <span>{p.displayName}</span>
                          <span className="font-mono text-emerald-300">{p.score}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Offline Watch Party Host Soundboard */}
                  {isHostAuthorized && (
                    <HostSoundboardBar soundEnabled={soundEnabled} compact />
                  )}

                  {/* Buzzer Winner Banner + Signed Betul / Salah Controls */}
                  {(room.phase === 'buzzed' || room.phase === 'voting') && room.buzzerWinnerId && (
                    <div className="rounded-3xl bg-[#FACC15] text-[#111827] p-5 text-center space-y-3 border-4 border-white">
                      <p className="text-xs font-extrabold uppercase tracking-widest flex items-center justify-center gap-1.5">
                        <BellRing className="w-4 h-4 animate-bounce" />{' '}
                        {ytManualMode ? 'PAUSE VIDEO MANUAL · GILIRAN JAWAB LISAN' : 'VIDEO DI-PAUSE · GILIRAN JAWAB LISAN'}
                      </p>
                      <div className="flex items-center justify-center gap-3 flex-wrap">
                        <FramedAvatar
                          avatarId={winnerPlayer?.avatarId || room.buzzerWinnerAvatar || 'petir'}
                          photoUrl={(winnerPlayer?.uid ? playerAvatarMap[winnerPlayer.uid] : null) || winnerPlayer?.photoUrl || null}
                          size="md"
                          appearance={getPlayerApp(winnerPlayer?.uid, winnerPlayer?.id === deviceId)}
                          adminCosmetics={adminCosmetics}
                        />
                        <p className="font-display font-extrabold text-3xl sm:text-4xl">
                          {room.buzzerWinnerName}
                        </p>
                        <PlayerChatBadge appearance={getPlayerApp(winnerPlayer?.uid, winnerPlayer?.id === deviceId)} adminCosmetics={adminCosmetics} />
                        {winnerPlayer?.uid && <PlayerTitleBadge uid={winnerPlayer.uid} />}
                      </div>
                      {isHostAuthorized && (
                        <div className="flex flex-wrap justify-center gap-3 pt-1">
                          <button
                            type="button"
                            disabled={ytBusy}
                            onClick={async () => {
                              setYtBusy(true);
                              setYtNotice(null);
                              try {
                                await judgeYouTubeBuzzerWinner({
                                  room,
                                  player: winnerPlayer,
                                  isCorrect: true,
                                  keepVideoState: ytManualMode,
                                });
                              } catch (err) {
                                setYtNotice(err instanceof Error ? err.message : 'Gagal menilai jawaban.');
                              } finally {
                                setYtBusy(false);
                              }
                            }}
                            className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-extrabold px-6 py-3 text-sm sm:text-base cursor-pointer disabled:opacity-60"
                          >
                            <ThumbsUp className="w-5 h-5" /> BETUL ({formatPointDelta(room.youtubePointsCorrect ?? 100)})
                          </button>
                          <button
                            type="button"
                            disabled={ytBusy}
                            onClick={async () => {
                              setYtBusy(true);
                              setYtNotice(null);
                              try {
                                await judgeYouTubeBuzzerWinner({
                                  room,
                                  player: winnerPlayer,
                                  isCorrect: false,
                                  keepVideoState: ytManualMode,
                                });
                              } catch (err) {
                                setYtNotice(err instanceof Error ? err.message : 'Gagal menilai jawaban.');
                              } finally {
                                setYtBusy(false);
                              }
                            }}
                            className="inline-flex items-center gap-2 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-display font-extrabold px-6 py-3 text-sm sm:text-base cursor-pointer disabled:opacity-60"
                          >
                            <ThumbsDown className="w-5 h-5" /> SALAH ({formatPointDelta(room.youtubePointsWrong ?? -50)})
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* After Judging: Prominent Lanjut Video Button */}
                  {room.phase === 'reveal' && (
                    <div className="rounded-3xl bg-emerald-500/20 border-2 border-emerald-400 p-5 text-center space-y-3">
                      <p className="font-display font-extrabold text-xl sm:text-2xl text-white">
                        {room.revealSummary || 'Penilaian selesai!'}
                      </p>
                      {isHostAuthorized && (
                        <div className="flex flex-wrap justify-center gap-2.5">
                          <button
                            type="button"
                            disabled={ytBusy}
                            onClick={async () => {
                              setYtBusy(true);
                              setYtNotice(null);
                              try {
                                await resumeYouTubeBuzzerRound(room.code, {
                                  keepVideoState: ytManualMode,
                                });
                              } catch (err) {
                                setYtNotice(err instanceof Error ? err.message : 'Gagal melanjutkan ronde.');
                              } finally {
                                setYtBusy(false);
                              }
                            }}
                            className="inline-flex items-center gap-2 rounded-2xl bg-[#FACC15] hover:bg-yellow-300 text-[#111827] font-display font-extrabold px-7 py-3.5 text-base cursor-pointer shadow-lg disabled:opacity-60"
                          >
                            <Play className="w-5 h-5 fill-current" />{' '}
                            {ytManualMode ? 'Reset Bel & Ronde Baru' : 'Lanjut Video & Reset Bel'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Always-Visible Manual Betul/Salah & +/- Score Panel for Host */}
                  {isHostAuthorized && (() => {
                    const manualTarget =
                      sortedPlayers.find((p) => p.id === ytSelectedPlayerId) ||
                      winnerPlayer ||
                      sortedPlayers[0];
                    const applyManualDelta = async (delta: number) => {
                      if (!manualTarget) {
                        setYtNotice('Belum ada pemain di room.');
                        return;
                      }
                      setYtBusy(true);
                      setYtNotice(null);
                      try {
                        await adjustFamilyPlayerScore({
                          roomCode: room.code,
                          player: manualTarget,
                          delta,
                          allowNegative: true,
                        });
                        setYtNotice(
                          `Skor ${manualTarget.displayName}: ${formatPointDelta(delta)} poin diterapkan.`
                        );
                      } catch (err) {
                        setYtNotice(err instanceof Error ? err.message : 'Gagal mengubah skor pemain.');
                      } finally {
                        setYtBusy(false);
                      }
                    };
                    const applyManualJudge = async (isCorrect: boolean) => {
                      if (!manualTarget) {
                        setYtNotice('Pilih pemain terlebih dahulu.');
                        return;
                      }
                      setYtBusy(true);
                      setYtNotice(null);
                      try {
                        await judgeYouTubeBuzzerWinner({
                          room,
                          player: manualTarget,
                          isCorrect,
                          keepVideoState: true,
                        });
                        const d = isCorrect
                          ? room.youtubePointsCorrect ?? 100
                          : room.youtubePointsWrong ?? -50;
                        setYtNotice(
                          `${manualTarget.displayName}: ${isCorrect ? 'BETUL' : 'SALAH'} (${formatPointDelta(d)} poin)!`
                        );
                      } catch (err) {
                        setYtNotice(err instanceof Error ? err.message : 'Gagal menilai pemain.');
                      } finally {
                        setYtBusy(false);
                      }
                    };
                    return (
                      <div className="rounded-3xl bg-indigo-950/60 border-2 border-indigo-400/50 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-display font-extrabold text-sm text-white">
                              🎛️ Panel Kontrol Manual (Betul / Salah / + / −)
                            </p>
                            <p className="text-[11px] text-indigo-200">
                              Bisa dipakai kapan saja — bahkan tanpa tekan bel &amp; tanpa mengubah status video!
                            </p>
                          </div>
                          {manualTarget && (
                            <span className="rounded-xl bg-white/10 px-3 py-1 text-xs font-extrabold text-[#FACC15]">
                              Target: {manualTarget.displayName} ({manualTarget.score})
                            </span>
                          )}
                        </div>

                        {sortedPlayers.length === 0 ? (
                          <p className="text-xs text-slate-300">
                            Menunggu pemain bergabung untuk memberi nilai manual.
                          </p>
                        ) : (
                          <>
                            <div className="flex flex-wrap gap-1.5">
                              {sortedPlayers.map((p) => {
                                const active = manualTarget?.id === p.id;
                                return (
                                  <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => setYtSelectedPlayerId(p.id)}
                                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer border transition ${
                                      active
                                        ? 'bg-[#FACC15] text-[#111827] border-[#FACC15]'
                                        : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                                    }`}
                                  >
                                    {room.buzzerWinnerId === p.id && <BellRing className="w-3 h-3" />}
                                    <span className="max-w-[110px] truncate">{p.displayName}</span>
                                    <span className="font-mono opacity-80">({p.score})</span>
                                  </button>
                                );
                              })}
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              <button
                                type="button"
                                disabled={ytBusy}
                                onClick={() => applyManualJudge(true)}
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-display font-extrabold text-xs px-3 py-2.5 cursor-pointer disabled:opacity-60"
                              >
                                <ThumbsUp className="w-4 h-4" /> BETUL ({formatPointDelta(room.youtubePointsCorrect ?? 100)})
                              </button>
                              <button
                                type="button"
                                disabled={ytBusy}
                                onClick={() => applyManualJudge(false)}
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-display font-extrabold text-xs px-3 py-2.5 cursor-pointer disabled:opacity-60"
                              >
                                <ThumbsDown className="w-4 h-4" /> SALAH ({formatPointDelta(room.youtubePointsWrong ?? -50)})
                              </button>
                              <button
                                type="button"
                                disabled={ytBusy}
                                onClick={async () => {
                                  setYtBusy(true);
                                  setYtNotice(null);
                                  try {
                                    await resumeYouTubeBuzzerRound(room.code, { keepVideoState: true });
                                    setYtNotice('Bel di-reset! Video tetap di posisinya.');
                                  } catch (err) {
                                    setYtNotice(err instanceof Error ? err.message : 'Gagal reset bel.');
                                  } finally {
                                    setYtBusy(false);
                                  }
                                }}
                                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs px-3 py-2.5 cursor-pointer disabled:opacity-60"
                              >
                                <RotateCcw className="w-3.5 h-3.5" /> Reset Bel Saja
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {[-100, -50, -10, 10, 50, 100].map((d) => (
                                <button
                                  key={d}
                                  type="button"
                                  disabled={ytBusy}
                                  onClick={() => applyManualDelta(d)}
                                  className={`rounded-xl px-3 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-60 ${
                                    d > 0
                                      ? 'bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-200 border border-emerald-400/40'
                                      : 'bg-rose-500/25 hover:bg-rose-500/40 text-rose-200 border border-rose-400/40'
                                  }`}
                                >
                                  {formatPointDelta(d)}
                                </button>
                              ))}
                              <form
                                className="flex items-center gap-1.5 ml-auto"
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const parsed = parseCustomPointDelta(ytCustomDelta);
                                  if (parsed === null) {
                                    setYtNotice('Masukkan angka poin valid (contoh: -25 atau 75).');
                                    return;
                                  }
                                  applyManualDelta(parsed).then(() => setYtCustomDelta(''));
                                }}
                              >
                                <input
                                  type="text"
                                  inputMode="text"
                                  value={ytCustomDelta}
                                  onChange={(e) => setYtCustomDelta(e.target.value)}
                                  placeholder="+/- kustom"
                                  className="w-24 rounded-xl border border-white/20 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white"
                                />
                                <button
                                  type="submit"
                                  disabled={ytBusy}
                                  className="rounded-xl bg-[#2563EB] hover:bg-blue-500 text-white font-extrabold text-xs px-3 py-1.5 cursor-pointer disabled:opacity-60"
                                >
                                  Terapkan
                                </button>
                              </form>
                            </div>
                          </>
                        )}

                        {ytNotice && (
                          <p className="text-xs font-bold text-amber-300 bg-black/25 rounded-xl px-3 py-1.5">
                            {ytNotice}
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  {/* Live Link Switcher & Signed Point Settings */}
                  {isHostAuthorized && (
                    <div
                      className={`rounded-2xl p-4 space-y-3 border-2 ${
                        room.youtubeVideoId
                          ? 'bg-white/5 border-white/15'
                          : 'bg-red-950/35 border-red-400/70'
                      }`}
                    >
                      {!room.youtubeVideoId && (
                        <p className="text-xs font-extrabold text-red-200">
                          📺 Room sudah siap! Tempel link video YouTube quiz di sini untuk mulai memutar:
                        </p>
                      )}
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={ytLinkDraft}
                          onChange={(e) => setYtLinkDraft(e.target.value)}
                          placeholder="Ganti link YouTube quiz (youtube.com/watch?v=... atau youtu.be/...)"
                          className="flex-1 min-w-0 rounded-xl border border-white/20 bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
                        />
                        <div className="flex gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handlePasteYouTubeUrl('live')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs px-3 py-2 cursor-pointer"
                          >
                            <ClipboardPaste className="w-3.5 h-3.5" /> Paste
                          </button>
                          <button
                            type="button"
                            disabled={ytBusy || !ytLinkDraft.trim()}
                            onClick={async () => {
                              setYtBusy(true);
                              setYtNotice(null);
                              try {
                                await updateFamilyYouTubeVideo(room.code, ytLinkDraft, true);
                                setYtLinkDraft('');
                                setYtNotice('Video YouTube diperbarui!');
                              } catch (err) {
                                setYtNotice(err instanceof Error ? err.message : 'Link YouTube tidak valid.');
                              } finally {
                                setYtBusy(false);
                              }
                            }}
                            className="rounded-xl bg-red-600 hover:bg-red-500 text-white font-display font-extrabold text-xs px-4 py-2 cursor-pointer disabled:opacity-50"
                          >
                            Putar Video
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                        <label className="space-y-1 text-[11px] font-bold text-slate-300">
                          <span>Poin Betul (+/-)</span>
                          <input
                            type="number"
                            min={-500}
                            max={1000}
                            step={5}
                            value={ytPtsCorrectDraft}
                            onChange={(e) => setYtPtsCorrectDraft(Number(e.target.value))}
                            className="w-full rounded-xl border border-emerald-400/50 bg-slate-900 px-3 py-1.5 text-xs font-extrabold text-emerald-300"
                          />
                        </label>
                        <label className="space-y-1 text-[11px] font-bold text-slate-300">
                          <span>Poin Salah (-/+)</span>
                          <input
                            type="number"
                            min={-500}
                            max={1000}
                            step={5}
                            value={ytPtsWrongDraft}
                            onChange={(e) => setYtPtsWrongDraft(Number(e.target.value))}
                            className="w-full rounded-xl border border-rose-400/50 bg-slate-900 px-3 py-1.5 text-xs font-extrabold text-rose-300"
                          />
                        </label>
                        <button
                          type="button"
                          disabled={ytBusy}
                          onClick={async () => {
                            setYtBusy(true);
                            setYtNotice(null);
                            try {
                              await updateFamilyYouTubeSettings(room.code, {
                                pointsCorrect: Number.isFinite(ytPtsCorrectDraft) ? ytPtsCorrectDraft : 100,
                                pointsWrong: Number.isFinite(ytPtsWrongDraft) ? ytPtsWrongDraft : -50,
                                allowPlayerQueue: ytAllowQueueDraft,
                              });
                              setYtNotice('Pengaturan poin tersimpan!');
                            } catch (err) {
                              setYtNotice(err instanceof Error ? err.message : 'Gagal menyimpan poin.');
                            } finally {
                              setYtBusy(false);
                            }
                          }}
                          className="rounded-xl bg-[#2563EB] hover:bg-blue-500 text-white font-display font-extrabold text-xs px-3 py-2 cursor-pointer disabled:opacity-60"
                        >
                          Simpan Poin
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <label className="inline-flex items-center gap-2 font-semibold text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={ytAllowQueueDraft}
                            onChange={(e) => {
                              const nextVal = e.target.checked;
                              setYtAllowQueueDraft(nextVal);
                              updateFamilyYouTubeSettings(room.code, {
                                pointsCorrect: Number.isFinite(ytPtsCorrectDraft) ? ytPtsCorrectDraft : 100,
                                pointsWrong: Number.isFinite(ytPtsWrongDraft) ? ytPtsWrongDraft : -50,
                                allowPlayerQueue: nextVal,
                              }).catch((err) => {
                                setYtAllowQueueDraft(!nextVal);
                                setYtNotice(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
                              });
                            }}
                            className="w-3.5 h-3.5 accent-red-500"
                          />
                          Izinkan pemain ikut ganti link YouTube
                        </label>
                        {ytNotice && <span className="font-bold text-amber-300">{ytNotice}</span>}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      disabled={ytBusy}
                      onClick={async () => {
                        setYtBusy(true);
                        setYtNotice(null);
                        try {
                          await resumeYouTubeBuzzerRound(room.code, { keepVideoState: ytManualMode });
                        } catch (err) {
                          setYtNotice(err instanceof Error ? err.message : 'Gagal melanjutkan video.');
                        } finally {
                          setYtBusy(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      <Play className="w-3.5 h-3.5" />{' '}
                      {ytManualMode ? 'Reset Bel' : 'Reset Bel & Lanjut Video'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        finishFamilyRoom(room.code, room).catch((err) => {
                          setYtNotice(err instanceof Error ? err.message : 'Gagal mengakhiri room.');
                        });
                      }}
                      className="ml-auto rounded-xl bg-rose-500/20 text-rose-200 border border-rose-400/40 px-4 py-2.5 text-xs font-bold cursor-pointer"
                    >
                      Akhiri
                    </button>
                  </div>
                  <FamilySoundboard
                    onTrigger={(kind: FamilySoundEffect) => {
                      playFamilySound(kind, soundEnabled);
                      emitFamilySound(room.code, kind);
                    }}
                  />
                </div>
              ) : (
                <>
              <div className="text-center space-y-4 py-2">
                {currentQuestion?.flagIso && (
                  <div className="flex justify-center">
                    <FlagIcon iso={currentQuestion.flagIso} size="xl" />
                  </div>
                )}
                {room.currentRoundMode === 'clue' && clueView ? (
                  <div className="space-y-3 text-left max-w-2xl mx-auto">
                    <div className="flex items-center justify-between text-xs font-extrabold text-cyan-300">
                      <span>🕵️ PETUNJUK TAHAP {clueView.stage}/3</span>
                      <span className="rounded-lg bg-cyan-500/20 px-2.5 py-0.5 text-yellow-300">
                        Hadiah: {clueView.points} poin
                      </span>
                    </div>
                    <div className="space-y-2">
                      {clueView.clues.map((c, idx) => (
                        <div key={idx} className="rounded-2xl border border-cyan-400/30 bg-cyan-950/40 px-4 py-3 text-sm sm:text-base font-bold text-white">
                          <span className="text-cyan-300 mr-2">Clue #{idx + 1}:</span>{c}
                        </div>
                      ))}
                    </div>
                    {room.phase !== 'reveal' && (
                      <p className="text-center font-mono text-xl sm:text-3xl font-black tracking-[0.2em] text-yellow-300 pt-1">
                        {clueView.maskedAnswer}
                      </p>
                    )}
                    {isHostAuthorized && room.phase === 'question' && clueView.stage < 3 && (
                      <div className="text-center">
                        <button
                          type="button"
                          onClick={() => advanceClueStage(room)}
                          className="rounded-xl bg-cyan-500 hover:bg-cyan-400 px-4 py-2 text-xs font-extrabold text-slate-950 cursor-pointer"
                        >
                          Buka Petunjuk #{clueView.stage + 1}
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <h2 className="font-display font-extrabold text-2xl sm:text-4xl leading-tight">
                    {currentQuestion?.question}
                  </h2>
                )}
                {room.currentRoundMode !== 'poll' && room.currentRoundMode !== 'clue' && (
                  <div className="flex justify-center">
                    <QuestionFormulaHint question={currentQuestion} variant="dark" />
                  </div>
                )}
                {room.currentRoundMode === 'bomb' && room.phase === 'question' && (
                  <div className="rounded-3xl border-2 border-rose-400 bg-rose-950/50 p-4 space-y-2 max-w-md mx-auto">
                    <p className="text-xs font-extrabold uppercase text-rose-300 animate-pulse">
                      💣 BOM SEDANG DIPEGANG
                    </p>
                    <p className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                      {room.bombHolderName || 'Pemain'}
                    </p>
                    <p className="font-mono text-3xl font-black text-yellow-300">{bombRemainingSec}d</p>
                    {isHostAuthorized && (
                      <div className="flex flex-wrap justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            const holder = players.find((p) => p.id === room.bombHolderId);
                            if (holder) passFamilyBomb({ room, players, currentPlayer: holder, isCorrect: true });
                          }}
                          className="rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 cursor-pointer"
                        >
                          ✅ Betul & Lempar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const holder = players.find((p) => p.id === room.bombHolderId);
                            if (holder) passFamilyBomb({ room, players, currentPlayer: holder, isCorrect: false });
                          }}
                          className="rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 cursor-pointer"
                        >
                          Salah
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const holder = players.find((p) => p.id === room.bombHolderId);
                            explodeFamilyBomb(room, holder);
                          }}
                          className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer"
                        >
                          💥 BOOM!
                        </button>
                      </div>
                    )}
                  </div>
                )}
                {room.currentRoundMode === 'poll' && room.phase === 'reveal' && (
                  <div className="max-w-xl mx-auto space-y-2.5 text-left pt-2">
                    {pollTally.map((row) => (
                      <div key={row.playerId} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="flex items-center gap-2 text-white">
                            <FramedAvatar
                              avatarId={row.avatarId}
                              photoUrl={(row.uid ? playerAvatarMap[row.uid] : null) || row.photoUrl || null}
                              size="xs"
                              appearance={getPlayerApp(row.uid, row.playerId === deviceId)}
                              adminCosmetics={adminCosmetics}
                            />
                            {row.displayName}
                            <PlayerChatBadge appearance={getPlayerApp(row.uid, row.playerId === deviceId)} adminCosmetics={adminCosmetics} />
                          </span>
                          <span className="text-yellow-300">{row.votes} suara ({row.pct}%)</span>
                        </div>
                        <div className="h-3.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#2563EB] via-[#A855F7] to-[#FF5C8A] transition-all duration-700"
                            style={{ width: `${Math.max(row.pct, row.votes > 0 ? 8 : 0)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {room.currentRoundMode === 'truefalse' && room.currentQuestionStatement && (
                  <div className="inline-block rounded-2xl bg-[#2563EB]/30 border-2 border-[#FACC15] px-5 py-3 text-lg sm:text-2xl font-display font-extrabold text-[#FACC15]">
                    {room.currentQuestionStatement}
                  </div>
                )}
                {room.currentRoundMode === 'estimate' && room.phase !== 'reveal' && (
                  <p className="text-xs sm:text-sm font-bold text-sky-300">
                    🎯 Tebak angka sedekat mungkin dari HP{room.currentQuestionNumericUnit ? ` (satuan: ${room.currentQuestionNumericUnit})` : ''}!
                  </p>
                )}
              </div>

              {/* Buzzer Winner + Live Voting + Host Judgement */}
              {(room.phase === 'buzzed' || room.phase === 'voting') && room.buzzerWinnerId && (
                <div className="rounded-3xl bg-[#FACC15] text-[#111827] p-5 text-center space-y-3 border-4 border-white">
                  <p className="text-xs font-extrabold uppercase tracking-widest flex items-center justify-center gap-1.5">
                    <BellRing className="w-4 h-4 animate-bounce" /> PENANGKAP BEL TERCEPAT
                  </p>
                  <div className="flex items-center justify-center gap-3 flex-wrap">
                    <FramedAvatar
                      avatarId={winnerPlayer?.avatarId || room.buzzerWinnerAvatar || 'petir'}
                      photoUrl={(winnerPlayer?.uid ? playerAvatarMap[winnerPlayer.uid] : null) || winnerPlayer?.photoUrl || null}
                      size="md"
                      appearance={getPlayerApp(winnerPlayer?.uid, winnerPlayer?.id === deviceId)}
                      adminCosmetics={adminCosmetics}
                    />
                    <p className="font-display font-extrabold text-3xl sm:text-4xl">
                      {room.buzzerWinnerName}
                    </p>
                    <PlayerChatBadge appearance={getPlayerApp(winnerPlayer?.uid, winnerPlayer?.id === deviceId)} adminCosmetics={adminCosmetics} />
                    {winnerPlayer?.uid && <PlayerTitleBadge uid={winnerPlayer.uid} />}
                  </div>
                  <p className="text-xs sm:text-sm font-bold">
                    Dengarkan jawaban lisan di ruang tamu · Voting pemain: 👍 {buzzerVoteStats.yes} | 👎 {buzzerVoteStats.no}
                  </p>
                  {isHostAuthorized && (
                    <div className="flex flex-wrap justify-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          judgeBuzzerWinner({
                            room,
                            player: winnerPlayer,
                            isCorrect: true,
                            allBuzzes: buzzes,
                          })
                        }
                        className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-extrabold px-6 py-3 text-sm cursor-pointer"
                      >
                        <ThumbsUp className="w-4 h-4" /> BETUL (+Poin)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          judgeBuzzerWinner({
                            room,
                            player: winnerPlayer,
                            isCorrect: false,
                            allBuzzes: buzzes,
                          })
                        }
                        className="inline-flex items-center gap-2 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-display font-extrabold px-6 py-3 text-sm cursor-pointer"
                      >
                        <ThumbsDown className="w-4 h-4" /> SALAH (Lanjut Bel)
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Reveal Official Answer */}
              {room.phase === 'reveal' && currentQuestion && (
                <div className="rounded-3xl bg-emerald-500/20 border-2 border-emerald-400 p-5 text-center space-y-2">
                  <p className="text-xs font-extrabold uppercase text-emerald-300">Jawaban Resmi</p>
                  <p className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                    {currentQuestion.options[currentQuestion.correctIndex]}
                  </p>
                  <p className="text-sm text-emerald-100">{currentQuestion.explanation}</p>
                  {room.revealSummary && (
                    <p className="text-xs font-bold text-[#FACC15]">{room.revealSummary}</p>
                  )}
                </div>
              )}

              {/* MCQ Options on TV */}
              {room.currentRoundMode === 'mcq' && room.showOptionsOnTv && currentQuestion && room.phase !== 'reveal' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentQuestion.options.map((opt, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl bg-white/10 border border-white/20 px-4 py-3.5 flex items-center gap-3 text-base sm:text-lg font-bold"
                    >
                      <span className="w-8 h-8 rounded-lg bg-[#FACC15] text-[#111827] font-display font-extrabold inline-flex items-center justify-center shrink-0">
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="truncate">{opt}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Submitted Answers List (MCQ, Typing, Estimate, True/False) */}
              {(room.currentRoundMode === 'mcq' || room.currentRoundMode === 'typing' || room.currentRoundMode === 'estimate' || room.currentRoundMode === 'truefalse') && roundAnswers.length > 0 && (
                <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2">
                  <p className="text-xs font-bold text-slate-300">
                    Jawaban Masuk ({roundAnswers.length}/{players.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {roundAnswers.map((a) => {
                      const alreadyCredited = room.roundCorrectIds?.includes(a.playerId);
                      const playerObj = players.find((p) => p.id === a.playerId);
                      return (
                        <div
                          key={a.playerId}
                          className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-bold border ${
                            room.phase === 'reveal' && alreadyCredited
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                              : 'bg-white/10 border-white/15'
                          }`}
                        >
                          <span>
                            {a.displayName}:{' '}
                            {room.phase === 'reveal'
                              ? a.roundMode === 'typing'
                                ? `"${a.typedText}"`
                                : a.roundMode === 'estimate'
                                  ? `${a.numericGuess}`
                                  : a.roundMode === 'truefalse'
                                    ? a.tfChoice ? 'BENAR' : 'SALAH'
                                    : OPTION_LETTERS[a.selectedIndex ?? 0]
                              : 'Sudah kirim ✓'}
                          </span>
                          {room.phase === 'reveal' &&
                            a.roundMode === 'typing' &&
                            !alreadyCredited &&
                            playerObj && (
                              <button
                                type="button"
                                onClick={() => awardLateOverridePoint({ room, player: playerObj })}
                                className="rounded-md bg-[#FACC15] text-[#111827] px-2 py-0.5 text-[10px] font-extrabold cursor-pointer"
                              >
                                Setujui Betul
                              </button>
                            )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Host Controls (Original + New Live Controls) */}
              <div className="space-y-2.5 pt-2 border-t border-white/10">
                <div className="flex flex-wrap gap-2">
                  {room.phase !== 'reveal' ? (
                    <>
                      {(room.currentRoundMode === 'mcq' || room.currentRoundMode === 'typing' || room.currentRoundMode === 'estimate' || room.currentRoundMode === 'truefalse' || room.currentRoundMode === 'clue' || room.currentRoundMode === 'poll') && (
                        <button
                          type="button"
                          onClick={() =>
                            scoreAndRevealMcqOrTyping({ room, players, answers })
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs sm:text-sm font-extrabold cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          {room.currentRoundMode === 'poll' ? 'Tampilkan Hasil Voting' : 'Hitung Skor & Buka Jawaban'}
                        </button>
                      )}
                      {room.currentRoundMode === 'buzzer' && (
                        <button
                          type="button"
                          onClick={() => revealCurrentFamilyRound(room.code)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-4 py-2.5 text-xs sm:text-sm font-bold cursor-pointer"
                        >
                          Tampilkan Jawaban
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleFamilyPause(room)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2.5 text-xs font-bold cursor-pointer"
                      >
                        {room.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                        {room.paused ? 'Lanjut' : 'Jeda'}
                      </button>
                      {room.durationSec > 0 && (
                        <button
                          type="button"
                          onClick={() => addFamilyBonusTime(room, 10)}
                          className="inline-flex items-center gap-1 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2.5 text-xs font-bold cursor-pointer"
                        >
                          +10d
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => advanceFamilyRound(room, allQuestions, players)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2.5 text-xs font-bold cursor-pointer"
                      >
                        <SkipForward className="w-3.5 h-3.5" /> Ganti Soal
                      </button>
                      <button
                        type="button"
                        onClick={speakCurrentQuestion}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2.5 text-xs font-bold cursor-pointer"
                        aria-label="Bacakan soal dengan suara"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Bacakan
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => advanceFamilyRound(room, allQuestions, players)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] text-[#111827] px-5 py-2.5 text-xs sm:text-sm font-extrabold cursor-pointer"
                    >
                      {room.currentIndex + 1 >= room.questionCount ? 'Lihat Pemenang' : 'Soal Berikutnya'}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => finishFamilyRoom(room.code, room)}
                    className="ml-auto rounded-xl bg-rose-500/20 text-rose-200 border border-rose-400/40 px-4 py-2.5 text-xs font-bold cursor-pointer"
                  >
                    Akhiri
                  </button>
                </div>
                <FamilySoundboard
                  onTrigger={(kind: FamilySoundEffect) => {
                    playFamilySound(kind, soundEnabled);
                    emitFamilySound(room.code, kind);
                  }}
                />
              </div>
                </>
              )}
            </div>

            <div className="lg:col-span-4 rounded-3xl bg-white/5 border border-white/15 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display font-extrabold text-lg text-[#FACC15] flex items-center gap-2">
                  <Trophy className="w-5 h-5" /> Klasemen
                </p>
                {room.gameVariant === 'team' && (
                  <div className="flex rounded-xl bg-white/10 p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setBoardTab('tim')}
                      className={`px-2.5 py-1 rounded-lg cursor-pointer ${boardTab === 'tim' ? 'bg-[#FACC15] text-[#111827]' : ''}`}
                    >
                      Tim
                    </button>
                    <button
                      type="button"
                      onClick={() => setBoardTab('individu')}
                      className={`px-2.5 py-1 rounded-lg cursor-pointer ${boardTab === 'individu' ? 'bg-[#FACC15] text-[#111827]' : ''}`}
                    >
                      Individu
                    </button>
                  </div>
                )}
              </div>
              {room.gameVariant === 'team' && boardTab === 'tim' ? (
                <div className="space-y-2">
                  {teamStandings.map((t, idx) => (
                    <div
                      key={t.teamId}
                      className="rounded-2xl bg-white/5 border border-white/15 p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display font-extrabold text-sm flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full inline-block"
                            style={{ backgroundColor: t.color }}
                          />
                          #{idx + 1} {t.label}
                        </span>
                        <span className="font-display font-extrabold text-xl">{t.score}</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {t.memberCount} anggota · {t.correctCount} benar
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {sortedPlayers.map((p, idx) => {
                    const app = getPlayerApp(p.uid, p.id === deviceId);
                    const pTheme = getPlayerProfileThemeClass(app, adminCosmetics);
                    return (
                    <div
                      key={p.id}
                      className={`rounded-2xl px-3 py-2.5 flex items-center gap-2 border ${
                        pTheme
                          ? `${pTheme} ${idx === 0 ? 'border-[#FACC15]' : 'border-white/25'} text-slate-900 dark:text-white`
                          : idx === 0
                            ? 'bg-[#2563EB]/30 border-[#FACC15]'
                            : 'bg-white/5 border-white/10'
                      } ${p.eliminated ? 'opacity-50' : ''}`}
                    >
                      <span className="font-display font-extrabold w-5 text-center text-[#FACC15] text-sm">
                        {idx + 1}
                      </span>
                      <FramedAvatar
                        avatarId={p.avatarId}
                        photoUrl={(p.uid ? playerAvatarMap[p.uid] : null) || p.photoUrl || null}
                        size="sm"
                        appearance={app}
                        adminCosmetics={adminCosmetics}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-bold text-sm truncate">{p.displayName}</p>
                          <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                          {p.uid && <PlayerTitleBadge uid={p.uid} className="text-[9px] py-0.5 px-1" />}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-300">
                          {p.teamId && (
                            <span
                              className="w-2 h-2 rounded-full inline-block"
                              style={{ backgroundColor: FAMILY_TEAM_META[p.teamId]?.color || '#fff' }}
                            />
                          )}
                          {room.gameVariant === 'survival_family' && (
                            <span>{'❤️'.repeat(Math.max(0, p.lives ?? room.maxLives ?? 3)) || '💀'}</span>
                          )}
                          {isHostAuthorized && (
                            <span className="inline-flex flex-wrap gap-1">
                              {(room.gameVariant === 'youtube_quiz' ? [-100, -50, 50, 100] : [50, -50]).map((delta) => (
                                <button
                                  key={delta}
                                  type="button"
                                  onClick={() => {
                                    adjustFamilyPlayerScore({
                                      roomCode: room.code,
                                      player: p,
                                      delta,
                                      allowNegative: room.gameVariant === 'youtube_quiz',
                                    }).catch((err) => {
                                      setYtNotice(
                                        err instanceof Error ? err.message : 'Gagal mengubah skor.'
                                      );
                                    });
                                  }}
                                  className={`rounded px-1.5 text-white font-extrabold cursor-pointer ${
                                    delta > 0
                                      ? 'bg-emerald-600/80 hover:bg-emerald-600'
                                      : 'bg-rose-600/80 hover:bg-rose-600'
                                  }`}
                                >
                                  {formatPointDelta(delta)}
                                </button>
                              ))}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="font-display font-extrabold text-lg">{p.score}</span>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {room.phase === 'finished' && (
          <div className="text-center space-y-6 py-6">
            <Crown className="w-20 h-20 mx-auto text-[#FACC15]" />
            <h2 className="font-display font-extrabold text-3xl sm:text-5xl">
              Juara Keluarga: {sortedPlayers[0]?.displayName || '—'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto">
              {sortedPlayers.slice(0, 3).map((p, idx) => {
                const app = getPlayerApp(p.uid, p.id === deviceId);
                const pTheme = getPlayerProfileThemeClass(app, adminCosmetics);
                return (
                <div
                  key={p.id}
                  className={`rounded-3xl p-5 border-2 ${
                    pTheme
                      ? `${pTheme} ${idx === 0 ? 'border-[#FACC15]' : 'border-white/25'} text-slate-900 dark:text-white`
                      : idx === 0
                        ? 'bg-[#FACC15] text-[#111827] border-white'
                        : 'bg-white/10 border-white/20'
                  }`}
                >
                  <p className="text-xs font-extrabold uppercase">Juara #{idx + 1}</p>
                  <div className="mt-2 flex flex-col items-center gap-1">
                    <FramedAvatar
                      avatarId={p.avatarId}
                      photoUrl={(p.uid ? playerAvatarMap[p.uid] : null) || p.photoUrl || null}
                      size="lg"
                      appearance={app}
                      adminCosmetics={adminCosmetics}
                    />
                    <p className="font-display font-extrabold text-xl truncate max-w-full">{p.displayName}</p>
                    <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                    {p.uid && <PlayerTitleBadge uid={p.uid} />}
                  </div>
                  <p className="font-display font-extrabold text-3xl mt-1">{p.score} poin</p>
                </div>
                );
              })}
            </div>
            {familyAwards.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-4xl mx-auto">
                {familyAwards.map((aw) => (
                  <div key={aw.id} className="rounded-2xl bg-white/10 border border-white/15 p-3">
                    <p className="text-2xl">{aw.emoji}</p>
                    <p className="text-[11px] font-extrabold uppercase text-[#FACC15] mt-1">{aw.label}</p>
                    <p className="font-display font-extrabold text-sm truncate">{aw.playerName}</p>
                    <p className="text-[11px] text-slate-300">{aw.detail}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => rematchFamilyRoom(room, players, allQuestions)}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#FACC15] via-amber-400 to-[#FF5C8A] text-[#111827] font-display font-extrabold px-6 py-3.5 cursor-pointer shadow-lg"
              >
                <Sparkles className="w-4 h-4" /> Rematch Instan (Soal Baru)
              </button>
              <button
                type="button"
                onClick={() => startFamilyGame(room, allQuestions, players)}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] text-white font-display font-extrabold px-6 py-3.5 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" /> Main Lagi
              </button>
            </div>
          </div>
        )}
        <InviteFriendModal
          open={inviteOpen}
          myUid={userUid}
          myDisplayName={progress.displayName}
          fixedPreset="family"
          roomCode={room.code}
          labelOverride={room.title}
          onClose={() => setInviteOpen(false)}
        />
      </div>
    );
  }

  // --- VIEW 4: PLAYER PHONE VIEW ---
  const isBlocked = Boolean(me && room.buzzerBlockedIds?.includes(me.id));
  const iAmBuzzerWinner = Boolean(me && room.buzzerWinnerId === me.id);

  return (
    <div className="max-w-lg mx-auto space-y-4">
      {/* Player Header */}
      <div className={`rounded-2xl p-4 flex items-center justify-between gap-3 ${tvThemeClass ? `${tvThemeClass} text-white` : 'bg-[#111827] text-white'}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <FramedAvatar
            avatarId={me?.avatarId || playerAvatar}
            photoUrl={
              (me?.uid ? playerAvatarMap[me.uid] : null) ||
              me?.photoUrl ||
              (userUid ? playerAvatarMap[userUid] : null) ||
              null
            }
            size="sm"
            appearance={getPlayerApp(me?.uid || userUid, true)}
            adminCosmetics={adminCosmetics}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className="font-display font-extrabold text-sm truncate">{me?.displayName || playerName}</p>
              <PlayerChatBadge appearance={getPlayerApp(me?.uid || userUid, true)} adminCosmetics={adminCosmetics} />
              {(me?.uid || userUid) && <PlayerTitleBadge uid={me?.uid || userUid} className="text-[9px] py-0.5 px-1" />}
            </div>
            <p className="text-[11px] text-slate-300">
              Room #{room.code} {myRank ? `· Peringkat #${myRank}` : ''}
            </p>
          </div>
        </div>
        <span className="rounded-xl bg-[#FACC15] text-[#111827] px-3 py-1.5 font-display font-extrabold text-sm shrink-0">
          {me?.score ?? 0} pts
        </span>
      </div>

      {room.phase === 'waiting' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-7 text-center space-y-4">
          <Loader2 className="w-8 h-8 mx-auto animate-spin text-[#2563EB]" />
          <h2 className="font-display font-extrabold text-xl">Kamu Sudah Masuk!</h2>
          <p className="text-sm text-slate-500">
            Lihat layar TV dan tunggu host menekan tombol <strong>Mulai Permainan</strong>.
          </p>
          {room.gameVariant === 'team' && me && (
            <div className="pt-2 space-y-2">
              <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                Pilih Tim Kamu:
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {FAMILY_TEAM_ORDER.slice(0, room.teamCount || 2).map((tid: FamilyTeamId) => {
                  const meta = FAMILY_TEAM_META[tid];
                  const active = me.teamId === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => assignFamilyPlayerTeam({ roomCode: room.code, playerId: me.id, teamId: tid })}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 cursor-pointer transition ${
                        active
                          ? 'text-white border-[#111827] scale-105'
                          : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-700 dark:text-slate-200'
                      }`}
                      style={active ? { backgroundColor: meta.color } : undefined}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {room.phase !== 'waiting' && room.phase !== 'finished' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
            <div className="flex items-center gap-2">
              <span className="text-[#2563EB]">
                Soal {room.currentIndex + 1}/{room.questionCount}
              </span>
              {isDoublePointsRound({
                roundIndex: room.currentIndex,
                questionCount: room.questionCount,
                doublePointsFinal: room.doublePointsFinal,
                gameVariant: room.gameVariant,
              }) && (
                <span className="rounded-md bg-[#FF5C8A] text-white px-1.5 py-0.5 text-[10px]">
                  2× POIN
                </span>
              )}
              {room.paused && (
                <span className="rounded-md bg-amber-400 text-[#111827] px-1.5 py-0.5 text-[10px]">
                  JEDA
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {room.gameVariant === 'survival_family' && me && (
                <span>{'❤️'.repeat(Math.max(0, me.lives ?? room.maxLives ?? 3)) || '💀'}</span>
              )}
              <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                <Clock className="w-3.5 h-3.5" /> {room.durationSec > 0 ? `${remainingSec}d` : '∞'}
              </span>
            </div>
          </div>

          {me?.eliminated && room.gameVariant === 'survival_family' ? (
            <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 p-6 text-center space-y-2">
              <p className="text-3xl">🍿</p>
              <h3 className="font-display font-extrabold text-lg">Nyawa Habis — Mode Penonton</h3>
              <p className="text-xs text-slate-500">
                Kamu tetap bisa menyemangati keluarga pakai tombol emoji di bawah!
              </p>
            </div>
          ) : (
            <>
              {room.gameVariant !== 'youtube_quiz' && currentQuestion && (
                <div className="space-y-2">
                  <p className="font-display font-extrabold text-base text-slate-900 dark:text-white">
                    {currentQuestion.question}
                  </p>
                  <QuestionFormulaHint question={currentQuestion} compact className="w-full" />
                </div>
              )}

              {/* Power-Up Bar */}
              {room.gameVariant !== 'youtube_quiz' && room.powerUpsEnabled && me && room.phase === 'question' && (
                <div className="grid grid-cols-4 gap-1.5">
                  {FAMILY_POWERUPS.map((pu) => {
                    const used = (me.usedPowerUps || []).includes(pu.id);
                    const disabled =
                      used ||
                      (pu.id === 'fifty' && room.currentRoundMode !== 'mcq') ||
                      (pu.id === 'freeze' && room.durationSec <= 0);
                    return (
                      <button
                        key={pu.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleUsePowerUp(pu.id)}
                        className={`rounded-xl py-2 px-1 text-center text-[11px] font-extrabold border transition cursor-pointer ${
                          used
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700 line-through'
                            : disabled
                              ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700 opacity-60 cursor-not-allowed'
                              : 'bg-purple-50 dark:bg-purple-950/50 border-[#A855F7] text-purple-800 dark:text-purple-200 hover:scale-[1.02]'
                        }`}
                      >
                        <span className="block text-sm">{pu.emoji}</span>
                        {pu.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* BUZZER MODE (including YouTube Quiz) ON PHONE */}
              {(room.currentRoundMode === 'buzzer' ||
                room.currentRoundMode === 'youtube_buzzer' ||
                room.gameVariant === 'youtube_quiz') &&
                room.phase === 'question' && (
                  <div className="space-y-3">
                    {room.gameVariant === 'youtube_quiz' && (
                      <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 px-4 py-2.5 text-center text-xs font-bold text-red-700 dark:text-red-200">
                        📺 Tonton video di TV! Tekan BEL untuk <strong>auto-pause</strong> &amp; jawab lisan.
                        <span className="block text-[11px] mt-0.5 text-slate-600 dark:text-slate-300">
                          Betul: <strong className="text-emerald-600">{formatPointDelta(room.youtubePointsCorrect ?? 100)}</strong> · Salah:{' '}
                          <strong className="text-rose-600">{formatPointDelta(room.youtubePointsWrong ?? -50)}</strong>
                        </span>
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={isBlocked}
                      onClick={handleBuzz}
                      className={`w-full aspect-square max-h-72 mx-auto rounded-full border-4 border-[#111827] flex flex-col items-center justify-center gap-2 font-display font-extrabold text-3xl shadow-xl transition active:scale-95 cursor-pointer ${
                        isBlocked
                          ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                          : room.stealActive
                            ? 'bg-[#A855F7] hover:bg-purple-600 text-white'
                            : 'bg-[#FF5C8A] hover:bg-rose-500 text-white'
                      }`}
                    >
                      <BellRing className="w-16 h-16" />
                      {isBlocked ? 'SALAH TADI' : room.stealActive ? 'REBUT +40!' : 'TEKAN BEL!'}
                    </button>
                  </div>
                )}

              {(room.phase === 'buzzed' || room.phase === 'voting') && room.buzzerWinnerId && (
                <div className="space-y-4 text-center">
                  {iAmBuzzerWinner ? (
                    <div className="rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 border-2 border-emerald-500 p-6 space-y-2">
                      <BellRing className="w-10 h-10 mx-auto text-emerald-600" />
                      <h3 className="font-display font-extrabold text-2xl text-emerald-800 dark:text-emerald-200">
                        GILIRAN KAMU!
                      </h3>
                      <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                        Ucapkan jawabanmu langsung sekarang. Pemain lain sedang voting Betul / Salah!
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border-2 border-[#FACC15] p-5 space-y-3">
                      <p className="text-xs font-extrabold uppercase text-amber-700 dark:text-amber-300">
                        {room.buzzerWinnerName} sedang menjawab lisan!
                      </p>
                      <p className="text-sm font-bold">Menurutmu jawabannya betul atau salah?</p>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => handleVote('yes')}
                          className={`inline-flex items-center justify-center gap-2 rounded-2xl py-4 font-display font-extrabold text-sm cursor-pointer border-2 ${
                            myVote === 'yes'
                              ? 'bg-emerald-600 text-white border-emerald-800'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          }`}
                        >
                          <ThumbsUp className="w-5 h-5" /> Betul
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVote('no')}
                          className={`inline-flex items-center justify-center gap-2 rounded-2xl py-4 font-display font-extrabold text-sm cursor-pointer border-2 ${
                            myVote === 'no'
                              ? 'bg-rose-600 text-white border-rose-800'
                              : 'bg-rose-50 text-rose-800 border-rose-300'
                          }`}
                        >
                          <ThumbsDown className="w-5 h-5" /> Salah
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* MCQ MODE ON PHONE */}
              {room.currentRoundMode === 'mcq' && room.phase === 'question' && currentQuestion && (
                <div className="grid grid-cols-1 gap-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    if (hiddenMcqIndices.includes(idx)) return null;
                    const picked = myAnswer?.selectedIndex === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={Boolean(myAnswer) || submittedRound === room.currentIndex}
                        onClick={() => handleMcqAnswer(idx)}
                        className={`rounded-2xl border-2 px-4 py-3.5 text-left flex items-center gap-3 font-bold text-sm cursor-pointer transition ${
                          picked
                            ? 'bg-[#2563EB] text-white border-[#111827]'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-[#2563EB]'
                        }`}
                      >
                        <span className="w-8 h-8 rounded-lg bg-[#FACC15] text-[#111827] font-display font-extrabold inline-flex items-center justify-center shrink-0">
                          {OPTION_LETTERS[idx]}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* TYPING MODE ON PHONE */}
              {room.currentRoundMode === 'typing' && room.phase === 'question' && (
                myAnswer || submittedRound === room.currentIndex ? (
                  <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/50 border-2 border-[#2563EB] p-5 text-center space-y-1">
                    <CheckCircle2 className="w-8 h-8 mx-auto text-[#2563EB]" />
                    <p className="font-display font-extrabold text-base">Jawaban Terkirim!</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      "{myAnswer?.typedText || typedInput}" — tunggu hasil di layar TV.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleTypingSubmit} className="space-y-3">
                    <input
                      type="text"
                      autoFocus
                      maxLength={120}
                      value={typedInput}
                      onChange={(e) => setTypedInput(e.target.value)}
                      placeholder="Ketik jawabanmu di sini..."
                      className="w-full rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3.5 text-base font-bold focus:border-[#2563EB] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2563EB] text-white font-display font-extrabold py-3.5 text-sm cursor-pointer"
                    >
                      <Send className="w-4 h-4" /> Kirim Jawaban
                    </button>
                  </form>
                )
              )}

              {/* ESTIMATE MODE ON PHONE */}
              {room.currentRoundMode === 'estimate' && room.phase === 'question' && (
                myAnswer || submittedRound === room.currentIndex ? (
                  <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/50 border-2 border-[#2563EB] p-5 text-center space-y-1">
                    <CheckCircle2 className="w-8 h-8 mx-auto text-[#2563EB]" />
                    <p className="font-display font-extrabold text-base">Tebakan Terkirim!</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Angka kamu: <strong>{myAnswer?.numericGuess ?? estimateInput}</strong>
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleEstimateSubmit} className="space-y-3">
                    <p className="text-xs font-bold text-slate-500">
                      🎯 Masukkan angka sedekat mungkin{room.currentQuestionNumericUnit ? ` (${room.currentQuestionNumericUnit})` : ''}!
                    </p>
                    <input
                      type="number"
                      step="any"
                      autoFocus
                      required
                      value={estimateInput}
                      onChange={(e) => setEstimateInput(e.target.value)}
                      placeholder="Contoh: 42"
                      className="w-full rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3.5 text-center text-2xl font-display font-extrabold focus:border-[#2563EB] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2563EB] text-white font-display font-extrabold py-3.5 text-sm cursor-pointer"
                    >
                      <Send className="w-4 h-4" /> Kirim Tebakan
                    </button>
                  </form>
                )
              )}

              {/* TRUE/FALSE BLITZ MODE ON PHONE */}
              {room.currentRoundMode === 'truefalse' && room.phase === 'question' && (
                <div className="space-y-3">
                  {room.currentQuestionStatement && (
                    <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/60 border-2 border-[#2563EB] p-4 text-center font-display font-extrabold text-base text-[#2563EB] dark:text-sky-300">
                      {room.currentQuestionStatement}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={Boolean(myAnswer) || submittedRound === room.currentIndex}
                      onClick={() => handleTrueFalseAnswer(true)}
                      className={`rounded-2xl py-6 font-display font-extrabold text-xl border-2 cursor-pointer transition ${
                        myAnswer?.tfChoice === true
                          ? 'bg-emerald-600 text-white border-[#111827]'
                          : 'bg-emerald-500 text-white border-emerald-700 hover:bg-emerald-600 disabled:opacity-50'
                      }`}
                    >
                      ✅ BENAR
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(myAnswer) || submittedRound === room.currentIndex}
                      onClick={() => handleTrueFalseAnswer(false)}
                      className={`rounded-2xl py-6 font-display font-extrabold text-xl border-2 cursor-pointer transition ${
                        myAnswer?.tfChoice === false
                          ? 'bg-rose-600 text-white border-[#111827]'
                          : 'bg-rose-500 text-white border-rose-700 hover:bg-rose-600 disabled:opacity-50'
                      }`}
                    >
                      ❌ SALAH
                    </button>
                  </div>
                </div>
              )}

              {/* WAGER INPUT ON PHONE (Final Jeopardy) */}
              {room.wagerOpen && me && room.phase === 'question' && (
                <div className="rounded-2xl border-2 border-yellow-400 bg-yellow-50 dark:bg-yellow-950/30 p-4 space-y-2.5">
                  <p className="text-xs font-extrabold uppercase text-amber-700 dark:text-yellow-300">
                    🎲 Pasang Taruhan Poin (Maks: {me.score})
                  </p>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, me.score)}
                    value={clampWager(wagerDraft, me.score)}
                    onChange={(e) => {
                      setWagerDraft(Number(e.target.value));
                      setWagerSaved(false);
                    }}
                    className="w-full accent-amber-500"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-extrabold text-xl text-slate-900 dark:text-white">
                      {clampWager(wagerDraft, me.score)} poin
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await setPlayerWager(room.code, me.id, wagerDraft, me.score);
                        setWagerSaved(true);
                      }}
                      className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 cursor-pointer"
                    >
                      {wagerSaved ? 'Tersimpan ✓' : 'Kunci Taruhan'}
                    </button>
                  </div>
                </div>
              )}

              {/* CLUE REVEAL MODE ON PHONE */}
              {room.currentRoundMode === 'clue' && room.phase === 'question' && clueView && (
                myAnswer || submittedRound === room.currentIndex ? (
                  <div className="rounded-2xl bg-cyan-50 dark:bg-cyan-950/50 border-2 border-cyan-500 p-5 text-center space-y-1">
                    <CheckCircle2 className="w-8 h-8 mx-auto text-cyan-500" />
                    <p className="font-display font-extrabold text-base">Tebakan Terkirim!</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">"{myAnswer?.typedText || typedInput}"</p>
                  </div>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!me || !currentQuestion || !typedInput.trim()) return;
                      setSubmittedRound(room.currentIndex);
                      const isMatch = isTypedAnswerMatch(
                        typedInput,
                        currentQuestion.options[currentQuestion.correctIndex]
                      );
                      await submitFamilyAnswer({
                        roomCode: room.code,
                        roundIndex: room.currentIndex,
                        roundMode: 'clue',
                        player: me,
                        typedText: typedInput.trim(),
                        isAutoCorrect: isMatch,
                      });
                    }}
                    className="space-y-3"
                  >
                    <div className="rounded-2xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-400/50 p-3 text-center">
                      <p className="text-[11px] font-bold text-cyan-700 dark:text-cyan-300">
                        Tahap {clueView.stage}/3 · Hadiah {clueView.points} poin
                      </p>
                      <p className="font-mono text-lg font-black tracking-[0.2em] text-slate-900 dark:text-yellow-300 mt-1">
                        {clueView.maskedAnswer}
                      </p>
                    </div>
                    <input
                      type="text"
                      maxLength={120}
                      value={typedInput}
                      onChange={(e) => setTypedInput(e.target.value)}
                      placeholder="Tebak jawabannya..."
                      className="w-full rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3.5 text-base font-bold focus:border-cyan-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-2xl bg-cyan-500 text-slate-950 font-display font-extrabold py-3.5 text-sm cursor-pointer"
                    >
                      Kirim Tebakan ({clueView.points} pts)
                    </button>
                  </form>
                )
              )}

              {/* PASS THE BOMB MODE ON PHONE */}
              {room.currentRoundMode === 'bomb' && room.phase === 'question' && (
                <div className={`rounded-2xl border-2 p-5 text-center space-y-2 ${
                  room.bombHolderId === me?.id
                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 animate-pulse'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50'
                }`}>
                  <p className="text-3xl">💣</p>
                  <p className="font-display font-extrabold text-lg">
                    {room.bombHolderId === me?.id
                      ? 'BOM DI TANGAN KAMU! JAWAB CEPAT!'
                      : `Bom sedang dipegang ${room.bombHolderName || 'pemain'}`}
                  </p>
                  <p className="font-mono text-2xl font-black text-rose-600 dark:text-yellow-300">
                    {bombRemainingSec}d
                  </p>
                  {room.bombHolderId === me?.id && currentQuestion && me && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!typedInput.trim()) return;
                        const ok = isTypedAnswerMatch(
                          typedInput,
                          currentQuestion.options[currentQuestion.correctIndex]
                        );
                        setTypedInput('');
                        await passFamilyBomb({ room, players, currentPlayer: me, isCorrect: ok });
                      }}
                      className="space-y-2 pt-2"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={typedInput}
                        onChange={(e) => setTypedInput(e.target.value)}
                        placeholder="Ketik jawaban & lempar bom!"
                        className="w-full rounded-xl border-2 border-rose-400 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm font-bold text-center"
                      />
                      <button
                        type="submit"
                        className="w-full rounded-xl bg-rose-600 text-white font-display font-extrabold py-2.5 text-xs cursor-pointer"
                      >
                        Lempar Bom!
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* POLL MODE ON PHONE ("Voting Paling...") */}
              {room.currentRoundMode === 'poll' && room.phase === 'question' && me && (
                <div className="space-y-3">
                  <p className="text-xs font-extrabold uppercase text-purple-600 dark:text-purple-300 text-center">
                    Pilih satu anggota keluarga:
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {players.map((p) => {
                      const picked = pollVotedId === p.id || myAnswer?.typedText === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={async () => {
                            setPollVotedId(p.id);
                            await submitPollVote({
                              roomCode: room.code,
                              roundIndex: room.currentIndex,
                              voter: me,
                              targetPlayerId: p.id,
                            });
                          }}
                          className={`rounded-2xl border-2 p-3 flex flex-col items-center gap-1.5 cursor-pointer transition ${
                            picked
                              ? 'border-[#A855F7] bg-purple-100 dark:bg-purple-950/60 scale-[1.02]'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800'
                          }`}
                        >
                          <FramedAvatar
                            avatarId={p.avatarId}
                            photoUrl={(p.uid ? playerAvatarMap[p.uid] : null) || p.photoUrl || null}
                            size="sm"
                            appearance={getPlayerApp(p.uid, p.id === deviceId)}
                            adminCosmetics={adminCosmetics}
                          />
                          <span className="font-bold text-xs truncate max-w-full">{p.displayName}</span>
                          <PlayerChatBadge appearance={getPlayerApp(p.uid, p.id === deviceId)} adminCosmetics={adminCosmetics} />
                          {p.uid && <PlayerTitleBadge uid={p.uid} className="text-[9px] py-0.5 px-1" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* REVEAL ON PHONE */}
              {room.phase === 'reveal' && (room.gameVariant === 'youtube_quiz' || currentQuestion) && (
                <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 p-4 text-center space-y-1.5">
                  {room.gameVariant === 'youtube_quiz' ? (
                    <>
                      <p className="text-[#2563EB] dark:text-yellow-300 font-display font-extrabold text-lg">
                        {room.revealSummary || 'Penilaian selesai!'}
                      </p>
                      <p className="text-xs text-slate-500">
                        Menunggu host menekan tombol <strong>Lanjut Video</strong> di TV…
                      </p>
                    </>
                  ) : room.currentRoundMode === 'poll' ? (
                    <>
                      <p className="text-purple-600 dark:text-purple-300 font-display font-extrabold text-lg">
                        📊 Hasil Voting Selesai!
                      </p>
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        {room.revealSummary}
                      </p>
                    </>
                  ) : (
                    <>
                      {room.roundCorrectIds?.includes(deviceId) ? (
                        <p className="text-emerald-600 dark:text-emerald-400 font-display font-extrabold text-lg flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="w-5 h-5" /> Kamu Benar!
                        </p>
                      ) : (
                        <p className="text-rose-600 dark:text-rose-400 font-display font-extrabold text-lg flex items-center justify-center gap-1.5">
                          <XCircle className="w-5 h-5" /> Jawaban Benar:
                        </p>
                      )}
                      <p className="font-display font-extrabold text-base">
                        {currentQuestion?.options[currentQuestion.correctIndex]}
                      </p>
                    </>
                  )}
                  {room.gameVariant !== 'youtube_quiz' && (
                    <p className="text-xs text-slate-500">Lihat TV untuk soal berikutnya…</p>
                  )}
                </div>
              )}

              {/* Optional Player YouTube Link Submission */}
              {room.gameVariant === 'youtube_quiz' && room.youtubeAllowPlayerQueue !== false && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3.5 space-y-2">
                  <p className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
                    📺 Kirim / Ganti Link Video YouTube Quiz
                  </p>
                  <div className="flex flex-wrap sm:flex-nowrap gap-2">
                    <input
                      type="text"
                      value={ytLinkDraft}
                      onChange={(e) => setYtLinkDraft(e.target.value)}
                      placeholder="https://youtu.be/... atau youtube.com/watch?v=..."
                      className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => handlePasteYouTubeUrl('live')}
                      className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-slate-900 hover:bg-slate-700 dark:bg-white dark:text-slate-900 text-white font-bold text-xs px-3 py-2 cursor-pointer"
                    >
                      <ClipboardPaste className="w-3.5 h-3.5" /> Paste
                    </button>
                    <button
                      type="button"
                      disabled={ytBusy || !ytLinkDraft.trim()}
                      onClick={async () => {
                        setYtBusy(true);
                        setYtNotice(null);
                        try {
                          await updateFamilyYouTubeVideo(room.code, ytLinkDraft, true);
                          setYtLinkDraft('');
                          setYtNotice('Video dikirim ke TV!');
                        } catch (err) {
                          setYtNotice(err instanceof Error ? err.message : 'Link tidak valid.');
                        } finally {
                          setYtBusy(false);
                        }
                      }}
                      className="shrink-0 rounded-xl bg-red-600 hover:bg-red-500 text-white font-display font-extrabold text-xs px-3.5 py-2 cursor-pointer disabled:opacity-50"
                    >
                      Kirim
                    </button>
                  </div>
                  {ytNotice && <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">{ytNotice}</p>}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Live Emoji Reaction Bar (available during active game on phone!) */}
      {room.phase !== 'waiting' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 flex items-center justify-around gap-1">
          {FAMILY_ALLOWED_REACTIONS.map((em) => (
            <button
              key={em}
              type="button"
              disabled={rxCooldown}
              onClick={() => handleSendReaction(em)}
              className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xl transition active:scale-90 cursor-pointer disabled:opacity-50"
              aria-label={`Kirim reaksi ${em}`}
            >
              {em}
            </button>
          ))}
        </div>
      )}

      {room.phase === 'finished' && (
        <div className="rounded-3xl bg-[#111827] text-white p-7 text-center space-y-3">
          <Crown className="w-14 h-14 mx-auto text-[#FACC15]" />
          <h2 className="font-display font-extrabold text-2xl">Permainan Selesai!</h2>
          <p className="text-sm text-slate-300">
            Posisi akhir kamu: <strong>#{myRank ?? '—'}</strong> dengan skor <strong>{me?.score ?? 0} poin</strong>.
          </p>
          <button
            type="button"
            onClick={() => setRole('hub')}
            className="rounded-xl bg-[#FACC15] text-[#111827] font-display font-extrabold px-5 py-2.5 text-sm cursor-pointer"
          >
            Selesai
          </button>
        </div>
      )}
    </div>
  );
};
