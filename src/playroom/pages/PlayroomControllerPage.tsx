import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Compass,
  Crown,
  Eraser,
  Eye,
  Flag,
  Gamepad2,
  MessageSquare,
  Play,
  Send,
  Smartphone,
  Trophy,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { PLAYROOM_GAMES_BY_ID } from '../catalog';
import {
  clearPlayroomSession,
  loadPlayroomSession,
  PlayroomSocketClient,
  savePlayroomSession,
} from '../network/playroomClient';
import {
  recordPlayroomMatchResult,
  submitPlayroomReport,
} from '../services/playroomFirestoreService';
import { sanitizeDisplayName, sanitizeRoomCode } from '../logic/playroomLogic';
import type {
  PlayroomConnectionStatus,
  PlayroomControllerType,
  PlayroomGameStatePayload,
  PlayroomInputType,
  PlayroomMatchResult,
  PlayroomPrivatePrompt,
  PlayroomRoomSnapshot,
} from '../types/playroom';
import { TouchController } from '../controllers/TouchController';
import { MotionController } from '../controllers/MotionController';
import { HybridController } from '../controllers/HybridController';
import { GameBoardRenderer } from '../components/GameBoardRenderer';
import { PlayroomWordmark } from '../components/PlayroomWordmark';
import { PlayerTitleBadge } from '../../components/PlayerTitleBadge';
import { QuestionFormulaHint } from '../../components/QuestionFormulaHint';
import { usePlayerAvatars } from '../../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from '../../components/PlayerCosmeticUI';

interface PlayroomControllerPageProps {
  roomCode: string;
  spectateMode?: boolean;
  defaultDisplayName: string;
  defaultAvatarId: string;
  userUid?: string;
  onExit: () => void;
  onShowToast: (msg: string) => void;
}

const DRAW_COLORS = ['#111827', '#2563EB', '#FF5C8A', '#10B981', '#FACC15', '#A855F7'];

