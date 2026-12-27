import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  BellRing,
  Cast,
  Clock,
  Crown,
  Eye,
  KeyRound,
  Maximize2,
  Minimize2,
  QrCode,
  Radio,
  ThumbsDown,
  ThumbsUp,
  Trophy,
  Tv,
  Users,
  X,
} from 'lucide-react';
import { Question } from '../types';
import { BroadcastSession, RoomChatMessage } from '../types/social';
import {
  FamilyAnswer,
  FamilyPlayer,
  FamilyReaction,
  FamilyRoom,
  FamilyVote,
} from '../types/family';
import {
  buildBroadcastUrl,
  removeSpectatorHeartbeat,
  sendSpectatorHeartbeat,
  subscribeBroadcastSession,
  subscribeBroadcastViewerCount,
} from '../lib/broadcastService';
import {
  resolveFamilyQuestion,
  subscribeFamilyAnswers,
  subscribeFamilyPlayers,
  subscribeFamilyReactions,
  subscribeFamilyRoom,
  subscribeFamilyVotes,
} from '../lib/familyService';
import {
  buildProgressiveClues,
  createPollQuestionItem,
  detectLeaderComeback,
  tallyPollVotes,
} from '../game/familyExtras';
import {
  playFamilySound,
  speakFamilyText,
  stopFamilySpeech,
} from '../game/familyAudio';
import { FamilyWheelOfLuck } from '../components/family/FamilyWheelOfLuck';
import { FamilyConfetti } from '../components/family/FamilyConfetti';
import { subscribeRoomMessages } from '../lib/chatService';
import { auth } from '../lib/firebase';
import { normalizeRoomCode } from '../game/multiplayer';
import {
  computeFamilyAwards,
  computeTeamStandings,
  FAMILY_GAME_VARIANTS,
  FAMILY_TEAM_META,
  isDoublePointsRound,
  sortFamilyPlayers,
  tallyVotes,
} from '../game/family';
import { playBellSound } from '../game/sound';
import { PlayerTitleBadge } from '../components/PlayerTitleBadge';
import { FlagIcon } from '../components/FlagIcon';
import { QuestionFormulaHint } from '../components/QuestionFormulaHint';
import { usePlayerAvatars } from '../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  getTvThemeClass,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from '../components/PlayerCosmeticUI';

