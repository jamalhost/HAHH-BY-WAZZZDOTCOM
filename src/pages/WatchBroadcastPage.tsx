import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  Cast,
  Clock,
  Crown,
  Eye,
  Maximize2,
  Minimize2,
  QrCode,
  Radio,
  Trophy,
  Tv,
  X,
} from 'lucide-react';
import { BroadcastSession, RoomChatMessage } from '../types/social';
import {
  buildBroadcastUrl,
  removeSpectatorHeartbeat,
  sendSpectatorHeartbeat,
  subscribeBroadcastSession,
  subscribeBroadcastViewerCount,
} from '../lib/broadcastService';
import { subscribeRoomMessages } from '../lib/chatService';
import { AvatarBadge } from '../components/AvatarBadge';
import { FlagIcon } from '../components/FlagIcon';

interface WatchBroadcastPageProps {
  roomId: string;
  onExit: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const WatchBroadcastPage: React.FC<WatchBroadcastPageProps> = ({ roomId, onExit }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [session, setSession] = useState<BroadcastSession | null>(null);
  const [viewerCount, setViewerCount] = useState(0);
  const [chatFeed, setChatFeed] = useState<RoomChatMessage[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [castHint, setCastHint] = useState<string | null>(null);

  const normalizedId = roomId.toUpperCase();
  const broadcastUrl = useMemo(() => buildBroadcastUrl(normalizedId), [normalizedId]);

  useEffect(() => {
    const viewerId = `sp_${Math.random().toString(36).slice(2, 10)}`;
    const unsubSession = subscribeBroadcastSession(normalizedId, setSession);
    const unsubViewers = subscribeBroadcastViewerCount(normalizedId, setViewerCount);
    sendSpectatorHeartbeat(normalizedId, viewerId);
    const beat = window.setInterval(() => sendSpectatorHeartbeat(normalizedId, viewerId), 20_000);
    return () => {
      window.clearInterval(beat);
      removeSpectatorHeartbeat(normalizedId, viewerId);
      unsubSession();
      unsubViewers();
    };
  }, [normalizedId]);

  useEffect(() => {
    if (!session?.showChat) {
      setChatFeed([]);
      return;
    }
    return subscribeRoomMessages(normalizedId, (list) => setChatFeed(list.slice(-6)));
  }, [session?.showChat, normalizedId]);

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
    const nav = navigator as unknown as { presentation?: { defaultRequest?: { start?: () => Promise<void> } } };
    if (nav.presentation?.defaultRequest?.start) {
      try {
        await nav.presentation.defaultRequest.start();
        return;
      } catch {
        // Fall through to honest instruction
      }
    }
    setCastHint('Casting langsung belum tersedia di browser ini. Gunakan fitur Cast bawaan Chrome/Edge atau buka QR Code di browser Smart TV.');
  };

  const sortedPlayers = useMemo(() => {
    if (!session?.players) return [];
    return [...session.players].sort((a, b) => b.score - a.score || b.correctCount - a.correctCount);
  }, [session?.players]);

  return (
    <div
      ref={containerRef}
      className="min-h-screen bg-[#0B1120] text-white flex flex-col justify-between p-4 sm:p-8 select-none"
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
              {session?.active ? 'LIVE TV MODE · SPECTATOR (READ-ONLY)' : 'HAH?! TV MODE'}
            </p>
            <h1 className="font-display font-extrabold text-xl sm:text-3xl leading-tight">
              {session?.title || `Pertandingan #${normalizedId}`}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 text-sm font-bold">
            <Eye className="w-4 h-4 text-[#FACC15]" /> {viewerCount} Penonton
          </span>
          <button
            type="button"
            onClick={() => setShowQr((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold cursor-pointer"
          >
            <QrCode className="w-4 h-4" /> QR
          </button>
          <button
            type="button"
            onClick={handleCast}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold cursor-pointer"
          >
            <Cast className="w-4 h-4" /> Cast
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:opacity-90 text-sm font-bold cursor-pointer"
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
            <h2 className="font-display font-extrabold text-3xl">Menunggu Siaran Room #{normalizedId}</h2>
            <p className="text-base text-slate-400 max-w-xl">
              Pastikan host sudah mengaktifkan <strong>Watch on TV / Broadcast</strong> dari lobi Room Party, Duel, atau Turnamen.
            </p>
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
              {sortedPlayers.slice(0, 3).map((p, idx) => (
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
                  <p className="font-display font-extrabold text-2xl mt-1 truncate">{p.displayName}</p>
                  <p className="font-display font-extrabold text-4xl mt-2">
                    {p.score.toLocaleString('id-ID')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Center Match Stage */}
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

            {/* Right Scoreboard + Optional Chat */}
            {session.showLeaderboard && (
              <div className="lg:col-span-4 flex flex-col gap-4">
                <div className="rounded-3xl bg-white/5 border-2 border-white/15 p-5 space-y-3 flex-1">
                  <p className="font-display font-extrabold text-lg text-[#FACC15] flex items-center gap-2">
                    <Trophy className="w-5 h-5" /> Scoreboard Live
                  </p>
                  <div className="space-y-2.5">
                    {sortedPlayers.map((p, idx) => (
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
                        <AvatarBadge avatarId={p.avatarId} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="font-extrabold text-base sm:text-lg truncate">{p.displayName}</p>
                          <p className="text-xs text-slate-400">
                            {p.correctCount} benar · {p.combo}x combo
                          </p>
                        </div>
                        <span className="font-display font-extrabold text-2xl text-white">
                          {p.score.toLocaleString('id-ID')}
                        </span>
                      </div>
                    ))}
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
        <span>HAH?! TV MODE · Mode Penonton Aman (tidak dapat mengubah skor atau jawaban)</span>
        <span>Room #{normalizedId}</span>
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