export const PlayroomControllerPage: React.FC<PlayroomControllerPageProps> = ({
  roomCode: initialCode,
  spectateMode = false,
  defaultDisplayName,
  defaultAvatarId,
  userUid,
  onExit,
  onShowToast,
}) => {
  const cleanCode = sanitizeRoomCode(initialCode);
  const clientRef = useRef<PlayroomSocketClient | null>(null);
  const seqRef = useRef(0);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastDrawPtRef = useRef<{ x: number; y: number } | null>(null);

  const [connStatus, setConnStatus] = useState<PlayroomConnectionStatus>('connecting');
  const [statusError, setStatusError] = useState('');
  const [joined, setJoined] = useState(false);
  const [myPlayerId, setMyPlayerId] = useState('');
  const [snapshot, setSnapshot] = useState<PlayroomRoomSnapshot | null>(null);
  const [gameState, setGameState] = useState<PlayroomGameStatePayload | null>(null);
  const [privatePrompt, setPrivatePrompt] = useState<PlayroomPrivatePrompt | null>(null);
  const [lastResult, setLastResult] = useState<PlayroomMatchResult | null>(null);

  const [nameInput, setNameInput] = useState(defaultDisplayName || 'Pemain HAH');
  const [controllerType, setControllerType] = useState<PlayroomControllerType>('touch');
  const [chatText, setChatText] = useState('');
  const [showChat, setShowChat] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('Perilaku tidak pantas');
  const [reportDetails, setReportDetails] = useState('');

  // Game-specific local inputs
  const [textAnswer, setTextAnswer] = useState('');
  const [drawColor, setDrawColor] = useState('#111827');
  const [drawSize, setDrawSize] = useState(5);
  const [quizAnsweredRound, setQuizAnsweredRound] = useState<number | null>(null);
  const [bluffSubmittedRound, setBluffSubmittedRound] = useState<number | null>(null);
  const [bluffVotedRound, setBluffVotedRound] = useState<number | null>(null);

  // Screen Wake Lock while controller is mounted
  useEffect(() => {
    let sentinel: { release: () => Promise<void> } | null = null;
    const reqWake = async () => {
      try {
        const nav = navigator as Navigator & {
          wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
        };
        if (nav.wakeLock) {
          sentinel = await nav.wakeLock.request('screen');
        }
      } catch {
        // unsupported or battery saver mode
      }
    };
    reqWake();
    return () => {
      sentinel?.release().catch(() => {});
    };
  }, []);

  // Connect & auto-rejoin saved player session if available
  useEffect(() => {
    const client = new PlayroomSocketClient();
    clientRef.current = client;

    client.connect({
      onStatus: async (st, err) => {
        setConnStatus(st);
        if (err) setStatusError(err);

        if (st === 'connected') {
          if (spectateMode) {
            const specRes = await client.spectateRoom({
              roomCode: cleanCode,
              displayName: sanitizeDisplayName(nameInput),
            });
            if (specRes.ok && specRes.room) {
              setJoined(true);
              setSnapshot(specRes.room);
              setGameState(specRes.room.gameState);
            } else {
              setStatusError(specRes.error || 'Tidak bisa masuk sebagai penonton.');
            }
            return;
          }

          const saved = loadPlayroomSession(cleanCode);
          if (saved) {
            const rej = await client.joinRoom({
              roomCode: cleanCode,
              playerId: saved.playerId,
              playerToken: saved.playerToken,
              displayName: saved.displayName,
              avatarId: saved.avatarId,
              controllerType,
              uid: userUid,
            });
            if (rej.ok && rej.room && rej.playerId && rej.playerToken) {
              setJoined(true);
              setMyPlayerId(rej.playerId);
              setSnapshot(rej.room);
              setGameState(rej.room.gameState);
              setStatusError('');
              return;
            } else {
              clearPlayroomSession(cleanCode);
            }
          }
        }
      },
      onRoomState: (snap) => {
        setSnapshot(snap);
        if (snap.gameState) setGameState(snap.gameState);
        if (snap.phase === 'lobby') {
          setGameState(null);
          setPrivatePrompt(null);
          setQuizAnsweredRound(null);
          setBluffSubmittedRound(null);
          setBluffVotedRound(null);
        }
        if (snap.phase === 'results' && snap.lastResult) {
          setLastResult(snap.lastResult);
        }
      },
      onGameState: (gs) => {
        setGameState(gs);
      },
      onPrivatePrompt: (p) => {
        setPrivatePrompt(p);
      },
      onMatchFinished: (res) => {
        setLastResult(res);
        recordPlayroomMatchResult(res).catch(() => {});
      },
      onKicked: (reason) => {
        clearPlayroomSession(cleanCode);
        setJoined(false);
        setStatusError(reason);
      },
      onRoomClosed: (reason) => {
        clearPlayroomSession(cleanCode);
        setStatusError(reason);
      },
    });

    return () => {
      client.disconnect();
    };
  }, [cleanCode, spectateMode]);

  const handleJoinNow = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = clientRef.current;
    if (!client) return;
    setStatusError('');
    const cleanName = sanitizeDisplayName(nameInput);
    try {
      const res = await client.joinRoom({
        roomCode: cleanCode,
        displayName: cleanName,
        avatarId: defaultAvatarId,
        controllerType,
        uid: userUid,
      });
      if (!res.ok || !res.room || !res.playerId || !res.playerToken || !res.roomId) {
        setStatusError(res.error || 'Gagal bergabung ke room.');
        return;
      }
      savePlayroomSession({
        roomCode: cleanCode,
        roomId: res.roomId,
        playerId: res.playerId,
        playerToken: res.playerToken,
        displayName: cleanName,
        avatarId: defaultAvatarId,
        savedAtMs: Date.now(),
      });
      setMyPlayerId(res.playerId);
      setJoined(true);
      setSnapshot(res.room);
      setGameState(res.room.gameState);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Gagal menghubungi server.');
    }
  };

  const sendInput = useCallback(
    (inputType: PlayroomInputType, payload?: Record<string, unknown>) => {
      if (spectateMode || !snapshot || !gameState || !myPlayerId) return;
      seqRef.current += 1;
      clientRef.current?.sendInput({
        roomId: snapshot.roomId,
        matchId: gameState.matchId,
        playerId: myPlayerId,
        inputType,
        seq: seqRef.current,
        timestamp: Date.now(),
        payload,
      });
    },
    [spectateMode, snapshot, gameState, myPlayerId]
  );

  const me = snapshot?.players.find((p) => p.id === myPlayerId) || null;
  const controllerUids = [me?.uid, userUid];
  const controllerAvatarMap = usePlayerAvatars(controllerUids);
  const { appearanceMap: controllerAppearanceMap, adminCosmetics } =
    usePublicAppearances(controllerUids);
  const myAppearance = resolvePlayerAppearance({
    uid: me?.uid || userUid,
    isMe: true,
    appearanceMap: controllerAppearanceMap,
    localUserUid: userUid,
  });
  const activeGame = gameState || snapshot?.gameState || null;
  const gameDef = snapshot ? PLAYROOM_GAMES_BY_ID[snapshot.gameId] : null;
  const supportsMotion = Boolean(gameDef?.controllers.includes('motion'));

  const handleLeave = () => {
    clearPlayroomSession(cleanCode);
    clientRef.current?.leaveRoom();
    onExit();
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    clientRef.current?.sendChat(chatText);
    setChatText('');
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await submitPlayroomReport({
        roomCode: cleanCode,
        gameId: snapshot?.gameId || 'playroom',
        targetName: `Room ${cleanCode}`,
        reason: reportReason,
        details: reportDetails,
        reporterName: me?.displayName || nameInput,
      });
      setShowReport(false);
      setReportDetails('');
      onShowToast('Laporan berhasil dikirim ke admin.');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal mengirim laporan.');
    }
  };

  // Terminal / Room Closed screen
  if (connStatus === 'room_closed') {
    return (
      <div className="min-h-screen bg-[#0B1120] text-white flex flex-col items-center justify-center p-6 text-center gap-4">
        <AlertTriangle className="w-12 h-12 text-[#FACC15]" />
        <h1 className="font-display font-extrabold text-2xl">Room Ditutup</h1>
        <p className="text-sm text-slate-400 max-w-xs">{statusError || 'Host telah menutup room ini.'}</p>
        <button
          type="button"
          onClick={onExit}
          className="px-6 py-3 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm cursor-pointer"
        >
          Kembali ke Playroom
        </button>
      </div>
    );
  }

  // Spectator Read-Only View
  if (spectateMode && joined && snapshot) {
    return (
      <div className="min-h-screen bg-[#0B1120] text-white flex flex-col">
        <header className="h-14 px-4 bg-[#111827] border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLeave}
              className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FACC15]">
              <Eye className="w-4 h-4" /> PENONTON · {snapshot.code}
            </span>
          </div>
          <span className="text-[11px] font-bold text-slate-400">Read-Only</span>
        </header>

        <div className="flex-1 min-h-0 flex flex-col">
          {snapshot.phase === 'playing' && activeGame ? (
            <div className="flex-1 min-h-[360px]">
              <GameBoardRenderer
                gameState={activeGame}
                players={snapshot.players}
                showScores={snapshot.settings.showScoreToSpectators}
              />
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
              <PlayroomWordmark dark compact />
              <p className="text-lg font-display font-extrabold">{gameDef?.name}</p>
              <p className="text-xs text-slate-400">
                {snapshot.phase === 'lobby'
                  ? `Menunggu host memulai (${snapshot.players.length}/${snapshot.settings.maxPlayers} pemain)`
                  : `Pertandingan selesai!`}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Pre-Join Form Screen
  if (!joined) {
    return (
      <div className="min-h-screen bg-[#0B1120] text-white flex flex-col items-center justify-center p-5">
        <div className="w-full max-w-sm rounded-3xl bg-[#111827] border-2 border-slate-700 p-6 space-y-5 shadow-2xl">
          <div className="flex items-center justify-between">
            <PlayroomWordmark compact dark />
            <span className="px-2.5 py-1 rounded-lg bg-[#FACC15] text-[#111827] font-mono font-extrabold text-sm">
              {cleanCode}
            </span>
          </div>

          <form onSubmit={handleJoinNow} className="space-y-4">
            <label className="block space-y-1.5 text-xs font-bold">
              <span className="text-slate-300">Nama di Layar TV</span>
              <input
                type="text"
                maxLength={24}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Nama kamu..."
                className="w-full rounded-2xl bg-slate-950 border-2 border-slate-700 focus:border-[#FACC15] outline-none px-4 py-3 text-base font-bold text-white"
              />
            </label>

            <div className="space-y-1.5 text-xs font-bold">
              <span className="text-slate-300">Pilih Tipe Controller</span>
              <div className="grid grid-cols-3 gap-2">
                {(['touch', 'motion', 'hybrid'] as PlayroomControllerType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setControllerType(t)}
                    className={`py-2.5 rounded-xl border-2 text-xs font-extrabold uppercase cursor-pointer ${
                      controllerType === t
                        ? 'bg-[#2563EB] border-white text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {statusError && (
              <div className="rounded-xl bg-rose-950/70 border border-rose-500 p-3 text-xs font-bold text-rose-200">
                {statusError}
              </div>
            )}

            <button
              type="submit"
              disabled={connStatus !== 'connected'}
              className="w-full py-3.5 rounded-2xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] font-display font-extrabold text-base disabled:opacity-50 cursor-pointer"
            >
              {connStatus === 'connected' ? 'GABUNG SEBAGAI PEMAIN' : 'Menghubungkan Server...'}
            </button>

            <button
              type="button"
              onClick={onExit}
              className="w-full py-2 text-xs font-bold text-slate-400 hover:text-white cursor-pointer"
            >
              Kembali
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Draw canvas helpers
  const sendDrawStroke = (x1: number, y1: number, x2: number, y2: number) => {
    sendInput('DRAW_STROKE', { x1, y1, x2, y2, color: drawColor, size: drawSize });
    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.strokeStyle = drawColor;
      ctx.lineWidth = drawSize;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1 * canvas.width, y1 * canvas.height);
      ctx.lineTo(x2 * canvas.width, y2 * canvas.height);
      ctx.stroke();
    }
  };

  const getCanvasNorm = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-white flex flex-col select-none">
      {/* Compact Controller Header */}
      <header className="h-14 shrink-0 px-3 bg-[#111827] border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={handleLeave}
            aria-label="Keluar room"
            className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          {me && (
            <span
              style={{ backgroundColor: me.color }}
              className="px-2.5 py-1 rounded-lg font-display font-extrabold text-xs text-white shrink-0"
            >
              {me.slotLabel}
            </span>
          )}
          <FramedAvatar
            avatarId={me?.avatarId || defaultAvatarId}
            photoUrl={(me?.uid ? controllerAvatarMap[me.uid] : null) || (userUid ? controllerAvatarMap[userUid] : null) || null}
            size="sm"
            appearance={myAppearance}
            adminCosmetics={adminCosmetics}
          />
          <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
            <span className="font-display font-extrabold text-sm truncate">
              {me?.displayName || nameInput}
            </span>
            <PlayerChatBadge appearance={myAppearance} adminCosmetics={adminCosmetics} />
            {(me?.uid || userUid) && (
              <PlayerTitleBadge uid={me?.uid || userUid} className="text-[9px] py-0.5 px-1 hidden sm:inline-flex" />
            )}
          </div>
          {me?.isHost && <Crown className="w-4 h-4 text-[#FACC15] shrink-0" />}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              connStatus === 'connected' ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
            title={connStatus}
          />
          {snapshot?.settings.chatEnabled && (
            <button
              type="button"
              onClick={() => setShowChat((v) => !v)}
              aria-label="Chat Room"
              className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowReport(true)}
            aria-label="Laporkan"
            className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center text-rose-400 cursor-pointer"
          >
            <Flag className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Controller Body */}
      <main className="flex-1 flex flex-col justify-between p-4 gap-4 max-w-lg w-full mx-auto">
        {connStatus === 'reconnecting' && (
          <div className="rounded-2xl bg-amber-900/60 border border-amber-400 p-3 text-xs font-bold text-amber-200 flex items-center gap-2">
            <WifiOff className="w-4 h-4" /> Koneksi terputus, menyambung ulang... Slotmu tetap aman 60 detik!
          </div>
        )}

        {/* LOBBY STATE */}
        {snapshot?.phase === 'lobby' && (
          <div className="flex-1 flex flex-col justify-center gap-5 text-center">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase text-[#FACC15] tracking-wider">
                Room {snapshot.code} · {snapshot.players.length}/{snapshot.settings.maxPlayers} pemain
              </p>
              <h1 className="font-display font-extrabold text-3xl">{gameDef?.name}</h1>
              <p className="text-xs text-slate-400">Lihat layar TV untuk memulai permainan!</p>
            </div>

            {supportsMotion && (
              <div className="flex items-center justify-center gap-2">
                {(['touch', 'motion', 'hybrid'] as PlayroomControllerType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setControllerType(t);
                      clientRef.current?.updateProfile({ controllerType: t });
                    }}
                    className={`px-3.5 py-2 rounded-xl border-2 text-xs font-extrabold uppercase flex items-center gap-1 cursor-pointer ${
                      controllerType === t
                        ? 'bg-[#2563EB] border-white text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    {t === 'motion' ? <Compass className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
                    {t}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => clientRef.current?.setReady(!me?.ready)}
              className={`w-full py-5 rounded-3xl border-2 font-display font-extrabold text-xl flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 ${
                me?.ready
                  ? 'bg-emerald-500 border-white text-slate-950'
                  : 'bg-[#111827] border-[#FACC15] text-[#FACC15]'
              }`}
            >
              <CheckCircle2 className="w-6 h-6" />
              {me?.ready ? 'SIAP MAIN!' : 'TEKAN JIKA SIAP'}
            </button>

            {me?.isHost && (
              <button
                type="button"
                onClick={async () => {
                  const res = await clientRef.current?.startMatch();
                  if (res && !res.ok) onShowToast(res.error || 'Gagal mulai.');
                }}
                className="w-full py-4 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-5 h-5" /> MULAI DARI HP HOST
              </button>
            )}
          </div>
        )}

        {/* COUNTDOWN */}
        {snapshot?.phase === 'countdown' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm font-bold text-[#FF5C8A] uppercase">Bersiap!</p>
            <p className="font-display font-extrabold text-8xl text-[#FACC15] tabular-nums">
              {snapshot.countdown || 1}
            </p>
          </div>
        )}

        {/* ACTIVE GAMEPLAY CONTROLS */}
        {snapshot?.phase === 'playing' && activeGame && (
          <div className="flex-1 flex flex-col justify-center gap-4">
            {/* Compact Status Bar */}
            <div className="flex items-center justify-between text-xs font-bold bg-[#111827] border border-slate-700 rounded-2xl px-4 py-2.5">
              <span className="flex items-center gap-1.5">
                <Gamepad2 className="w-4 h-4 text-[#2563EB]" /> {gameDef?.name}
              </span>
              <span className="font-mono text-[#FACC15] tabular-nums">
                Skor: {me?.score || 0} · {activeGame.timeRemainingSec}s
              </span>
            </div>

            {/* Private Prompt Banner */}
            {privatePrompt && (
              <div className="rounded-2xl bg-[#A855F7]/20 border-2 border-[#A855F7] p-3 text-center space-y-0.5">
                <p className="text-[11px] font-extrabold uppercase text-purple-300">
                  {privatePrompt.title}
                </p>
                {privatePrompt.secretWord && (
                  <p className="font-display font-extrabold text-2xl text-[#FACC15]">
                    {privatePrompt.secretWord}
                  </p>
                )}
                {privatePrompt.message && (
                  <p className="text-xs text-slate-200">{privatePrompt.message}</p>
                )}
              </div>
            )}

            {/* Action / Physics Games */}
            {['snake', 'race', 'pong'].includes(activeGame.gameId) && (
              <>
                {controllerType === 'motion' && supportsMotion ? (
                  <MotionController
                    gameId={activeGame.gameId}
                    accentColor={me?.color || '#2563EB'}
                    onInput={sendInput}
                    onFallbackToTouch={() => setControllerType('touch')}
                  />
                ) : controllerType === 'hybrid' && supportsMotion ? (
                  <HybridController
                    gameId={activeGame.gameId}
                    accentColor={me?.color || '#2563EB'}
                    onInput={sendInput}
                  />
                ) : (
                  <TouchController
                    gameId={activeGame.gameId}
                    accentColor={me?.color || '#2563EB'}
                    onInput={sendInput}
                  />
                )}
              </>
            )}

            {/* Quiz Party A/B/C/D Pad */}
            {activeGame.gameId === 'quiz' && (
              <div className="space-y-3">
                <p className="text-center text-xs text-slate-300 font-semibold">
                  {String(activeGame.data.question || '')}
                </p>
                <div className="flex justify-center">
                  <QuestionFormulaHint
                    question={{
                      question: String(activeGame.data.question || ''),
                      category: String(activeGame.data.category || ''),
                    }}
                    variant="dark"
                    compact
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {['A', 'B', 'C', 'D'].map((label, idx) => {
                    const colors = ['#2563EB', '#A855F7', '#FF5C8A', '#10B981'];
                    const already = quizAnsweredRound === activeGame.round;
                    return (
                      <button
                        key={label}
                        type="button"
                        disabled={already || activeGame.phase !== 'playing'}
                        onClick={() => {
                          setQuizAnsweredRound(activeGame.round);
                          sendInput('QUIZ_ANSWER', { choice: idx });
                        }}
                        style={{ backgroundColor: colors[idx] }}
                        className="h-28 rounded-3xl border-2 border-white/40 font-display font-extrabold text-4xl text-white shadow-lg disabled:opacity-40 active:scale-95 cursor-pointer"
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tic Tac Toe (XO) */}
            {activeGame.gameId === 'xo' && (
              <div className="space-y-3">
                <p className="text-center text-sm font-extrabold text-[#FACC15]">
                  {activeGame.turnPlayerId === myPlayerId ? 'Giliran Kamu!' : 'Menunggu lawan...'}
                </p>
                <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto w-full">
                  {((activeGame.data.board as Array<string | null>) || Array(9).fill(null)).map(
                    (cell, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={Boolean(cell) || activeGame.turnPlayerId !== myPlayerId}
                        onClick={() => sendInput('XO_MOVE', { index: idx })}
                        className="aspect-square rounded-2xl bg-[#111827] border-2 border-slate-600 font-display font-extrabold text-4xl disabled:opacity-60 cursor-pointer"
                      >
                        <span className={cell === 'X' ? 'text-[#2563EB]' : 'text-[#FF5C8A]'}>
                          {cell || ''}
                        </span>
                      </button>
                    )
                  )}
                </div>
              </div>
            )}

            {/* Connect Four */}
            {activeGame.gameId === 'connect' && (
              <div className="space-y-3">
                <p className="text-center text-sm font-extrabold text-[#FACC15]">
                  {activeGame.turnPlayerId === myPlayerId
                    ? 'Pilih Kolom untuk Jatuhkan Keping!'
                    : 'Menunggu giliran...'}
                </p>
                <div className="grid grid-cols-7 gap-1.5">
                  {Array.from({ length: 7 }).map((_, col) => (
                    <button
                      key={col}
                      type="button"
                      disabled={activeGame.turnPlayerId !== myPlayerId}
                      onClick={() => sendInput('CONNECT_DROP', { col })}
                      className="h-24 rounded-2xl bg-[#2563EB] border-2 border-white/40 font-display font-extrabold text-lg text-white disabled:opacity-35 active:scale-95 cursor-pointer"
                    >
                      {col + 1}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Memory */}
            {activeGame.gameId === 'memory' && (
              <div className="space-y-2">
                <p className="text-center text-xs font-extrabold text-[#FACC15]">
                  {activeGame.turnPlayerId === myPlayerId ? 'Buka 2 Kartu!' : 'Menunggu lawan...'}
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {((activeGame.data.cards as Array<{
                    idx: number;
                    revealed: boolean;
                    matched: boolean;
                    symbol: string | null;
                  }>) || []).map((c) => (
                    <button
                      key={c.idx}
                      type="button"
                      disabled={c.revealed || c.matched || activeGame.turnPlayerId !== myPlayerId}
                      onClick={() => sendInput('MEMORY_FLIP', { index: c.idx })}
                      className={`aspect-square rounded-xl border-2 text-2xl font-extrabold flex items-center justify-center cursor-pointer ${
                        c.matched
                          ? 'bg-emerald-600/30 border-emerald-400'
                          : c.revealed
                            ? 'bg-white text-slate-900 border-[#FACC15]'
                            : 'bg-slate-800 border-slate-600 text-[#FACC15]'
                      }`}
                    >
                      {c.revealed && c.symbol ? c.symbol : '?'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Draw */}
            {activeGame.gameId === 'draw' && (
              <>
                {activeGame.turnPlayerId === myPlayerId ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {DRAW_COLORS.map((col) => (
                          <button
                            key={col}
                            type="button"
                            onClick={() => setDrawColor(col)}
                            style={{ backgroundColor: col }}
                            className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                              drawColor === col ? 'border-[#FACC15] scale-110' : 'border-white/30'
                            }`}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const ctx = drawCanvasRef.current?.getContext('2d');
                          if (ctx && drawCanvasRef.current) {
                            ctx.clearRect(0, 0, drawCanvasRef.current.width, drawCanvasRef.current.height);
                          }
                          sendInput('DRAW_CLEAR');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Eraser className="w-3.5 h-3.5" /> Hapus
                      </button>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={14}
                      value={drawSize}
                      onChange={(e) => setDrawSize(Number(e.target.value))}
                      className="w-full accent-[#FACC15]"
                    />
                    <canvas
                      ref={drawCanvasRef}
                      width={400}
                      height={300}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        lastDrawPtRef.current = getCanvasNorm(e);
                      }}
                      onPointerMove={(e) => {
                        if (e.buttons !== 1 || !lastDrawPtRef.current) return;
                        const next = getCanvasNorm(e);
                        sendDrawStroke(
                          lastDrawPtRef.current.x,
                          lastDrawPtRef.current.y,
                          next.x,
                          next.y
                        );
                        lastDrawPtRef.current = next;
                      }}
                      onPointerUp={() => {
                        lastDrawPtRef.current = null;
                      }}
                      className="w-full aspect-[4/3] rounded-2xl bg-white border-2 border-[#FACC15] touch-none"
                    />
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!textAnswer.trim()) return;
                      sendInput('DRAW_GUESS', { text: textAnswer.trim() });
                      setTextAnswer('');
                    }}
                    className="space-y-3"
                  >
                    <p className="text-center text-xs text-slate-300">
                      Tebak gambar di TV: <strong>{String(activeGame.data.hint || '')}</strong>
                    </p>
                    <input
                      type="text"
                      value={textAnswer}
                      onChange={(e) => setTextAnswer(e.target.value)}
                      placeholder="Ketik tebakanmu..."
                      className="w-full rounded-2xl bg-slate-900 border-2 border-slate-700 px-4 py-3 text-base font-bold text-white"
                    />
                    <button
                      type="submit"
                      className="w-full py-3.5 rounded-2xl bg-[#10B981] text-slate-950 font-display font-extrabold text-base cursor-pointer"
                    >
                      KIRIM TEBAKAN
                    </button>
                  </form>
                )}
              </>
            )}

            {/* Bluff */}
            {activeGame.gameId === 'bluff' && (
              <div className="space-y-3">
                {String(activeGame.data.subPhase) === 'write' ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!textAnswer.trim()) return;
                      sendInput('BLUFF_SUBMIT', { text: textAnswer.trim() });
                      setBluffSubmittedRound(activeGame.round);
                      setTextAnswer('');
                    }}
                    className="space-y-3"
                  >
                    <p className="text-center text-xs text-slate-300">
                      {String(activeGame.data.prompt || '')}
                    </p>
                    {bluffSubmittedRound === activeGame.round ? (
                      <div className="rounded-2xl bg-emerald-900/50 border border-emerald-500 p-4 text-center text-sm font-bold">
                        <Check className="w-5 h-5 inline mr-1" /> Jawaban palsu terkirim! Tunggu pemain lain...
                      </div>
                    ) : (
                      <>
                        <input
                          type="text"
                          value={textAnswer}
                          onChange={(e) => setTextAnswer(e.target.value)}
                          placeholder="Tulis jawaban palsu..."
                          maxLength={40}
                          className="w-full rounded-2xl bg-slate-900 border-2 border-slate-700 px-4 py-3 text-base font-bold text-white"
                        />
                        <button
                          type="submit"
                          className="w-full py-3.5 rounded-2xl bg-[#A855F7] text-white font-display font-extrabold text-base cursor-pointer"
                        >
                          KIRIM JAWABAN PALSU
                        </button>
                      </>
                    )}
                  </form>
                ) : (
                  <div className="space-y-2">
                    <p className="text-center text-xs font-bold text-[#FACC15]">
                      Pilih jawaban ASLI!
                    </p>
                    {((activeGame.data.options as Array<{ id: string; text: string }>) || []).map(
                      (o) => (
                        <button
                          key={o.id}
                          type="button"
                          disabled={bluffVotedRound === activeGame.round}
                          onClick={() => {
                            setBluffVotedRound(activeGame.round);
                            sendInput('BLUFF_VOTE', { optionId: o.id });
                          }}
                          className="w-full py-3.5 px-4 rounded-2xl bg-slate-800 border-2 border-slate-600 text-white font-bold text-sm disabled:opacity-45 cursor-pointer"
                        >
                          {o.text}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Word Battle */}
            {activeGame.gameId === 'word' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!textAnswer.trim()) return;
                  sendInput('WORD_SUBMIT', { text: textAnswer.trim() });
                  setTextAnswer('');
                }}
                className="space-y-3"
              >
                <p className="text-center font-mono text-2xl font-extrabold text-[#FACC15] tracking-widest">
                  {String(activeGame.data.letters || '')}
                </p>
                <input
                  type="text"
                  value={textAnswer}
                  onChange={(e) => setTextAnswer(e.target.value)}
                  placeholder="Susun kata yang benar..."
                  className="w-full rounded-2xl bg-slate-900 border-2 border-slate-700 px-4 py-3 text-base font-bold text-white uppercase"
                />
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-[#06B6D4] text-slate-950 font-display font-extrabold text-base cursor-pointer"
                >
                  KIRIM KATA
                </button>
              </form>
            )}

            {/* Action (Charades) */}
            {activeGame.gameId === 'action' && (
              <>
                {activeGame.turnPlayerId === myPlayerId ? (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => sendInput('ACTION_RESULT', { correct: false })}
                      className="h-28 rounded-3xl bg-slate-800 border-2 border-slate-600 text-white font-display font-extrabold text-lg cursor-pointer"
                    >
                      SKIP
                    </button>
                    <button
                      type="button"
                      onClick={() => sendInput('ACTION_RESULT', { correct: true })}
                      className="h-28 rounded-3xl bg-emerald-500 border-2 border-white text-slate-950 font-display font-extrabold text-lg cursor-pointer"
                    >
                      BENAR!
                    </button>
                  </div>
                ) : (
                  <div className="rounded-3xl bg-slate-900 border border-slate-700 p-6 text-center text-sm font-bold text-slate-300">
                    Tebak gaya yang diperagakan temanmu di ruangan!
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* RESULTS */}
        {snapshot?.phase === 'results' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
            <Trophy className="w-12 h-12 text-[#FACC15]" />
            <h2 className="font-display font-extrabold text-2xl">Pertandingan Selesai!</h2>
            {(() => {
              const myRow = lastResult?.rankings.find((r) => r.playerId === myPlayerId);
              return myRow ? (
                <div className="rounded-2xl bg-[#111827] border-2 border-[#FACC15] px-6 py-4">
                  <p className="text-xs font-bold text-slate-400">Peringkat Kamu</p>
                  <p className="font-display font-extrabold text-4xl text-[#FACC15]">
                    #{myRow.rank}
                  </p>
                  <p className="text-sm font-bold text-white">
                    {myRow.score} pts · +{myRow.xpEarned} XP
                  </p>
                </div>
              ) : null;
            })()}
            {me?.isHost && (
              <div className="flex gap-2 w-full">
                <button
                  type="button"
                  onClick={() => clientRef.current?.startMatch()}
                  className="flex-1 py-3 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm cursor-pointer"
                >
                  Main Lagi
                </button>
                <button
                  type="button"
                  onClick={() => clientRef.current?.backToLobby()}
                  className="flex-1 py-3 rounded-2xl bg-[#2563EB] text-white font-display font-extrabold text-sm cursor-pointer"
                >
                  Lobby
                </button>
              </div>
            )}
          </div>
        )}

        <div className="text-center text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1.5">
          <Wifi className="w-3 h-3" /> {connStatus === 'connected' ? 'Terhubung real-time' : connStatus}
        </div>
      </main>

      {/* Slide-up Chat Drawer */}
      {showChat && snapshot && (
        <div className="fixed inset-x-0 bottom-0 z-40 max-h-[55vh] bg-[#111827] border-t-2 border-slate-700 rounded-t-3xl flex flex-col p-4 gap-3 shadow-2xl">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-extrabold text-sm">Chat Room {snapshot.code}</h3>
            <button type="button" onClick={() => setShowChat(false)} className="cursor-pointer">
              <X className="w-5 h-5 text-slate-400" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto space-y-1.5 text-xs">
            {snapshot.chatMessages.length === 0 ? (
              <p className="text-slate-500">Belum ada pesan...</p>
            ) : (
              snapshot.chatMessages.map((m) => (
                <p key={m.id}>
                  <strong style={{ color: m.senderColor }}>{m.senderName}:</strong>{' '}
                  <span className="text-slate-200">{m.text}</span>
                </p>
              ))
            )}
          </div>
          <form onSubmit={handleSendChat} className="flex gap-2">
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Tulis pesan..."
              maxLength={200}
              className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-[#2563EB] text-white cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Report Modal */}
      {showReport && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReport}
            className="w-full max-w-sm rounded-3xl bg-[#111827] border-2 border-slate-700 p-5 space-y-3"
          >
            <h3 className="font-display font-extrabold text-base">Laporkan Room / Pemain</h3>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs font-bold"
            >
              <option>Perilaku tidak pantas</option>
              <option>Cheat / Eksploitasi</option>
              <option>Chat kasar / spam</option>
              <option>Bug gameplay</option>
            </select>
            <textarea
              rows={3}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Jelaskan singkat..."
              className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Kirim Laporan
              </button>
              <button
                type="button"
                onClick={() => setShowReport(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
