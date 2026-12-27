import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  Gamepad2,
  Lock,
  Maximize2,
  Minimize2,
  QrCode,
  Radio,
  RefreshCw,
  Send,
  Tv,
} from 'lucide-react';
import {
  ArcadeBroadcastDoc,
  ArcadeBroadcastMessage,
  ArcadeMatchDoc,
} from '../types/arcade';
import { ARCADE_GAMES_BY_ID } from '../arcade/registry';
import {
  fetchPublicLiveBroadcasts,
  sendTvMessage,
  sendTvViewerHeartbeat,
  subscribeArcadeBroadcast,
  subscribeArcadeMatch,
  subscribeTvMessages,
  subscribeTvViewerCount,
} from '../lib/arcadeService';
import { createInitialChessState, parseFen } from '../arcade/engines/chessEngine';
import {
  checkCheckersWinner,
  checkConnectWinner,
  checkXoWinner,
  CheckerCell,
  ConnectCell,
  createCheckersBoard,
  createConnectBoard,
  XoCell,
} from '../arcade/engines/boardEngines';
import { ChessBoardView } from '../components/arcade/ChessGame';
import { XoBoardView } from '../components/arcade/XoGame';
import { ConnectBoardView } from '../components/arcade/ConnectGame';
import { CheckersBoardView } from '../components/arcade/CheckersGame';
import { TvLiveExtraBoard } from '../components/arcade/TvLiveBoards';
import { PlayerTitleBadge } from '../components/PlayerTitleBadge';
import { usePlayerAvatars } from '../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  getTvThemeClass,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from '../components/PlayerCosmeticUI';

interface ArcadeTvPageProps {
  broadcastId: string;
  viewerName?: string;
  onSelectBroadcast: (id: string) => void;
  onExit: () => void;
  onOpenArcade: () => void;
}

function getOrCreateViewerId(): string {
  const key = 'hah_tv_viewer_id';
  try {
    const existing = window.sessionStorage.getItem(key);
    if (existing) return existing;
    const id = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    window.sessionStorage.setItem(key, id);
    return id;
  } catch {
    return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }
}