interface WatchBroadcastPageProps {
  roomId: string;
  allQuestions?: Question[];
  soundEnabled?: boolean;
  onExit: () => void;
  onSelectCode?: (code: string) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const WatchBroadcastPage: React.FC<WatchBroadcastPageProps> = ({
  roomId,
  allQuestions = [],
  soundEnabled = true,
  onExit,
  onSelectCode,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeCode, setActiveCode] = useState<string>(normalizeRoomCode(roomId));
  const [codeInput, setCodeInput] = useState<string>(normalizeRoomCode(roomId));
  const [codeError, setCodeError] = useState<string | null>(null);

  const [session, setSession] = useState<BroadcastSession | null>(null);
  const [familyRoom, setFamilyRoom] = useState<FamilyRoom | null>(null);
  const [familyPlayers, setFamilyPlayers] = useState<FamilyPlayer[]>([]);
  const [familyAnswers, setFamilyAnswers] = useState<FamilyAnswer[]>([]);
  const [familyVotes, setFamilyVotes] = useState<FamilyVote[]>([]);
  const [familyReactions, setFamilyReactions] = useState<FamilyReaction[]>([]);
  const [viewerCount, setViewerCount] = useState(0);
  const [chatFeed, setChatFeed] = useState<RoomChatMessage[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [castHint, setCastHint] = useState<string | null>(null);
  const [remainingFamilySec, setRemainingFamilySec] = useState<number>(0);
  const [bombRemainingSec, setBombRemainingSec] = useState<number>(0);
  const [tvTtsEnabled, setTvTtsEnabled] = useState<boolean>(false);
  const [tvComeback, setTvComeback] = useState<string | null>(null);

  const lastBuzzIdRef = useRef<string>('');
  const lastSoundIdRef = useRef<string>('');
  const lastLeaderIdRef = useRef<string | null>(null);
  const lastTtsKeyRef = useRef<string>('');

  useEffect(() => {
    const norm = normalizeRoomCode(roomId);
    if (norm) {
      setActiveCode(norm);
      setCodeInput(norm);
    }
  }, [roomId]);

  // Subscribe to BOTH broadcast_sessions (Duel/Party) and family_rooms (Mode Keluarga) without requiring login!
  useEffect(() => {
    if (!activeCode || activeCode.length !== 6) {
      setSession(null);
      setFamilyRoom(null);
      return;
    }

    const viewerId = `sp_${Math.random().toString(36).slice(2, 10)}`;
    const unsubSession = subscribeBroadcastSession(activeCode, setSession);
    const unsubViewers = subscribeBroadcastViewerCount(activeCode, setViewerCount);
    const unsubFamRoom = subscribeFamilyRoom(activeCode, setFamilyRoom);
    sendSpectatorHeartbeat(activeCode, viewerId);
    const beat = window.setInterval(() => sendSpectatorHeartbeat(activeCode, viewerId), 20_000);

    return () => {
      window.clearInterval(beat);
      removeSpectatorHeartbeat(activeCode, viewerId);
      unsubSession();
      unsubViewers();
      unsubFamRoom();
    };
  }, [activeCode]);

  // Subscribe to family subcollections whenever familyRoom becomes live
  useEffect(() => {
    if (!activeCode || !familyRoom) return;
    const u1 = subscribeFamilyPlayers(activeCode, setFamilyPlayers);
    const u2 = subscribeFamilyAnswers(activeCode, setFamilyAnswers);
    const u3 = subscribeFamilyVotes(activeCode, setFamilyVotes);
    const u4 = subscribeFamilyReactions(activeCode, setFamilyReactions);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, [activeCode, Boolean(familyRoom)]);

  // Play bell sound on TV when someone buzzes first in Mode Keluarga
  useEffect(() => {
    if (!familyRoom?.buzzerWinnerId) {
      lastBuzzIdRef.current = '';
      return;
    }
    const key = `${familyRoom.currentIndex}_${familyRoom.buzzerWinnerId}_${familyRoom.buzzerWinnerAtMs}`;
    if (key !== lastBuzzIdRef.current) {
      lastBuzzIdRef.current = key;
      playBellSound(soundEnabled);
    }
  }, [familyRoom?.currentIndex, familyRoom?.buzzerWinnerId, familyRoom?.buzzerWinnerAtMs, soundEnabled]);

  // Countdown ticker for Family TV mode (respects pause & bonusTimeSec)
  useEffect(() => {
    if (!familyRoom || familyRoom.phase !== 'question' || familyRoom.durationSec <= 0) {
      const eff =
        familyRoom && familyRoom.durationSec > 0
          ? familyRoom.durationSec + (familyRoom.bonusTimeSec || 0)
          : 0;
      setRemainingFamilySec(eff);
      return;
    }
    const effDuration = familyRoom.durationSec + (familyRoom.bonusTimeSec || 0);
    if (familyRoom.paused) {
      const refNow = familyRoom.pausedAtMs || Date.now();
      const elapsed = Math.max(0, (refNow - familyRoom.roundStartedAtMs) / 1000);
      setRemainingFamilySec(Math.max(0, Math.ceil(effDuration - elapsed)));
      return;
    }
    const tick = () => {
      const elapsed = Math.max(0, (Date.now() - familyRoom.roundStartedAtMs) / 1000);
      setRemainingFamilySec(Math.max(0, Math.ceil(effDuration - elapsed)));
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [familyRoom?.phase, familyRoom?.durationSec, familyRoom?.bonusTimeSec, familyRoom?.roundStartedAtMs, familyRoom?.paused, familyRoom?.pausedAtMs]);

  // Remote soundboard / FX playback on Watch TV
  useEffect(() => {
    const evt = familyRoom?.soundEvent;
    if (!evt || !evt.id || evt.id === lastSoundIdRef.current) return;
    lastSoundIdRef.current = evt.id;
    if (Date.now() - evt.atMs < 8000) {
      playFamilySound(evt.kind, soundEnabled);
    }
  }, [familyRoom?.soundEvent?.id, familyRoom?.soundEvent?.atMs, soundEnabled]);

  // Bomb countdown ticker on Watch TV
  useEffect(() => {
    if (!familyRoom || familyRoom.phase !== 'question' || familyRoom.currentRoundMode !== 'bomb' || !familyRoom.bombDeadlineMs) {
      setBombRemainingSec(0);
      return;
    }
    const tick = () => {
      setBombRemainingSec(Math.max(0, Math.ceil((familyRoom.bombDeadlineMs! - Date.now()) / 1000)));
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [familyRoom?.phase, familyRoom?.currentRoundMode, familyRoom?.bombDeadlineMs]);

  // Guard room_messages subscription: only subscribe when authenticated to avoid permission-denied on login-free TVs
  useEffect(() => {
    if (!activeCode || !session?.showChat || !auth.currentUser) {
      setChatFeed([]);
      return;
    }
    return subscribeRoomMessages(activeCode, (list) => setChatFeed(list.slice(-6)));
  }, [activeCode, session?.showChat]);

  const broadcastUrl = useMemo(() => buildBroadcastUrl(activeCode || 'XXXXXX'), [activeCode]);

  const handleSubmitCode = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeRoomCode(codeInput);
    if (norm.length !== 6) {
      setCodeError('Kode room harus terdiri dari 6 huruf atau angka.');
      return;
    }
    setCodeError(null);
    setActiveCode(norm);
    onSelectCode?.(norm);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await (containerRef.current || document.documentElement).requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setCastHint('Browser ini tidak mendukung mode fullscreen otomatis.');
    }
  };

  const handleCast = async () => {
    const nav = navigator as unknown as {
      presentation?: { defaultRequest?: { start?: () => Promise<void> } };
    };
    if (nav.presentation?.defaultRequest?.start) {
      try {
        await nav.presentation.defaultRequest.start();
        return;
      } catch {
        // fallback below
      }
    }
    setCastHint(
      'Gunakan fitur Cast bawaan Chrome/Edge atau buka tautan TV / QR Code di browser Smart TV.'
    );
  };

  const sortedPlayers = useMemo(() => {
    if (!session?.players) return [];
    return [...session.players].sort((a, b) => b.score - a.score || b.correctCount - a.correctCount);
  }, [session?.players]);

  const sortedFamily = useMemo(() => sortFamilyPlayers(familyPlayers), [familyPlayers]);
  const watchUids = useMemo(
    () => [
      session?.hostUid,
      ...familyPlayers.map((p) => p.uid),
      ...sortedPlayers.map((p) => p.uid),
    ],
    [session?.hostUid, familyPlayers, sortedPlayers]
  );
  const avatarMap = usePlayerAvatars(watchUids);
  const { appearanceMap, adminCosmetics } = usePublicAppearances(watchUids);
  const hostTvThemeCls = getTvThemeClass(
    resolvePlayerAppearance({ uid: session?.hostUid, appearanceMap }),
    adminCosmetics
  );

  const currentFamilyQuestion = useMemo(() => {
    if (!familyRoom) return null;
    if (familyRoom.currentRoundMode === 'poll') {
      return createPollQuestionItem(
        familyRoom.currentIndex,
        familyRoom.pollPrompt || 'Siapa yang paling seru di keluarga ini?'
      ) as unknown as Question;
    }
    const qId = familyRoom.questionIds[familyRoom.currentIndex];
    return resolveFamilyQuestion(familyRoom, qId, allQuestions);
  }, [familyRoom, allQuestions]);

  // Detect leader comeback on Watch TV
  useEffect(() => {
    if (!familyRoom || familyRoom.phase === 'waiting' || sortedFamily.length < 2) {
      if (familyRoom?.phase === 'waiting') lastLeaderIdRef.current = null;
      return;
    }
    const top = sortedFamily[0];
    if (!lastLeaderIdRef.current && top && top.score > 0) {
      lastLeaderIdRef.current = top.id;
      return;
    }
    const newcomer = detectLeaderComeback(lastLeaderIdRef.current, sortedFamily);
    if (newcomer) {
      lastLeaderIdRef.current = newcomer.id;
      setTvComeback(`🔥 COMEBACK! ${newcomer.displayName} sekarang memimpin!`);
      const t = window.setTimeout(() => setTvComeback(null), 4500);
      return () => window.clearTimeout(t);
    }
  }, [sortedFamily, familyRoom?.phase]);

  // Optional TTS reader on Watch TV
  useEffect(() => {
    if (!tvTtsEnabled || !familyRoom) return;
    if (familyRoom.phase === 'question' && currentFamilyQuestion) {
      const key = `q_${familyRoom.currentIndex}`;
      if (lastTtsKeyRef.current !== key) {
        lastTtsKeyRef.current = key;
        speakFamilyText(currentFamilyQuestion.question, true);
      }
    } else if (familyRoom.phase === 'finished' && sortedFamily[0]) {
      const key = `f_${familyRoom.code}`;
      if (lastTtsKeyRef.current !== key) {
        lastTtsKeyRef.current = key;
        speakFamilyText(`Juara keluarga adalah ${sortedFamily[0].displayName}!`, true);
      }
    }
    return () => {
      if (!tvTtsEnabled) stopFamilySpeech();
    };
  }, [tvTtsEnabled, familyRoom?.phase, familyRoom?.currentIndex, familyRoom?.code, currentFamilyQuestion, sortedFamily]);

  // --- CODE ENTRY SCREEN (NO LOGIN REQUIRED) ---
  if (!activeCode || activeCode.length !== 6) {
    return (
      <div className="min-h-screen bg-[#0B1120] text-white flex flex-col justify-between p-5 sm:p-10">
        <header className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 px-4 py-2.5 text-sm font-bold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali
          </button>
          <span className="px-3.5 py-1.5 rounded-xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-xl border-2 border-[#111827]">
            HAH?! TV
          </span>
        </header>

        <main className="flex-1 flex items-center justify-center py-8">
          <form
            onSubmit={handleSubmitCode}
            className="w-full max-w-lg rounded-3xl bg-white/5 border-2 border-white/15 p-7 sm:p-10 text-center space-y-6 shadow-2xl"
          >
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#2563EB] text-[#FACC15] border-2 border-white/20 flex items-center justify-center">
              <Tv className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h1 className="font-display font-extrabold text-3xl sm:text-4xl">
                Layar TV Tanpa Login
              </h1>
              <p className="text-sm sm:text-base text-slate-300">
                Masukkan <strong>kode room 6 karakter</strong> dari pemilik room untuk menonton pertandingan Duel, Room Party, atau <strong>Mode Keluarga</strong> langsung di TV.
              </p>
            </div>

            <div className="space-y-2">
              <input
                type="text"
                inputMode="text"
                maxLength={6}
                autoFocus
                placeholder="ABC123"
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(normalizeRoomCode(e.target.value));
                  setCodeError(null);
                }}
                aria-label="Kode Room TV"
                className="w-full rounded-2xl bg-slate-900 border-2 border-white/25 focus:border-[#FACC15] focus:outline-none px-4 py-4 text-center font-display font-extrabold text-3xl sm:text-4xl tracking-[0.28em] text-[#FACC15] uppercase"
              />
              {codeError && (
                <p className="text-xs font-bold text-rose-400">{codeError}</p>
              )}
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-base px-6 py-4 hover:opacity-95 cursor-pointer"
            >
              <KeyRound className="w-5 h-5" /> Buka Siaran Room
            </button>

            <p className="text-xs text-slate-400">
              Tidak perlu akun Google · Mode penonton read-only yang aman untuk Smart TV & proyektor.
            </p>
          </form>
        </main>

        <footer className="text-center text-xs text-slate-500">
          HAH?! THINK. GUESS. WHAT?! · TV Mode
        </footer>
      </div>
    );
  }

  // --- FAMILY MODE TV STAGE (IF CODE BELONGS TO family_rooms) ---
  if (familyRoom) {
    const voteStats = familyRoom.buzzerWinnerId
      ? tallyVotes(familyVotes, familyRoom.buzzerWinnerId, familyRoom.currentIndex)
      : { yes: 0, no: 0, total: 0, verdict: 'tie' as const };
    const roundAnswers = familyAnswers.filter((a) => a.roundIndex === familyRoom.currentIndex);
    const variantMeta = FAMILY_GAME_VARIANTS.find((v) => v.id === (familyRoom.gameVariant || 'classic'));
    const isDoubleNow = isDoublePointsRound({
      roundIndex: familyRoom.currentIndex,
      questionCount: familyRoom.questionCount,
      doublePointsFinal: familyRoom.doublePointsFinal,
      gameVariant: familyRoom.gameVariant,
    });
    const teamStandings = computeTeamStandings(familyPlayers, familyRoom.teamCount || 2);
    const awards = computeFamilyAwards(sortedFamily);
    const recentRx = familyReactions.filter((r) => r.createdAtMs >= Date.now() - 6000).slice(-6);
    const roundLabel =
      familyRoom.currentRoundMode === 'buzzer'
        ? '🔔 Tombol Bel (Jawab Lisan + Voting)'
        : familyRoom.currentRoundMode === 'typing'
          ? '⌨️ Jawab dengan Ngetik'
          : familyRoom.currentRoundMode === 'estimate'
            ? '🎯 Tebak Dekat (Angka)'
            : familyRoom.currentRoundMode === 'truefalse'
              ? '✅ Benar / Salah Kilat'
              : familyRoom.currentRoundMode === 'clue'
                ? `🕵️ Petunjuk Tahap ${familyRoom.clueStage || 1}/3`
                : familyRoom.currentRoundMode === 'bomb'
                  ? '💣 Jawab Estafet (Bom)'
                  : familyRoom.currentRoundMode === 'poll'
                    ? '📊 Voting Paling...'
                    : '🅰️ Pilihan Ganda';
    const tvClueView =
      familyRoom.currentRoundMode === 'clue' && currentFamilyQuestion
        ? buildProgressiveClues(
            {
              question: currentFamilyQuestion.question,
              options: currentFamilyQuestion.options,
              answerIndex: currentFamilyQuestion.correctIndex,
              category: currentFamilyQuestion.category,
              explanation: currentFamilyQuestion.explanation,
            },
            familyRoom.clueStage || 1
          )
        : null;
    const tvPollTally =
      familyRoom.currentRoundMode === 'poll'
        ? tallyPollVotes(roundAnswers, familyRoom.currentIndex, familyPlayers)
        : [];
    const totalTvFamilyScore = familyPlayers.reduce((acc, p) => acc + p.score, 0);

    return (
      <div
        ref={containerRef}
        className="relative min-h-screen bg-[#0B1120] text-white flex flex-col justify-between p-4 sm:p-8 select-none overflow-hidden"
      >
        <FamilyConfetti active={familyRoom.phase === 'finished'} />
        {tvComeback && (
          <div className="mb-3 rounded-2xl bg-gradient-to-r from-[#FF5C8A] via-[#A855F7] to-[#2563EB] px-5 py-3 text-center font-display font-extrabold text-lg text-white shadow-xl animate-pulse">
            {tvComeback}
          </div>
        )}
        {recentRx.length > 0 && (
          <div className="pointer-events-none fixed bottom-6 right-6 z-40 flex flex-col items-end gap-1.5">
            {recentRx.map((rx) => (
              <div
                key={rx.id}
                className="rounded-2xl bg-[#111827]/90 border border-white/20 px-3.5 py-2 text-base font-bold text-white shadow-xl flex items-center gap-2 animate-bounce"
              >
                <span className="text-2xl">{rx.emoji}</span>
                <span className="text-xs text-slate-200 max-w-[120px] truncate">{rx.senderName}</span>
              </div>
            ))}
          </div>
        )}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExit}
              aria-label="Kembali"
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <span className="px-3 py-1 rounded-xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-xl border-2 border-[#111827]">
              HAH?!
            </span>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#FF5C8A] flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                MODE KELUARGA · KODE {familyRoom.code}
              </p>
              <h1 className="font-display font-extrabold text-xl sm:text-3xl leading-tight">
                {familyRoom.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveCode('');
                setCodeInput('');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-bold cursor-pointer"
            >
              <KeyRound className="w-4 h-4" /> Ganti Kode
            </button>
            <button
              type="button"
              onClick={() => {
                setTvTtsEnabled((v) => {
                  const next = !v;
                  if (!next) stopFamilySpeech();
                  return next;
                });
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
                tvTtsEnabled ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              {tvTtsEnabled ? '🔊 TTS ON' : '🔇 TTS'}
            </button>
            <button
              type="button"
              onClick={() => setShowQr((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-bold cursor-pointer"
            >
              <QrCode className="w-4 h-4" /> QR HP
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:opacity-90 text-xs sm:text-sm font-bold cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              {isFullscreen ? 'Keluar' : 'Fullscreen'}
            </button>
          </div>
        </header>

        <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 py-6 items-stretch">
          {familyRoom.phase === 'waiting' ? (
            <div className="lg:col-span-12 flex flex-col items-center justify-center text-center space-y-6">
              <div className="p-4 rounded-3xl bg-white border-4 border-[#FACC15]">
                <QRCodeSVG
                  value={`${window.location.origin}/family/${familyRoom.code}`}
                  size={190}
                  level="M"
                />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-extrabold uppercase tracking-widest text-[#FACC15]">
                  Scan dari HP atau buka /family
                </p>
                <p className="font-display font-extrabold text-5xl sm:text-7xl tracking-[0.22em]">
                  {familyRoom.code}
                </p>
                {familyRoom.remotePin && (
                  <p className="inline-block mt-2 rounded-xl border border-blue-400/40 bg-blue-500/15 px-4 py-1 text-xs font-bold text-blue-200">
                    PIN Remote Host HP: <span className="font-mono text-sm font-black text-yellow-300 tracking-widest">{familyRoom.remotePin}</span>
                  </p>
                )}
              </div>
              <p className="text-sm sm:text-base text-slate-300 flex items-center gap-2">
                <Users className="w-5 h-5 text-[#FACC15]" /> {sortedFamily.length} pemain sudah bergabung
              </p>
              <div className="flex flex-wrap justify-center gap-2 max-w-2xl">
                {sortedFamily.map((p) => {
                  const pApp = resolvePlayerAppearance({ uid: p.uid, appearanceMap });
                  return (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/10 border border-white/15 font-bold"
                  >
                    <FramedAvatar
                      avatarId={p.avatarId}
                      photoUrl={(p.uid ? avatarMap[p.uid] : null) || p.photoUrl || null}
                      size="sm"
                      appearance={pApp}
                      adminCosmetics={adminCosmetics}
                    />
                    <span>{p.displayName}</span>
                    <PlayerChatBadge appearance={pApp} adminCosmetics={adminCosmetics} />
                    {p.uid && <PlayerTitleBadge uid={p.uid} />}
                  </span>
                  );
                })}
              </div>
            </div>
          ) : familyRoom.phase === 'finished' ? (
            <div className="lg:col-span-12 flex flex-col items-center justify-center text-center space-y-6">
              <Crown className="w-24 h-24 text-[#FACC15]" />
              <h2 className="font-display font-extrabold text-4xl sm:text-6xl">
                Juara Keluarga: {sortedFamily[0]?.displayName || '—'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-4xl">
                {sortedFamily.slice(0, 3).map((p, idx) => {
                  const pApp = resolvePlayerAppearance({ uid: p.uid, appearanceMap });
                  return (
                  <div
                    key={p.id}
                    className={`rounded-3xl p-6 border-2 ${
                      idx === 0
                        ? 'bg-[#FACC15] text-[#111827] border-white scale-105'
                        : 'bg-white/10 border-white/20'
                    }`}
                  >
                    <Trophy className="w-8 h-8 mx-auto mb-2" />
                    <p className="text-xs font-extrabold uppercase">Peringkat #{idx + 1}</p>
                    <div className="mt-2 flex flex-col items-center gap-1">
                      <FramedAvatar
                        avatarId={p.avatarId}
                        photoUrl={(p.uid ? avatarMap[p.uid] : null) || p.photoUrl || null}
                        size="lg"
                        appearance={pApp}
                        adminCosmetics={adminCosmetics}
                      />
                      <p className="font-display font-extrabold text-2xl truncate max-w-full">{p.displayName}</p>
                      <PlayerChatBadge appearance={pApp} adminCosmetics={adminCosmetics} />
                      {p.uid && <PlayerTitleBadge uid={p.uid} />}
                    </div>
                    <p className="font-display font-extrabold text-4xl mt-2">{p.score}</p>
                  </div>
                  );
                })}
              </div>
              {awards.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full max-w-4xl">
                  {awards.map((aw) => (
                    <div key={aw.id} className="rounded-2xl bg-white/10 border border-white/15 p-3">
                      <p className="text-2xl">{aw.emoji}</p>
                      <p className="text-[11px] font-extrabold uppercase text-[#FACC15] mt-1">{aw.label}</p>
                      <p className="font-display font-extrabold text-sm truncate">{aw.playerName}</p>
                      <p className="text-[11px] text-slate-300">{aw.detail}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="lg:col-span-8 flex flex-col justify-between rounded-3xl bg-gradient-to-br from-slate-900 to-[#111827] border-2 border-white/15 p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#FACC15]">
                      Soal {familyRoom.currentIndex + 1} / {familyRoom.questionCount} · {roundLabel}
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
                    {familyRoom.stealActive && (
                      <span className="rounded-lg bg-[#A855F7] text-white px-2.5 py-0.5 text-[11px] font-extrabold">
                        ⚡ REBUT +40
                      </span>
                    )}
                    {familyRoom.paused && (
                      <span className="rounded-lg bg-amber-400 text-[#111827] px-2.5 py-0.5 text-[11px] font-extrabold">
                        ⏸ JEDA
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-2xl bg-[#2563EB] text-white font-display font-extrabold text-xl sm:text-2xl">
                    <Clock className="w-5 h-5" />
                    {familyRoom.durationSec > 0 ? `${remainingFamilySec}d` : '∞'}
                  </span>
                </div>

                {familyRoom.gameVariant === 'coop_ai' && (
                  <div className="grid grid-cols-2 gap-3 rounded-2xl border border-purple-400/35 bg-purple-950/40 p-3 text-center">
                    <div>
                      <p className="text-[11px] font-bold uppercase text-emerald-300">👨‍👩‍👧‍👦 Tim Keluarga</p>
                      <p className="font-display font-extrabold text-2xl sm:text-3xl text-white">{totalTvFamilyScore}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase text-pink-300">🤖 {familyRoom.aiName || 'Bot HAH?!'}</p>
                      <p className="font-display font-extrabold text-2xl sm:text-3xl text-white">{familyRoom.aiScore || 0}</p>
                    </div>
                  </div>
                )}

                {familyRoom.wagerOpen && familyRoom.phase === 'question' && (
                  <div className="rounded-2xl border border-yellow-400/40 bg-yellow-400/10 px-4 py-2 text-center text-sm font-extrabold text-yellow-300">
                    🎲 TARUHAN FINAL DIBUKA! Pasang poin kamu di HP sekarang!
                  </div>
                )}

                {(familyRoom.gameVariant === 'wheel' || familyRoom.wheelState) && familyRoom.wheelState && Date.now() - familyRoom.wheelState.spunAtMs < 15000 && (
                  <div className="flex justify-center py-2">
                    <FamilyWheelOfLuck wheelState={familyRoom.wheelState} compact />
                  </div>
                )}

                <div className="text-center space-y-4">
                  {currentFamilyQuestion?.flagIso && (
                    <div className="flex justify-center">
                      <FlagIcon iso={currentFamilyQuestion.flagIso} size="xl" />
                    </div>
                  )}
                  {tvClueView ? (
                    <div className="space-y-3 text-left max-w-3xl mx-auto">
                      <div className="flex items-center justify-between text-xs font-extrabold text-cyan-300">
                        <span>🕵️ PETUNJUK TAHAP {tvClueView.stage}/3</span>
                        <span className="rounded-lg bg-cyan-500/20 px-2.5 py-0.5 text-yellow-300">
                          Hadiah: {tvClueView.points} poin
                        </span>
                      </div>
                      {tvClueView.clues.map((c, idx) => (
                        <div key={idx} className="rounded-2xl border border-cyan-400/30 bg-cyan-950/40 px-5 py-3.5 text-base sm:text-xl font-bold text-white">
                          <span className="text-cyan-300 mr-2">Clue #{idx + 1}:</span>{c}
                        </div>
                      ))}
                      {familyRoom.phase !== 'reveal' && (
                        <p className="text-center font-mono text-2xl sm:text-4xl font-black tracking-[0.2em] text-yellow-300 pt-1">
                          {tvClueView.maskedAnswer}
                        </p>
                      )}
                    </div>
                  ) : (
                    <h2 className="font-display font-extrabold text-2xl sm:text-4xl lg:text-5xl leading-tight">
                      {currentFamilyQuestion?.question || 'Memuat pertanyaan…'}
                    </h2>
                  )}
                  {familyRoom.currentRoundMode !== 'poll' && !tvClueView && (
                    <div className="flex justify-center">
                      <QuestionFormulaHint question={currentFamilyQuestion} variant="dark" />
                    </div>
                  )}
                  {familyRoom.currentRoundMode === 'bomb' && familyRoom.phase === 'question' && (
                    <div className="inline-block rounded-3xl border-2 border-rose-400 bg-rose-950/60 px-8 py-4 space-y-1">
                      <p className="text-xs font-extrabold uppercase text-rose-300 animate-pulse">💣 BOM DI TANGAN</p>
                      <p className="font-display font-extrabold text-3xl sm:text-4xl text-white">
                        {familyRoom.bombHolderName || 'Pemain'}
                      </p>
                      <p className="font-mono text-4xl font-black text-yellow-300">{bombRemainingSec}d</p>
                    </div>
                  )}
                  {familyRoom.currentRoundMode === 'poll' && familyRoom.phase === 'reveal' && (
                    <div className="max-w-2xl mx-auto space-y-3 text-left pt-2">
                      {tvPollTally.map((row) => {
                        const rowApp = resolvePlayerAppearance({ uid: row.uid, appearanceMap });
                        return (
                        <div key={row.playerId} className="space-y-1">
                          <div className="flex items-center justify-between text-sm font-bold">
                            <span className="flex items-center gap-2 text-white">
                              <FramedAvatar
                                avatarId={row.avatarId}
                                photoUrl={(row.uid ? avatarMap[row.uid] : null) || row.photoUrl || null}
                                size="sm"
                                appearance={rowApp}
                                adminCosmetics={adminCosmetics}
                              />
                              <span>{row.displayName}</span>
                              <PlayerChatBadge appearance={rowApp} adminCosmetics={adminCosmetics} />
                            </span>
                            <span className="text-yellow-300">{row.votes} suara ({row.pct}%)</span>
                          </div>
                          <div className="h-4 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#2563EB] via-[#A855F7] to-[#FF5C8A] transition-all duration-700"
                              style={{ width: `${Math.max(row.pct, row.votes > 0 ? 8 : 0)}%` }}
                            />
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  )}
                  {familyRoom.currentRoundMode === 'truefalse' && familyRoom.currentQuestionStatement && (
                    <div className="inline-block rounded-2xl bg-[#2563EB]/30 border-2 border-[#FACC15] px-6 py-3 text-xl sm:text-3xl font-display font-extrabold text-[#FACC15]">
                      {familyRoom.currentQuestionStatement}
                    </div>
                  )}
                  {familyRoom.currentRoundMode === 'estimate' && familyRoom.phase !== 'reveal' && (
                    <p className="text-sm font-bold text-sky-300">
                      🎯 Tebak angka sedekat mungkin dari HP{familyRoom.currentQuestionNumericUnit ? ` (satuan: ${familyRoom.currentQuestionNumericUnit})` : ''}!
                    </p>
                  )}
                </div>

                {(familyRoom.phase === 'buzzed' || familyRoom.phase === 'voting') &&
                  familyRoom.buzzerWinnerName && (
                    <div className="rounded-3xl bg-[#FACC15] text-[#111827] p-5 text-center space-y-2 border-4 border-white">
                      <p className="text-xs font-extrabold uppercase tracking-widest flex items-center justify-center gap-2">
                        <BellRing className="w-4 h-4 animate-bounce" /> PALING CEPAT MENEKAN BEL!
                      </p>
                      {(() => {
                        const buzzP = familyPlayers.find((fp) => fp.id === familyRoom.buzzerWinnerId);
                        const buzzApp = resolvePlayerAppearance({ uid: buzzP?.uid, appearanceMap });
                        return (
                          <div className="flex items-center justify-center gap-3 flex-wrap">
                            <FramedAvatar
                              avatarId={buzzP?.avatarId || familyRoom.buzzerWinnerAvatar || 'petir'}
                              photoUrl={(buzzP?.uid ? avatarMap[buzzP.uid] : null) || buzzP?.photoUrl || null}
                              size="md"
                              appearance={buzzApp}
                              adminCosmetics={adminCosmetics}
                            />
                            <p className="font-display font-extrabold text-3xl sm:text-5xl">
                              {familyRoom.buzzerWinnerName}
                            </p>
                            <PlayerChatBadge appearance={buzzApp} adminCosmetics={adminCosmetics} />
                            {buzzP?.uid && <PlayerTitleBadge uid={buzzP.uid} />}
                          </div>
                        );
                      })()}
                      <p className="text-sm font-bold">
                        Silakan jawab lisan sekarang — pemain lain vote Betul / Salah di HP!
                      </p>
                      {voteStats.total > 0 && (
                        <div className="flex items-center justify-center gap-6 pt-2 text-lg font-extrabold">
                          <span className="inline-flex items-center gap-1.5 text-emerald-800">
                            <ThumbsUp className="w-5 h-5" /> {voteStats.yes}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-rose-800">
                            <ThumbsDown className="w-5 h-5" /> {voteStats.no}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                {familyRoom.phase === 'reveal' && currentFamilyQuestion && (
                  <div className="rounded-3xl bg-emerald-500/20 border-2 border-emerald-400 p-5 text-center space-y-2">
                    <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-300">
                      Jawaban Benar
                    </p>
                    <p className="font-display font-extrabold text-2xl sm:text-4xl text-white">
                      {currentFamilyQuestion.options[currentFamilyQuestion.correctIndex]}
                    </p>
                    <p className="text-sm text-emerald-100">{currentFamilyQuestion.explanation}</p>
                    {familyRoom.revealSummary && (
                      <p className="text-xs font-bold text-[#FACC15] pt-1">{familyRoom.revealSummary}</p>
                    )}
                  </div>
                )}

                {familyRoom.currentRoundMode === 'mcq' &&
                  familyRoom.showOptionsOnTv &&
                  currentFamilyQuestion &&
                  familyRoom.phase !== 'reveal' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {currentFamilyQuestion.options.map((opt, idx) => (
                        <div
                          key={idx}
                          className="rounded-2xl bg-white/10 border-2 border-white/20 px-5 py-4 flex items-center gap-3 text-lg sm:text-xl font-bold"
                        >
                          <span className="w-9 h-9 rounded-xl bg-[#FACC15] text-[#111827] font-display font-extrabold inline-flex items-center justify-center shrink-0">
                            {OPTION_LETTERS[idx]}
                          </span>
                          <span className="truncate">{opt}</span>
                        </div>
                      ))}
                    </div>
                  )}

                {(familyRoom.currentRoundMode === 'typing' || familyRoom.currentRoundMode === 'estimate' || familyRoom.currentRoundMode === 'truefalse') && roundAnswers.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-2">
                    {roundAnswers.map((a) => (
                      <span
                        key={a.playerId}
                        className="px-3.5 py-1.5 rounded-xl bg-white/10 border border-white/20 text-xs sm:text-sm font-bold"
                      >
                        {a.displayName}:{' '}
                        {familyRoom.phase === 'reveal'
                          ? a.roundMode === 'typing'
                            ? `"${a.typedText}"`
                            : a.roundMode === 'estimate'
                              ? `${a.numericGuess}`
                              : a.tfChoice ? 'BENAR' : 'SALAH'
                          : 'Sudah kirim ✓'}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-4 rounded-3xl bg-white/5 border-2 border-white/15 p-5 space-y-3">
                <p className="font-display font-extrabold text-lg text-[#FACC15] flex items-center gap-2">
                  <Trophy className="w-5 h-5" /> Skor Keluarga
                </p>
                {familyRoom.gameVariant === 'team' && (
                  <div className="grid grid-cols-2 gap-2 pb-1">
                    {teamStandings.map((t) => (
                      <div key={t.teamId} className="rounded-xl bg-white/5 border border-white/15 px-3 py-2 flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold truncate flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full inline-block shrink-0" style={{ backgroundColor: t.color }} />
                          {t.label.replace('Tim ', '')}
                        </span>
                        <span className="font-display font-extrabold text-sm">{t.score}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="space-y-2.5">
                  {sortedFamily.map((p, idx) => {
                    const pApp = resolvePlayerAppearance({ uid: p.uid, appearanceMap });
                    return (
                    <div
                      key={p.id}
                      className={`rounded-2xl px-4 py-3 flex items-center gap-3 border ${
                        idx === 0
                          ? 'bg-[#2563EB]/30 border-[#FACC15]'
                          : 'bg-white/5 border-white/10'
                      } ${p.eliminated ? 'opacity-50' : ''}`}
                    >
                      <span className="font-display font-extrabold text-xl w-7 text-center text-[#FACC15]">
                        {idx + 1}
                      </span>
                      <FramedAvatar
                        avatarId={p.avatarId}
                        photoUrl={(p.uid ? avatarMap[p.uid] : null) || p.photoUrl || null}
                        size="sm"
                        appearance={pApp}
                        adminCosmetics={adminCosmetics}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-extrabold text-base truncate flex items-center gap-1.5">
                            {p.teamId && (
                              <span
                                className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                                style={{ backgroundColor: FAMILY_TEAM_META[p.teamId]?.color || '#fff' }}
                              />
                            )}
                            <span className="truncate">{p.displayName}</span>
                          </p>
                          <PlayerChatBadge appearance={pApp} adminCosmetics={adminCosmetics} />
                          {p.uid && <PlayerTitleBadge uid={p.uid} />}
                        </div>
                        <p className="text-xs text-slate-400">
                          {p.correctCount} benar
                          {familyRoom.gameVariant === 'survival_family' && (
                            <span className="ml-1.5">
                              {'❤️'.repeat(Math.max(0, p.lives ?? familyRoom.maxLives ?? 3)) || '💀'}
                            </span>
                          )}
                        </p>
                      </div>
                      <span className="font-display font-extrabold text-2xl">{p.score}</span>
                    </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </main>

        <footer className="flex items-center justify-between text-xs text-slate-500 border-t border-white/10 pt-3">
          <span>HAH?! TV MODE · Mode Keluarga (Tanpa Login)</span>
          <span>Room #{familyRoom.code}</span>
        </footer>

        {showQr && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div className="bg-white text-[#111827] rounded-3xl p-6 text-center space-y-4 max-w-xs w-full">
              <h3 className="font-display font-extrabold text-lg">Gabung dari HP Keluarga</h3>
              <div className="inline-block p-3 rounded-2xl border-2 border-[#111827]">
                <QRCodeSVG value={`${window.location.origin}/family/${familyRoom.code}`} size={200} level="M" />
              </div>
              <p className="font-display font-extrabold text-2xl tracking-[0.2em]">{familyRoom.code}</p>
              <button
                type="button"
                onClick={() => setShowQr(false)}
                className="w-full py-2.5 rounded-xl bg-[#111827] text-white font-bold text-sm cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- STANDARD MULTIPLAYER TV BROADCAST STAGE (DUEL / ROOM PARTY) ---
  return (
    <div
      ref={containerRef}
      className={`min-h-screen text-white flex flex-col justify-between p-4 sm:p-8 select-none ${
        hostTvThemeCls || 'bg-[#0B1120]'
      }`}
    >
      {/* Top Broadcast Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            aria-label="Kembali"
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="px-3 py-1 rounded-xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-xl border-2 border-[#111827]">
            HAH?!
          </span>
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#FACC15] flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
              {session?.active ? 'LIVE TV MODE · TANPA LOGIN (READ-ONLY)' : `HAH?! TV MODE · #${activeCode}`}
            </p>
            <h1 className="font-display font-extrabold text-xl sm:text-3xl leading-tight">
              {session?.title || `Pertandingan #${activeCode}`}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveCode('');
              setCodeInput('');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-bold cursor-pointer"
          >
            <KeyRound className="w-4 h-4" /> Ganti Kode
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 text-xs sm:text-sm font-bold">
            <Eye className="w-4 h-4 text-[#FACC15]" /> {viewerCount} Penonton
          </span>
          <button
            type="button"
            onClick={() => setShowQr((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-bold cursor-pointer"
          >
            <QrCode className="w-4 h-4" /> QR
          </button>
          <button
            type="button"
            onClick={handleCast}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-bold cursor-pointer"
          >
            <Cast className="w-4 h-4" /> Cast
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:opacity-90 text-xs sm:text-sm font-bold cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            {isFullscreen ? 'Keluar' : 'Fullscreen'}
          </button>
        </div>
      </header>

      {castHint && (
        <div className="mt-3 rounded-2xl bg-amber-500/20 border border-amber-400/50 px-4 py-2 text-xs text-amber-200 flex items-center justify-between">
          <span>{castHint}</span>
          <button type="button" onClick={() => setCastHint(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main 16:9 Stage */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 py-6 items-stretch">
        {!session ? (
          <div className="lg:col-span-12 flex flex-col items-center justify-center text-center space-y-4">
            <Tv className="w-20 h-20 text-slate-600" />
            <h2 className="font-display font-extrabold text-3xl">Menunggu Siaran Room #{activeCode}</h2>
            <p className="text-base text-slate-400 max-w-xl">
              Pastikan pemilik room sudah membuka <strong>TV Mode</strong> di lobi Duel, Room Party, atau membuat room di <strong>Mode Keluarga</strong>.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCode('');
                setCodeInput('');
              }}
              className="rounded-xl bg-white/10 hover:bg-white/20 px-4 py-2.5 text-sm font-bold cursor-pointer"
            >
              Coba Kode Lain
            </button>
          </div>
        ) : session.status === 'finished' ? (
          <div className="lg:col-span-12 flex flex-col items-center justify-center text-center space-y-6">
            <Crown className="w-24 h-24 text-[#FACC15]" />
            <p className="text-sm font-extrabold uppercase tracking-widest text-[#FACC15]">
              Pertandingan Selesai
            </p>
            <h2 className="font-display font-extrabold text-4xl sm:text-6xl">
              Juara: {session.winnerName || sortedPlayers[0]?.displayName || '—'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-4xl">
              {sortedPlayers.slice(0, 3).map((p, idx) => {
                const pApp = resolvePlayerAppearance({ uid: p.uid, appearanceMap });
                return (
                <div
                  key={p.uid}
                  className={`rounded-3xl p-6 border-2 ${
                    idx === 0
                      ? 'bg-[#FACC15] text-[#111827] border-white scale-105'
                      : 'bg-white/10 border-white/20'
                  }`}
                >
                  <Trophy className="w-8 h-8 mx-auto mb-2" />
                  <p className="text-xs font-extrabold uppercase">Peringkat #{idx + 1}</p>
                  <div className="mt-2 flex flex-col items-center gap-1">
                    <FramedAvatar
                      avatarId={p.avatarId}
                      photoUrl={avatarMap[p.uid] || p.photoUrl || null}
                      size="lg"
                      appearance={pApp}
                      adminCosmetics={adminCosmetics}
                    />
                    <p className="font-display font-extrabold text-2xl truncate max-w-full">{p.displayName}</p>
                    <PlayerChatBadge appearance={pApp} adminCosmetics={adminCosmetics} />
                    <PlayerTitleBadge uid={p.uid} />
                  </div>
                  <p className="font-display font-extrabold text-4xl mt-2">
                    {p.score.toLocaleString('id-ID')}
                  </p>
                </div>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            <div className={`${session.showLeaderboard ? 'lg:col-span-8' : 'lg:col-span-12'} flex flex-col justify-between rounded-3xl bg-gradient-to-br from-slate-900 to-[#111827] border-2 border-white/15 p-6 sm:p-8`}>
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-sky-400">
                  Ronde {Math.min(session.totalQuestions, session.currentIndex + 1)} / {session.totalQuestions}
                </span>
                <span className="inline-flex items-center gap-2 px-5 py-2 rounded-2xl bg-[#2563EB] text-white font-display font-extrabold text-2xl sm:text-3xl">
                  <Clock className="w-6 h-6" /> {Math.max(0, Math.ceil(session.timeRemainingSec))}d
                </span>
              </div>

              <div className="my-6 text-center space-y-5">
                {session.showQuestion && session.currentQuestionText ? (
                  <>
                    {session.currentFlagIso && (
                      <div className="flex justify-center">
                        <FlagIcon iso={session.currentFlagIso} size="xl" />
                      </div>
                    )}
                    <h2 className="font-display font-extrabold text-2xl sm:text-4xl lg:text-5xl leading-tight">
                      {session.currentQuestionText}
                    </h2>
                  </>
                ) : (
                  <p className="font-display font-bold text-2xl sm:text-3xl text-slate-400">
                    {session.status === 'waiting'
                      ? 'Menunggu host memulai pertandingan…'
                      : 'Pertanyaan disembunyikan oleh host'}
                  </p>
                )}
              </div>

              {session.showAnswers && session.currentOptions?.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  {session.currentOptions.map((opt, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl bg-white/10 border-2 border-white/20 px-5 py-4 flex items-center gap-4 text-lg sm:text-2xl font-bold"
                    >
                      <span className="w-10 h-10 rounded-xl bg-[#FACC15] text-[#111827] font-display font-extrabold inline-flex items-center justify-center shrink-0">
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="truncate">{opt}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {session.showLeaderboard && (
              <div className="lg:col-span-4 flex flex-col gap-4">
                <div className="rounded-3xl bg-white/5 border-2 border-white/15 p-5 space-y-3 flex-1">
                  <p className="font-display font-extrabold text-lg text-[#FACC15] flex items-center gap-2">
                    <Trophy className="w-5 h-5" /> Scoreboard Live
                  </p>
                  <div className="space-y-2.5">
                    {sortedPlayers.map((p, idx) => {
                      const pApp = resolvePlayerAppearance({ uid: p.uid, appearanceMap });
                      return (
                      <div
                        key={p.uid}
                        className={`rounded-2xl px-4 py-3 flex items-center gap-3 border ${
                          idx === 0
                            ? 'bg-[#2563EB]/30 border-[#FACC15]'
                            : 'bg-white/5 border-white/10'
                        }`}
                      >
                        <span className="font-display font-extrabold text-xl w-7 text-center text-[#FACC15]">
                          {idx + 1}
                        </span>
                        <FramedAvatar
                          avatarId={p.avatarId}
                          photoUrl={avatarMap[p.uid] || p.photoUrl || null}
                          size="sm"
                          appearance={pApp}
                          adminCosmetics={adminCosmetics}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="font-extrabold text-base sm:text-lg truncate">{p.displayName}</p>
                            <PlayerChatBadge appearance={pApp} adminCosmetics={adminCosmetics} />
                            <PlayerTitleBadge uid={p.uid} />
                          </div>
                          <p className="text-xs text-slate-400">
                            {p.correctCount} benar · {p.combo}x combo
                          </p>
                        </div>
                        <span className="font-display font-extrabold text-2xl text-white">
                          {p.score.toLocaleString('id-ID')}
                        </span>
                      </div>
                      );
                    })}
                  </div>
                </div>

                {session.showChat && chatFeed.length > 0 && (
                  <div className="rounded-3xl bg-white/5 border border-white/10 p-4 space-y-2">
                    <p className="text-xs font-extrabold uppercase text-slate-400">Live Chat</p>
                    {chatFeed.map((m) => (
                      <p key={m.id} className="text-xs sm:text-sm truncate">
                        <strong className="text-[#FACC15]">{m.senderName}:</strong> {m.text}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="flex items-center justify-between text-xs text-slate-500 border-t border-white/10 pt-3">
        <span>HAH?! TV MODE · Tanpa Login · Mode Penonton Aman</span>
        <span>Room #{activeCode}</span>
      </footer>

      {showQr && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white text-[#111827] rounded-3xl p-6 text-center space-y-4 max-w-xs w-full">
            <h3 className="font-display font-extrabold text-lg">Scan di Smart TV / HP</h3>
            <div className="inline-block p-3 rounded-2xl border-2 border-[#111827]">
              <QRCodeSVG value={broadcastUrl} size={200} level="M" />
            </div>
            <p className="text-[11px] break-all font-mono text-slate-600">{broadcastUrl}</p>
            <button
              type="button"
              onClick={() => setShowQr(false)}
              className="w-full py-2.5 rounded-xl bg-[#111827] text-white font-bold text-sm cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
