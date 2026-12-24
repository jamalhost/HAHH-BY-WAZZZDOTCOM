import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Keyboard,
  ListChecks,
  Loader2,
  Maximize2,
  Minimize2,
  Play,
  Send,
  Shuffle,
  Smartphone,
  ThumbsDown,
  ThumbsUp,
  Trophy,
  Tv,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { CategoryId, Difficulty, PlayerProgress, Question } from '../types';
import {
  FamilyAnswer,
  FamilyAnswerMode,
  FamilyBuzz,
  FamilyPlayer,
  FamilyRoom,
  FamilyVote,
} from '../types/family';
import { AVATAR_OPTIONS, CATEGORY_META } from '../game/engine';
import {
  isTypedAnswerMatch,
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
  advanceFamilyRound,
  awardLateOverridePoint,
  buildFamilyJoinUrl,
  castFamilyVote,
  createFamilyRoom,
  finishFamilyRoom,
  getFamilyHostToken,
  getOrCreateFamilyDeviceId,
  joinFamilyRoom,
  judgeBuzzerWinner,
  pressFamilyBuzzer,
  revealCurrentFamilyRound,
  scoreAndRevealMcqOrTyping,
  startFamilyGame,
  submitFamilyAnswer,
  subscribeFamilyAnswers,
  subscribeFamilyBuzzes,
  subscribeFamilyPlayers,
  subscribeFamilyRoom,
  subscribeFamilyVotes,
} from '../lib/familyService';
import { AvatarBadge } from '../components/AvatarBadge';
import { FlagIcon } from '../components/FlagIcon';
import { InviteFriendModal } from '../components/InviteFriendModal';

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

  // View state: hub | hostConfig | roomHost | roomPlayer
  const [role, setRole] = useState<'hub' | 'hostConfig' | 'roomHost' | 'roomPlayer'>(
    initialRoomCode ? 'hub' : 'hub'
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
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [remainingSec, setRemainingSec] = useState<number>(0);

  // Local player round inputs
  const [typedInput, setTypedInput] = useState('');
  const [submittedRound, setSubmittedRound] = useState<number>(-1);
  const [myVote, setMyVote] = useState<'yes' | 'no' | null>(null);

  useEffect(() => {
    if (initialRoomCode) {
      setJoinCode(normalizeRoomCode(initialRoomCode));
    }
  }, [initialRoomCode]);

  // Subscribe to active room
  useEffect(() => {
    if (!roomCode || (role !== 'roomHost' && role !== 'roomPlayer')) return;
    const u1 = subscribeFamilyRoom(roomCode, setRoom);
    const u2 = subscribeFamilyPlayers(roomCode, setPlayers);
    const u3 = subscribeFamilyBuzzes(roomCode, setBuzzes);
    const u4 = subscribeFamilyAnswers(roomCode, setAnswers);
    const u5 = subscribeFamilyVotes(roomCode, setVotes);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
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

  // Reset local inputs on new round
  useEffect(() => {
    setTypedInput('');
    setSubmittedRound(-1);
    setMyVote(null);
  }, [room?.currentIndex, room?.phase === 'waiting']);

  // Celebrate game end
  useEffect(() => {
    if (room?.phase === 'finished') {
      playFinishSound(soundEnabled, true);
    }
  }, [room?.phase, soundEnabled]);

  // Countdown ticker
  useEffect(() => {
    if (!room || room.phase !== 'question' || room.durationSec <= 0) {
      setRemainingSec(room?.durationSec ?? 0);
      return;
    }
    const tick = () => {
      const elapsed = Math.max(0, (Date.now() - room.roundStartedAtMs) / 1000);
      setRemainingSec(Math.max(0, Math.ceil(room.durationSec - elapsed)));
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [room?.phase, room?.durationSec, room?.roundStartedAtMs]);

  const sortedPlayers = useMemo(() => sortFamilyPlayers(players), [players]);
  const me = useMemo(() => players.find((p) => p.id === deviceId) || null, [players, deviceId]);
  const myRank = useMemo(() => {
    const idx = sortedPlayers.findIndex((p) => p.id === deviceId);
    return idx >= 0 ? idx + 1 : null;
  }, [sortedPlayers, deviceId]);

  const currentQuestion = useMemo(() => {
    if (!room) return null;
    const id = room.questionIds[room.currentIndex];
    return allQuestions.find((q) => q.id === id) || null;
  }, [room, allQuestions]);

  const roundAnswers = useMemo(
    () => (room ? answers.filter((a) => a.roundIndex === room.currentIndex) : []),
    [answers, room?.currentIndex]
  );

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
      });
      setRoomCode(code);
      setJoinCode(code);
      setRole('roomHost');
      playClickSound(soundEnabled);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat room Mode Keluarga.');
    } finally {
      setBusy(false);
    }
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
      await joinFamilyRoom({
        roomCode: norm,
        playerId: deviceId,
        displayName: playerName,
        avatarId: playerAvatar,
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
    const won = await pressFamilyBuzzer({ roomCode: room.code, player: me });
    if (won) playBellSound(soundEnabled);
    else playClickSound(soundEnabled);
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
        </div>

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
    const roundBadge =
      room.currentRoundMode === 'buzzer'
        ? '🔔 Tombol Bel (Lisan + Voting)'
        : room.currentRoundMode === 'typing'
          ? '⌨️ Jawab Ngetik'
          : '🅰️ Pilihan Ganda';
    const winnerPlayer = players.find((p) => p.id === room.buzzerWinnerId);

    return (
      <div
        ref={tvRef}
        className="min-h-[85vh] rounded-3xl bg-[#0B1120] text-white p-5 sm:p-8 flex flex-col justify-between gap-6 border-2 border-slate-800"
      >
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
                  sortedPlayers.map((p) => (
                    <span
                      key={p.id}
                      className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-3.5 py-2 font-bold text-sm"
                    >
                      <AvatarBadge avatarId={p.avatarId} size="sm" />
                      {p.displayName}
                    </span>
                  ))
                )}
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => startFamilyGame(room)}
                  disabled={sortedPlayers.length === 0}
                  className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-base px-6 py-4 cursor-pointer disabled:opacity-40"
                >
                  <Play className="w-5 h-5 fill-current" /> Mulai Permainan Keluarga!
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
            </div>
          </div>
        )}

        {room.phase !== 'waiting' && room.phase !== 'finished' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 flex flex-col justify-between rounded-3xl bg-white/5 border border-white/15 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-extrabold text-[#FACC15] uppercase">
                  Soal {room.currentIndex + 1} / {room.questionCount} · {roundBadge}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-1.5 font-display font-extrabold text-xl">
                  <Clock className="w-5 h-5" />
                  {room.durationSec > 0 ? `${remainingSec}d` : '∞'}
                </span>
              </div>

              <div className="text-center space-y-4 py-2">
                {currentQuestion?.flagIso && (
                  <div className="flex justify-center">
                    <FlagIcon iso={currentQuestion.flagIso} size="xl" />
                  </div>
                )}
                <h2 className="font-display font-extrabold text-2xl sm:text-4xl leading-tight">
                  {currentQuestion?.question}
                </h2>
              </div>

              {/* Buzzer Winner + Live Voting + Host Judgement */}
              {(room.phase === 'buzzed' || room.phase === 'voting') && room.buzzerWinnerId && (
                <div className="rounded-3xl bg-[#FACC15] text-[#111827] p-5 text-center space-y-3 border-4 border-white">
                  <p className="text-xs font-extrabold uppercase tracking-widest flex items-center justify-center gap-1.5">
                    <BellRing className="w-4 h-4 animate-bounce" /> PENANGKAP BEL TERCEPAT
                  </p>
                  <p className="font-display font-extrabold text-3xl sm:text-4xl">
                    {room.buzzerWinnerName}
                  </p>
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

              {/* Submitted Answers List (MCQ & Typing) */}
              {(room.currentRoundMode === 'mcq' || room.currentRoundMode === 'typing') && roundAnswers.length > 0 && (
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

              {/* Host Controls */}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                {room.phase !== 'reveal' ? (
                  <>
                    {(room.currentRoundMode === 'mcq' || room.currentRoundMode === 'typing') && (
                      <button
                        type="button"
                        onClick={() =>
                          scoreAndRevealMcqOrTyping({ room, players, answers })
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs sm:text-sm font-extrabold cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Hitung Skor & Buka Jawaban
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
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => advanceFamilyRound(room)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] text-[#111827] px-5 py-2.5 text-xs sm:text-sm font-extrabold cursor-pointer"
                  >
                    {room.currentIndex + 1 >= room.questionCount ? 'Lihat Pemenang' : 'Soal Berikutnya'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => finishFamilyRoom(room.code)}
                  className="ml-auto rounded-xl bg-rose-500/20 text-rose-200 border border-rose-400/40 px-4 py-2.5 text-xs font-bold cursor-pointer"
                >
                  Akhiri
                </button>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-3xl bg-white/5 border border-white/15 p-5 space-y-3">
              <p className="font-display font-extrabold text-lg text-[#FACC15] flex items-center gap-2">
                <Trophy className="w-5 h-5" /> Klasemen
              </p>
              <div className="space-y-2">
                {sortedPlayers.map((p, idx) => (
                  <div
                    key={p.id}
                    className={`rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 border ${
                      idx === 0 ? 'bg-[#2563EB]/30 border-[#FACC15]' : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <span className="font-display font-extrabold w-6 text-center text-[#FACC15]">
                      {idx + 1}
                    </span>
                    <AvatarBadge avatarId={p.avatarId} size="sm" />
                    <span className="font-bold text-sm truncate flex-1">{p.displayName}</span>
                    <span className="font-display font-extrabold text-lg">{p.score}</span>
                  </div>
                ))}
              </div>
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
              {sortedPlayers.slice(0, 3).map((p, idx) => (
                <div
                  key={p.id}
                  className={`rounded-3xl p-5 border-2 ${
                    idx === 0
                      ? 'bg-[#FACC15] text-[#111827] border-white'
                      : 'bg-white/10 border-white/20'
                  }`}
                >
                  <p className="text-xs font-extrabold uppercase">Juara #{idx + 1}</p>
                  <p className="font-display font-extrabold text-xl mt-1 truncate">{p.displayName}</p>
                  <p className="font-display font-extrabold text-3xl mt-1">{p.score} poin</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => startFamilyGame(room)}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] text-white font-display font-extrabold px-6 py-3.5 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" /> Main Lagi
            </button>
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
      <div className="rounded-2xl bg-[#111827] text-white p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <AvatarBadge avatarId={me?.avatarId || playerAvatar} size="sm" />
          <div className="min-w-0">
            <p className="font-display font-extrabold text-sm truncate">{me?.displayName || playerName}</p>
            <p className="text-[11px] text-slate-400">
              Room #{room.code} {myRank ? `· Peringkat #${myRank}` : ''}
            </p>
          </div>
        </div>
        <span className="rounded-xl bg-[#FACC15] text-[#111827] px-3 py-1.5 font-display font-extrabold text-sm shrink-0">
          {me?.score ?? 0} pts
        </span>
      </div>

      {room.phase === 'waiting' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-8 text-center space-y-3">
          <Loader2 className="w-8 h-8 mx-auto animate-spin text-[#2563EB]" />
          <h2 className="font-display font-extrabold text-xl">Kamu Sudah Masuk!</h2>
          <p className="text-sm text-slate-500">
            Lihat layar TV dan tunggu host menekan tombol <strong>Mulai Permainan</strong>.
          </p>
        </div>
      )}

      {room.phase !== 'waiting' && room.phase !== 'finished' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-4">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="text-[#2563EB]">
              Soal {room.currentIndex + 1}/{room.questionCount}
            </span>
            <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
              <Clock className="w-3.5 h-3.5" /> {room.durationSec > 0 ? `${remainingSec}d` : '∞'}
            </span>
          </div>

          {currentQuestion && (
            <p className="font-display font-extrabold text-base text-slate-900 dark:text-white">
              {currentQuestion.question}
            </p>
          )}

          {/* BUZZER MODE ON PHONE */}
          {room.currentRoundMode === 'buzzer' && room.phase === 'question' && (
            <button
              type="button"
              disabled={isBlocked}
              onClick={handleBuzz}
              className={`w-full aspect-square max-h-72 mx-auto rounded-full border-4 border-[#111827] flex flex-col items-center justify-center gap-2 font-display font-extrabold text-3xl shadow-xl transition active:scale-95 cursor-pointer ${
                isBlocked
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-[#FF5C8A] hover:bg-rose-500 text-white'
              }`}
            >
              <BellRing className="w-16 h-16" />
              {isBlocked ? 'SALAH TADI' : 'TEKAN BEL!'}
            </button>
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

          {/* REVEAL ON PHONE */}
          {room.phase === 'reveal' && currentQuestion && (
            <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 p-4 text-center space-y-1.5">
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
                {currentQuestion.options[currentQuestion.correctIndex]}
              </p>
              <p className="text-xs text-slate-500">Lihat TV untuk soal berikutnya…</p>
            </div>
          )}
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