export const ArcadeTvPage: React.FC<ArcadeTvPageProps> = ({
  broadcastId,
  viewerName = 'Penonton TV',
  onSelectBroadcast,
  onExit,
  onOpenArcade,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [liveList, setLiveList] = useState<ArcadeBroadcastDoc[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [codeInput, setCodeInput] = useState('');

  const [broadcast, setBroadcast] = useState<ArcadeBroadcastDoc | null>(null);
  const [broadcastLoaded, setBroadcastLoaded] = useState(false);
  const [match, setMatch] = useState<ArcadeMatchDoc | null>(null);
  const [viewerCount, setViewerCount] = useState(0);
  const [messages, setMessages] = useState<ArcadeBroadcastMessage[]>([]);
  const [chatText, setChatText] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [chatError, setChatError] = useState('');

  const [accessCodeInput, setAccessCodeInput] = useState('');
  const [unlockedCode, setUnlockedCode] = useState('');
  const [accessError, setAccessError] = useState('');

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadLiveList = async () => {
    setLoadingList(true);
    const items = await fetchPublicLiveBroadcasts();
    setLiveList(items.sort((a, b) => b.startedAtMs - a.startedAtMs));
    setLoadingList(false);
  };

  useEffect(() => {
    if (!broadcastId) {
      loadLiveList();
    }
  }, [broadcastId]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Subscribe broadcast doc
  useEffect(() => {
    if (!broadcastId) {
      setBroadcast(null);
      setBroadcastLoaded(false);
      setMatch(null);
      setMessages([]);
      setViewerCount(0);
      return;
    }
    setBroadcastLoaded(false);
    setAccessError('');
    setUnlockedCode('');
    setAccessCodeInput('');
    const unsub = subscribeArcadeBroadcast(broadcastId, (b) => {
      setBroadcast(b);
      setBroadcastLoaded(true);
    });
    return () => unsub();
  }, [broadcastId]);

  const isLocked = Boolean(
    broadcast &&
      !broadcast.isPublic &&
      broadcast.accessCode &&
      unlockedCode !== broadcast.accessCode
  );

  // Subscribe match state, viewer count, chat & send viewer heartbeat
  useEffect(() => {
    if (!broadcast || isLocked) {
      setMatch(null);
      return;
    }
    const hasOnlineMatch = Boolean(broadcast.matchId && !broadcast.matchId.startsWith('solo_'));
    const unsubMatch = hasOnlineMatch ? subscribeArcadeMatch(broadcast.matchId, setMatch) : () => {};
    const unsubViewers = subscribeTvViewerCount(broadcast.id, setViewerCount);
    const unsubMsgs = broadcast.chatEnabled
      ? subscribeTvMessages(broadcast.id, setMessages)
      : () => {};

    const viewerId = getOrCreateViewerId();
    sendTvViewerHeartbeat(broadcast.id, viewerId).catch(() => {});
    const hb = window.setInterval(() => {
      sendTvViewerHeartbeat(broadcast.id, viewerId).catch(() => {});
    }, 15_000);

    return () => {
      unsubMatch();
      unsubViewers();
      unsubMsgs();
      window.clearInterval(hb);
    };
  }, [broadcast?.id, broadcast?.matchId, broadcast?.chatEnabled, isLocked]);

  const tvPlayerUids = useMemo(() => {
    const out: string[] = [];
    if (match?.players) {
      for (const p of Object.values(match.players)) out.push(p.uid);
    }
    if (Array.isArray(broadcast?.livePlayers)) {
      for (const p of broadcast.livePlayers) out.push(p.uid);
    }
    return out;
  }, [match?.players, broadcast?.livePlayers]);
  const avatarMap = usePlayerAvatars(tvPlayerUids);
  const { appearanceMap, adminCosmetics } = usePublicAppearances([
    broadcast?.hostUid,
    ...tvPlayerUids,
  ]);
  const hostTvThemeCls = getTvThemeClass(
    resolvePlayerAppearance({ uid: broadcast?.hostUid, appearanceMap }),
    adminCosmetics
  );

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (rootRef.current?.requestFullscreen) {
        await rootRef.current.requestFullscreen();
      }
    } catch {
      // fullscreen blocked by browser/iframe
    }
  };

  const watchUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return broadcastId ? `${window.location.origin}/tv/watch/${broadcastId}` : `${window.location.origin}/tv`;
  }, [broadcastId]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(watchUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setShowQr(true);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcast || !chatText.trim() || sendingChat) return;
    setSendingChat(true);
    setChatError('');
    try {
      await sendTvMessage(broadcast.id, viewerName, chatText);
      setChatText('');
    } catch {
      setChatError('Gagal mengirim pesan penonton.');
    } finally {
      setSendingChat(false);
    }
  };

  // ======================== TV HUB (NO BROADCAST SELECTED) ========================
  if (!broadcastId) {
    return (
      <div
        ref={rootRef}
        className="min-h-screen bg-[#0B1120] text-white px-4 sm:px-8 py-6 flex flex-col gap-6"
      >
        <header className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FACC15] text-[#111827] border-2 border-white flex items-center justify-center">
              <Tv className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight leading-none">
                HAH?! TV
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Layar besar untuk menonton pertandingan Arcade langsung tanpa login.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenArcade}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-xs font-bold px-4 py-2.5 cursor-pointer"
            >
              <Gamepad2 className="w-4 h-4" />
              Buka Arcade
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-4 py-2.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Beranda
            </button>
          </div>
        </header>

        <main className="max-w-6xl w-full mx-auto flex-1 space-y-8">
          {/* Enter Broadcast Code */}
          <section className="rounded-3xl bg-[#111827] border-2 border-slate-700 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-lg">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FACC15]">
                Mode Penonton Smart TV
              </p>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl">
                Masukkan Kode Siaran TV
              </h2>
              <p className="text-sm text-slate-300">
                Punya kode dari host (misalnya <span className="font-mono font-bold text-[#FACC15]">TVAB12CD</span>)? Ketik di sini untuk langsung nonton dalam format layar lebar 16:9.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const clean = codeInput.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
                if (clean.length >= 4) onSelectBroadcast(clean);
              }}
              className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto"
            >
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="TVXXXXXX"
                maxLength={12}
                className="rounded-2xl bg-slate-900 border-2 border-slate-600 focus:border-[#FACC15] outline-none px-4 py-3 text-base font-mono font-bold tracking-widest text-white placeholder:text-slate-500 w-full sm:w-52"
              />
              <button
                type="submit"
                disabled={codeInput.trim().length < 4}
                className="rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-6 py-3 border-2 border-[#111827] disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                Tonton Sekarang
              </button>
            </form>
          </section>

          {/* Public Live Broadcasts */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-extrabold text-xl">
                  Siaran Publik Aktif
                </h2>
                <p className="text-xs text-slate-400">
                  Hanya menampilkan pertandingan yang benar-benar sedang disiarkan host.
                </p>
              </div>
              <button
                type="button"
                onClick={loadLiveList}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-bold cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
                Muat Ulang
              </button>
            </div>

            {loadingList ? (
              <div className="rounded-3xl bg-[#111827] border border-slate-800 p-10 text-center text-sm text-slate-400">
                Memeriksa siaran aktif...
              </div>
            ) : liveList.length === 0 ? (
              <div className="rounded-3xl bg-[#111827] border-2 border-dashed border-slate-700 p-10 text-center space-y-3">
                <Tv className="w-10 h-10 text-slate-500 mx-auto" />
                <p className="font-display font-bold text-base text-slate-200">
                  Belum ada siaran publik yang sedang berlangsung
                </p>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Mulai pertandingan Duel atau Party di HAH?! Arcade, lalu tekan tombol{' '}
                  <strong className="text-white">WATCH ON TV</strong> untuk menyiarkannya ke sini.
                </p>
                <button
                  type="button"
                  onClick={onOpenArcade}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] text-white text-xs font-bold px-5 py-2.5 cursor-pointer"
                >
                  <Gamepad2 className="w-4 h-4" />
                  Pergi ke HAH?! Arcade
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {liveList.map((b) => {
                  const g = ARCADE_GAMES_BY_ID[b.gameId];
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => onSelectBroadcast(b.id)}
                      className="text-left rounded-3xl bg-[#111827] border-2 border-slate-700 hover:border-[#FACC15] p-5 space-y-3 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        {b.status === 'live' ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider">
                            <Radio className="w-3.5 h-3.5" />
                            Live
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-2.5 py-1 text-[11px] font-bold">
                            Selesai
                          </span>
                        )}
                        <span className="font-mono text-xs text-slate-400">{b.id}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        <div
                          className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border border-white/20"
                          style={{
                            background: g
                              ? `linear-gradient(135deg, ${g.gradientFrom}, ${g.gradientTo})`
                              : '#2563EB',
                          }}
                        >
                          {g?.coverEmoji || '🎮'}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display font-extrabold text-base truncate">
                            {b.title}
                          </h3>
                          <p className="text-xs text-slate-400 truncate">
                            {g?.name || b.gameId} · {(b.sourceType || (b.matchId && !b.matchId.startsWith('solo_') ? 'duel' : 'solo')).toUpperCase()} · Host: {b.hostName}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>
    );
  }

  // ======================== WATCH VIEW (/tv/watch/{broadcastId}) ========================
  if (!broadcastLoaded) {
    return (
      <div className="min-h-screen bg-[#0B1120] text-white flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <Tv className="w-10 h-10 text-[#FACC15] mx-auto animate-pulse" />
          <p className="font-display font-bold text-lg">Menghubungkan ke siaran {broadcastId}...</p>
        </div>
      </div>
    );
  }

  if (!broadcast) {
    return (
      <div className="min-h-screen bg-[#0B1120] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-[#111827] border-2 border-slate-700 p-8 text-center space-y-4">
          <Tv className="w-12 h-12 text-slate-500 mx-auto" />
          <h1 className="font-display font-extrabold text-2xl">Siaran Tidak Ditemukan</h1>
          <p className="text-sm text-slate-400">
            Kode siaran <span className="font-mono font-bold text-white">{broadcastId}</span> tidak ditemukan atau sudah dihapus.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => onSelectBroadcast('')}
              className="rounded-xl bg-[#FACC15] text-[#111827] font-bold text-xs px-5 py-2.5 cursor-pointer"
            >
              Kembali ke Daftar TV
            </button>
            <button
              type="button"
              onClick={onOpenArcade}
              className="rounded-xl bg-white/10 text-white font-bold text-xs px-5 py-2.5 cursor-pointer"
            >
              Buka Arcade
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isLocked) {
    return (
      <div className="min-h-screen bg-[#0B1120] text-white flex items-center justify-center p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const clean = accessCodeInput.trim().toUpperCase();
            if (clean === broadcast.accessCode) {
              setUnlockedCode(clean);
              setAccessError('');
            } else {
              setAccessError('Kode akses salah. Minta kode dari host pertandingan.');
            }
          }}
          className="max-w-sm w-full rounded-3xl bg-[#111827] border-2 border-[#A855F7] p-8 text-center space-y-4"
        >
          <div className="w-14 h-14 rounded-2xl bg-[#A855F7] text-white mx-auto flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="font-display font-extrabold text-xl">Siaran Privat</h1>
          <p className="text-xs text-slate-400">
            Masukkan 6 karakter kode akses untuk menonton <strong className="text-white">{broadcast.title}</strong>.
          </p>
          <input
            type="text"
            value={accessCodeInput}
            onChange={(e) => setAccessCodeInput(e.target.value.toUpperCase())}
            placeholder="KODE AKSES"
            maxLength={6}
            className="w-full rounded-xl bg-slate-900 border-2 border-slate-600 px-4 py-3 text-center font-mono font-bold tracking-widest text-white"
          />
          {accessError && <p className="text-xs font-semibold text-rose-400">{accessError}</p>}
          <button
            type="submit"
            className="w-full rounded-xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm py-3 cursor-pointer"
          >
            Buka Siaran
          </button>
          <button
            type="button"
            onClick={() => onSelectBroadcast('')}
            className="text-xs text-slate-400 hover:text-white cursor-pointer"
          >
            Kembali ke HAH?! TV
          </button>
        </form>
      </div>
    );
  }

  const gameDef = ARCADE_GAMES_BY_ID[broadcast.gameId];
  const players =
    match && Object.keys(match.players || {}).length > 0
      ? Object.values(match.players).sort((a, b) => a.seat - b.seat)
      : Array.isArray(broadcast.livePlayers)
        ? broadcast.livePlayers.slice().sort((a, b) => a.seat - b.seat)
        : [];
  const isLive = broadcast.status === 'live';
  const effectiveStateJson = broadcast.liveStateJson || match?.stateJson || '';
  const effectiveStatus =
    match?.status === 'finished' || broadcast.liveStatus === 'finished'
      ? 'finished'
      : match?.status || broadcast.liveStatus || 'playing';
  const effectiveLabel = broadcast.liveLabel || match?.lastMoveText || '';
  const effectiveMoveHistory =
    (match?.moveHistory && match.moveHistory.length > 0
      ? match.moveHistory
      : broadcast.liveMoveHistory) || [];
  const modeLabel = (
    broadcast.sourceType ||
    (match ? match.mode : broadcast.matchId && !broadcast.matchId.startsWith('solo_') ? 'duel' : 'solo')
  ).toUpperCase();
  const winnerBanner =
    match?.status === 'finished'
      ? `Pertandingan Selesai: ${
          match.winnerUid === 'draw'
            ? 'Seri / Remis'
            : match.players[match.winnerUid]?.displayName || 'Pemenang ditentukan'
        }${match.winReason ? ` (${match.winReason})` : ''}`
      : broadcast.liveStatus === 'finished' && broadcast.liveWinnerText
        ? broadcast.liveWinnerText
        : '';

  const renderSpectatorBoard = () => {
    if (!effectiveStateJson && !match) {
      return (
        <div className="rounded-3xl bg-[#111827] border-2 border-slate-700 p-10 text-center space-y-2">
          <p className="font-display font-bold text-lg text-slate-200">
            Menunggu data papan permainan langsung...
          </p>
          <p className="text-xs text-slate-400">
            {gameDef?.name || broadcast.gameId} · {modeLabel} · {broadcast.id}
          </p>
        </div>
      );
    }

    try {
      if (broadcast.gameId === 'chess' && effectiveStateJson) {
        const parsed = JSON.parse(effectiveStateJson) as {
          fen?: string;
          lastMove?: { from: number; to: number } | null;
        };
        const base = parsed.fen ? parseFen(parsed.fen) : createInitialChessState();
        const state = { ...base, lastMove: parsed.lastMove || null };
        return (
          <div className="w-full flex justify-center">
            <ChessBoardView
              state={state}
              interactive={false}
              sizeClass="w-full max-w-[min(64vh,520px)]"
            />
          </div>
        );
      }

      if (broadcast.gameId === 'xo' && effectiveStateJson) {
        const parsed = JSON.parse(effectiveStateJson) as { size?: number; board?: XoCell[] };
        const size: 3 | 5 = parsed.size === 5 ? 5 : 3;
        const board = Array.isArray(parsed.board) ? parsed.board : (Array(size * size).fill('') as XoCell[]);
        const win = checkXoWinner(board, size);
        return <XoBoardView board={board} size={size} winLine={win.line} interactive={false} />;
      }

      if (broadcast.gameId === 'connect' && effectiveStateJson) {
        const parsed = JSON.parse(effectiveStateJson) as { board?: ConnectCell[] };
        const board =
          Array.isArray(parsed.board) && parsed.board.length === 42
            ? parsed.board
            : createConnectBoard();
        const win = checkConnectWinner(board);
        return <ConnectBoardView board={board} winLine={win.line} interactive={false} />;
      }

      if (broadcast.gameId === 'checkers' && effectiveStateJson) {
        const parsed = JSON.parse(effectiveStateJson) as { board?: CheckerCell[] };
        const board =
          Array.isArray(parsed.board) && parsed.board.length === 64
            ? parsed.board
            : createCheckersBoard();
        const nextTurn: 1 | 2 = match && match.players[match.turnUid]?.seat === 1 ? 2 : 1;
        const win = checkCheckersWinner(board, nextTurn);
        return (
          <div className="space-y-3 w-full">
            <CheckersBoardView board={board} interactive={false} />
            {win > 0 && (
              <p className="text-center font-display font-extrabold text-[#FACC15]">
                Pemenang: Pemain {win}
              </p>
            )}
          </div>
        );
      }

      if (effectiveStateJson) {
        const extra = (
          <TvLiveExtraBoard gameId={broadcast.gameId} stateJson={effectiveStateJson} />
        );
        if (extra) return extra;
      }
    } catch {
      // fall through to scoreboard view
    }

    // Scoreboard fallback when a game hasn't emitted its first board snapshot yet
    return (
      <div className="w-full max-w-2xl rounded-3xl bg-[#111827] border-2 border-slate-700 p-8 text-center space-y-6">
        <div
          className="w-20 h-20 rounded-3xl mx-auto flex items-center justify-center text-4xl border-2 border-white/20"
          style={{
            background: gameDef
              ? `linear-gradient(135deg, ${gameDef.gradientFrom}, ${gameDef.gradientTo})`
              : '#2563EB',
          }}
        >
          {gameDef?.coverEmoji || '🎮'}
        </div>
        <div>
          <h2 className="font-display font-extrabold text-3xl">{gameDef?.name || broadcast.gameId}</h2>
          <p className="text-sm text-slate-400 mt-1">
            Mode {modeLabel}
            {(match?.roundNumber || broadcast.liveRound)
              ? ` · Ronde ${match?.roundNumber || broadcast.liveRound}/${match?.maxRounds || broadcast.liveMaxRounds || 1}`
              : ''}{' '}
            · Status: {String(effectiveStatus).toUpperCase()}
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
          {players.map((p, i) => {
            const app = resolvePlayerAppearance({ uid: p.uid, appearanceMap });
            return (
            <div
              key={p.uid}
              className="rounded-2xl bg-slate-900 border border-slate-700 px-4 py-3 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-display font-extrabold text-sm text-[#FACC15] shrink-0">
                  #{i + 1}
                </span>
                <FramedAvatar
                  avatarId={
                    'avatarId' in p && typeof p.avatarId === 'string' && p.avatarId
                      ? p.avatarId
                      : 'petir'
                  }
                  photoUrl={avatarMap[p.uid]}
                  size="sm"
                  appearance={app}
                  adminCosmetics={adminCosmetics}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="font-bold text-sm truncate">{p.displayName}</span>
                    <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                    <PlayerTitleBadge uid={p.uid} className="text-[9px] py-0.5 px-1" />
                  </div>
                </div>
              </div>
              <span className="font-display font-extrabold text-lg text-[#FACC15] tabular-nums shrink-0">
                {p.score}
              </span>
            </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      className={`min-h-screen ${hostTvThemeCls || 'bg-[#0B1120]'} text-white flex flex-col px-3 sm:px-6 py-3 sm:py-4 gap-3`}
    >
      {/* Top Broadcast Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#111827] border border-slate-800 px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onSelectBroadcast('')}
            aria-label="Kembali ke daftar siaran"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {isLive ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider shrink-0">
              <Radio className="w-3.5 h-3.5" />
              Live
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider shrink-0">
              Siaran Selesai
            </span>
          )}

          <div className="min-w-0">
            <h1 className="font-display font-extrabold text-sm sm:text-base truncate leading-tight">
              {broadcast.title}
            </h1>
            <p className="text-[11px] text-slate-400 truncate">
              {gameDef?.name || broadcast.gameId} · {modeLabel} · Mode Penonton (Hanya Baca) · {broadcast.id}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-bold tabular-nums">
            <Eye className="w-3.5 h-3.5 text-[#FACC15]" />
            {viewerCount}
          </span>
          <button
            type="button"
            onClick={() => setShowQr(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-bold cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5" />
            QR
          </button>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-bold cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Disalin' : 'Salin Link'}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
            className="w-9 h-9 rounded-xl bg-[#FACC15] text-[#111827] flex items-center justify-center cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Landscape 16:9 Stage */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch max-w-[1600px] w-full mx-auto">
        {/* Center Board */}
        <section className="lg:col-span-8 xl:col-span-9 rounded-3xl bg-[#111827] border-2 border-slate-800 p-4 sm:p-6 flex flex-col items-center justify-center gap-4 min-h-[420px]">
          {winnerBanner && (
            <div className="w-full max-w-xl rounded-2xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] px-4 py-2.5 text-center font-display font-extrabold text-sm sm:text-base">
              {winnerBanner}
            </div>
          )}

          {renderSpectatorBoard()}

          {effectiveLabel && (
            <p className="text-xs font-mono text-slate-300 bg-slate-900 border border-slate-700 rounded-xl px-4 py-1.5">
              Status live: <span className="font-bold text-[#FACC15]">{effectiveLabel}</span>
            </p>
          )}
        </section>

        {/* Right Side Panel: Players + Spectator Chat */}
        <aside className="lg:col-span-4 xl:col-span-3 flex flex-col gap-3">
          {broadcast.infoVisible && (
            <div className="rounded-3xl bg-[#111827] border border-slate-800 p-4 space-y-3">
              <h2 className="font-display font-extrabold text-xs uppercase tracking-wider text-slate-400">
                Pemain ({players.length})
              </h2>
              <div className="space-y-2">
                {players.map((p) => {
                  const isTurn = match?.status === 'playing' && match.turnUid === p.uid;
                  const isWinner = match?.status === 'finished' && match.winnerUid === p.uid;
                  const app = resolvePlayerAppearance({ uid: p.uid, appearanceMap });
                  return (
                    <div
                      key={p.uid}
                      className={`rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 border ${
                        isWinner
                          ? 'bg-emerald-950/60 border-emerald-500'
                          : isTurn
                            ? 'bg-blue-950/60 border-[#2563EB]'
                            : 'bg-slate-900 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FramedAvatar
                          avatarId={
                            'avatarId' in p && typeof p.avatarId === 'string' && p.avatarId
                              ? p.avatarId
                              : 'petir'
                          }
                          photoUrl={avatarMap[p.uid]}
                          size="sm"
                          appearance={app}
                          adminCosmetics={adminCosmetics}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="font-bold text-sm truncate">
                              {p.displayName}
                            </p>
                            <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                            <PlayerTitleBadge uid={p.uid} className="text-[9px] py-0.5 px-1" />
                            {isTurn && <span className="text-[10px] text-[#FACC15]">● Giliran</span>}
                            {isWinner && <span className="text-[10px] text-emerald-400">★ Menang</span>}
                          </div>
                          <p className="text-[11px] text-slate-400">
                            Seat {p.seat + 1}
                            {match?.timerControl && match.timerControl !== 'none'
                              ? ` · ${match.timerControl}`
                              : ''}
                          </p>
                        </div>
                      </div>
                      <span className="font-display font-extrabold text-base text-[#FACC15] tabular-nums">
                        {p.score}
                      </span>
                    </div>
                  );
                })}
                {players.length === 0 && (
                  <p className="text-xs text-slate-500">Menunggu pemain masuk...</p>
                )}
              </div>

              {effectiveMoveHistory.length > 0 && (
                <div className="pt-2 border-t border-slate-800">
                  <p className="text-[11px] font-bold text-slate-400 mb-1.5">Riwayat Langkah</p>
                  <div className="max-h-24 overflow-y-auto flex flex-wrap gap-1.5 text-[11px] font-mono text-slate-300">
                    {effectiveMoveHistory.slice(-24).map((m, i) => (
                      <span key={i} className="rounded bg-slate-800 px-1.5 py-0.5">
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {broadcast.chatEnabled && (
            <div className="flex-1 min-h-[220px] rounded-3xl bg-[#111827] border border-slate-800 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-3 flex-1 flex flex-col min-h-0">
                <h2 className="font-display font-extrabold text-xs uppercase tracking-wider text-slate-400">
                  Obrolan Penonton
                </h2>
                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {messages.length === 0 ? (
                  <p className="text-xs text-slate-500">Belum ada pesan. Sapa pemain dari sini!</p>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className="rounded-xl bg-slate-900 px-3 py-2 text-xs">
                      <span className="font-bold text-[#FACC15]">{m.senderName}: </span>
                      <span className="text-slate-200">{m.text}</span>
                    </div>
                  ))
                )}
              </div>
                {chatError && <p className="text-[11px] text-rose-400">{chatError}</p>}
              </div>
              <form onSubmit={handleSendChat} className="flex gap-2">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  maxLength={180}
                  placeholder="Tulis dukungan..."
                  className="flex-1 min-w-0 rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={!chatText.trim() || sendingChat}
                  aria-label="Kirim pesan"
                  className="w-9 h-9 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </aside>
      </div>

      {/* QR Code Modal */}
      {showQr && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white text-slate-900 border-2 border-slate-900 p-6 text-center space-y-4">
            <h3 className="font-display font-extrabold text-lg">Tonton di Smart TV / HP</h3>
            <div className="inline-block rounded-2xl bg-white p-3 border-2 border-slate-200">
              <QRCodeSVG value={watchUrl} size={180} />
            </div>
            <p className="font-mono text-sm font-bold bg-slate-100 rounded-xl py-2">{broadcast.id}</p>
            <p className="text-xs text-slate-500 break-all">{watchUrl}</p>
            <button
              type="button"
              onClick={() => setShowQr(false)}
              className="w-full rounded-xl bg-[#111827] text-white text-xs font-bold py-2.5 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
