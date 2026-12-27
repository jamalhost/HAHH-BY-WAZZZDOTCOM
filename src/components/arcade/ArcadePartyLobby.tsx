import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  Copy,
  Crown,
  Loader2,
  LogIn,
  MessageSquare,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  Trophy,
  Tv,
  UserMinus,
  Users,
} from 'lucide-react';
import { ArcadeGameDef, ArcadeMatchDoc, ArcadeRoomChatMessage } from '../../types/arcade';
import {
  advanceArcadePartyRound,
  fetchPublicPartyRooms,
  kickArcadePlayer,
  restartArcadePartyMatch,
  sendArcadeRoomChat,
  subscribeArcadeRoomChat,
  toggleArcadePlayerReady,
  updateArcadeMatchState,
} from '../../lib/arcadeService';
import { PlayerTitleBadge } from '../PlayerTitleBadge';
import { usePlayerAvatars } from '../../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from '../PlayerCosmeticUI';

interface ArcadePartyLobbyProps {
  game: ArcadeGameDef;
  isSignedIn: boolean;
  busy: boolean;
  error: string;
  onSignIn: () => void;
  onCreateParty: (opts: { maxPlayers: number; maxRounds: number; roundDurationSec: number; isPublic: boolean }) => void;
  onJoinByCode: (code: string) => void;
  onOpenPlayroom?: () => void;
}

export const ArcadePartyLobby: React.FC<ArcadePartyLobbyProps> = ({
  game,
  isSignedIn,
  busy,
  error,
  onSignIn,
  onCreateParty,
  onJoinByCode,
  onOpenPlayroom,
}) => {
  const [maxPlayers, setMaxPlayers] = useState(Math.min(8, Math.max(4, game.maxPlayers)));
  const [maxRounds, setMaxRounds] = useState(3);
  const [roundDurationSec, setRoundDurationSec] = useState(60);
  const [isPublic, setIsPublic] = useState(true);
  const [codeInput, setCodeInput] = useState('');
  const [publicRooms, setPublicRooms] = useState<ArcadeMatchDoc[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  const loadRooms = () => {
    setLoadingRooms(true);
    fetchPublicPartyRooms(game.id)
      .then(setPublicRooms)
      .finally(() => setLoadingRooms(false));
  };

  useEffect(() => {
    loadRooms();
  }, [game.id]);

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 sm:p-6 space-y-5 hah-card-shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#A855F7]">
            Mode Party Real-Time
          </p>
          <h2 className="font-display font-extrabold text-xl sm:text-2xl text-slate-900 dark:text-white">
            Party Room · {game.name}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mabar hingga {Math.max(4, game.maxPlayers)} pemain dengan ronde, ready check, chat room, & klasemen langsung!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenPlayroom && (
            <button
              type="button"
              onClick={onOpenPlayroom}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#A855F7] text-white text-xs font-extrabold px-3.5 py-2 cursor-pointer"
            >
              <Tv className="w-4 h-4" />
              Playroom (TV+HP)
            </button>
          )}
          {!isSignedIn && (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold px-3.5 py-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              Masuk Google
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Create Party Form */}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border-2 border-slate-200 dark:border-slate-700 p-4 space-y-3">
          <p className="font-display font-extrabold text-base flex items-center gap-2">
            <Users className="w-4 h-4 text-[#2563EB]" />
            Buat Room Party Baru
          </p>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <label className="space-y-1 font-bold">
              <span>Maks Pemain</span>
              <select
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-bold"
              >
                {[2, 4, 6, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} Pemain
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 font-bold">
              <span>Jumlah Ronde</span>
              <select
                value={maxRounds}
                onChange={(e) => setMaxRounds(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-bold"
              >
                {[1, 2, 3, 5].map((r) => (
                  <option key={r} value={r}>
                    {r} Ronde
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 font-bold">
              <span>Durasi/Ronde</span>
              <select
                value={roundDurationSec}
                onChange={(e) => setRoundDurationSec(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-bold"
              >
                {[45, 60, 90, 120].map((s) => (
                  <option key={s} value={s}>
                    {s} dtk
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
            />
            Tampilkan di daftar Room Party Publik
          </label>

          <button
            type="button"
            disabled={busy}
            onClick={() => onCreateParty({ maxPlayers, maxRounds, roundDurationSec, isPublic })}
            className="w-full rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-display font-extrabold text-sm py-2.5 cursor-pointer disabled:opacity-50"
          >
            {busy ? 'Membuat Room...' : 'Buat Party Room Sekarang'}
          </button>
        </div>

        {/* Join by Code */}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border-2 border-slate-200 dark:border-slate-700 p-4 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <p className="font-display font-extrabold text-base">Gabung pakai Kode Room</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (codeInput.trim().length === 6) onJoinByCode(codeInput.trim().toUpperCase());
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                maxLength={6}
                placeholder="ABC123"
                className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2.5 font-mono font-extrabold text-base uppercase tracking-widest"
              />
              <button
                type="submit"
                disabled={busy || codeInput.trim().length < 6}
                className="rounded-xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] font-display font-extrabold text-xs px-5 py-2.5 cursor-pointer disabled:opacity-40"
              >
                Masuk
              </button>
            </form>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Room Publik Terbuka ({publicRooms.length})
              </p>
              <button
                type="button"
                onClick={loadRooms}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingRooms ? 'animate-spin' : ''}`} />
                Segarkan
              </button>
            </div>
            {loadingRooms ? (
              <div className="py-3 flex justify-center">
                <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
              </div>
            ) : publicRooms.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                Belum ada room publik terbuka untuk {game.name}. Buat satu dan ajak temanmu!
              </p>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {publicRooms.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-extrabold text-[#2563EB] mr-2">{r.code}</span>
                      <span className="font-semibold truncate">
                        {r.playerUids.length}/{r.maxPlayers} pemain · {r.maxRounds} ronde
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onJoinByCode(r.code)}
                      className="rounded-lg bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] font-bold px-3 py-1 cursor-pointer shrink-0"
                    >
                      Join
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface ArcadePartyHudProps {
  match: ArcadeMatchDoc;
  myUid?: string;
  myDisplayName: string;
  isMuted?: boolean;
  onOpenTvModal?: () => void;
  isBroadcasting?: boolean;
  broadcastCode?: string;
  onShowToast: (msg: string) => void;
  onLeave: () => void;
}

export const ArcadePartyHud: React.FC<ArcadePartyHudProps> = ({
  match,
  myUid,
  myDisplayName,
  isMuted,
  onOpenTvModal,
  isBroadcasting,
  broadcastCode,
  onShowToast,
  onLeave,
}) => {
  const [copied, setCopied] = useState(false);
  const [chatMsgs, setChatMsgs] = useState<ArcadeRoomChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [showQr, setShowQr] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());

  const isHost = Boolean(myUid && match.hostUid === myUid);
  const players = Object.values(match.players).sort((a, b) => (b.score || 0) - (a.score || 0));
  const playerUids = players.map((p) => p.uid);
  const avatarMap = usePlayerAvatars(playerUids);
  const { appearanceMap, adminCosmetics } = usePublicAppearances(playerUids);
  const myPlayer = myUid ? match.players[myUid] : undefined;
  const allFinishedRound =
    match.playerUids.length > 0 &&
    match.playerUids.every((uid) => match.roundFinishedUids?.includes(uid));

  useEffect(() => {
    const unsub = subscribeArcadeRoomChat(match.id, setChatMsgs);
    return () => unsub();
  }, [match.id]);

  useEffect(() => {
    if (match.status !== 'playing') return;
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [match.status]);

  const roundDur = match.roundDurationSec || 60;
  const elapsedSec = Math.max(0, Math.floor((nowMs - (match.turnStartedAtMs || nowMs)) / 1000));
  const remainSec = Math.max(0, roundDur - elapsedSec);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(match.code);
      setCopied(true);
      onShowToast(`Kode room ${match.code} disalin!`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isMuted) {
      onShowToast('Akun kamu sedang di-mute oleh admin.');
      return;
    }
    const text = chatInput.trim();
    if (!text) return;
    setChatInput('');
    await sendArcadeRoomChat(match.id, myDisplayName, text).catch(() => {});
  };

  return (
    <div className="mb-4 rounded-3xl bg-[#111827] text-white border-2 border-slate-800 p-4 space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Party Room Code
            </p>
            <button
              type="button"
              onClick={copyCode}
              className="inline-flex items-center gap-1.5 font-mono font-extrabold text-xl text-[#FACC15] cursor-pointer"
            >
              {match.code}
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          <div className="h-8 w-px bg-slate-700 hidden sm:block" />
          <div className="text-xs space-y-0.5">
            <p className="font-bold">
              Ronde {match.roundNumber}/{match.maxRounds} ·{' '}
              <span className="text-[#FACC15] uppercase">{match.status}</span>
              {match.status === 'playing' && (
                <span className="ml-2 text-emerald-400 tabular-nums">⏱ {remainSec}d</span>
              )}
            </p>
            <p className="text-slate-400">
              {match.playerUids.length}/{match.maxPlayers} pemain ·{' '}
              {match.lastMoveText || 'Siap bermain bareng!'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenTvModal && (
            <button
              type="button"
              onClick={onOpenTvModal}
              className={`inline-flex items-center gap-1.5 rounded-xl text-xs font-extrabold px-3.5 py-2 cursor-pointer ${
                isBroadcasting
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-[#A855F7] hover:bg-purple-600 text-white'
              }`}
            >
              <Tv className="w-3.5 h-3.5" />
              {isBroadcasting ? `Live TV${broadcastCode ? ` · ${broadcastCode}` : ''}` : 'WATCH ON TV'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowQr((v) => !v)}
            className="rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold px-3 py-2 cursor-pointer"
          >
            {showQr ? 'Tutup QR' : 'QR Code'}
          </button>

          {match.status === 'waiting' && myPlayer && !isHost && (
            <button
              type="button"
              onClick={() => toggleArcadePlayerReady(match.id, myPlayer.uid, !myPlayer.ready)}
              className={`rounded-xl text-xs font-extrabold px-3.5 py-2 cursor-pointer ${
                myPlayer.ready ? 'bg-emerald-500 text-slate-950' : 'bg-white/15 text-white'
              }`}
            >
              {myPlayer.ready ? 'Siap ✓' : 'Klik Siap'}
            </button>
          )}

          {match.status === 'waiting' && isHost && (
            <button
              type="button"
              disabled={match.playerUids.length < 2}
              onClick={() =>
                updateArcadeMatchState(match.id, {
                  status: 'playing',
                  roundNumber: 1,
                  roundFinishedUids: [],
                  turnStartedAtMs: Date.now(),
                  lastMoveText: 'Party dimulai! Gas!',
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold px-4 py-2 cursor-pointer disabled:opacity-45"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Mulai Party
            </button>
          )}

          {match.status === 'playing' && isHost && (allFinishedRound || remainSec === 0) && (
            <button
              type="button"
              onClick={() => advanceArcadePartyRound(match.id)}
              className="rounded-xl bg-[#FACC15] text-[#111827] text-xs font-extrabold px-4 py-2 cursor-pointer"
            >
              {match.roundNumber >= match.maxRounds ? 'Lihat Juara Party' : 'Ronde Berikutnya'}
            </button>
          )}

          {match.status === 'finished' && isHost && (
            <button
              type="button"
              onClick={() => restartArcadePartyMatch(match.id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-extrabold px-4 py-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Main Lagi
            </button>
          )}

          <button
            type="button"
            onClick={onLeave}
            className="rounded-xl bg-rose-600/90 hover:bg-rose-600 text-xs font-bold px-3 py-2 cursor-pointer"
          >
            Keluar
          </button>
        </div>
      </div>

      {/* Optional QR */}
      {showQr && (
        <div className="flex flex-col sm:flex-row items-center gap-4 rounded-2xl bg-slate-900 border border-slate-700 p-3">
          <div className="bg-white p-2 rounded-xl">
            <QRCodeSVG value={`${window.location.origin}/arcade`} size={104} />
          </div>
          <div className="text-xs space-y-1 text-center sm:text-left">
            <p className="font-bold text-white">Ajak teman gabung dari HP atau laptop!</p>
            <p className="text-slate-400">
              Buka menu <strong>Arcade</strong> → tab <strong>PARTY</strong> → masukkan kode{' '}
              <span className="font-mono font-bold text-[#FACC15]">{match.code}</span>.
            </p>
          </div>
        </div>
      )}

      {/* Finished Podium */}
      {match.status === 'finished' && (
        <div className="rounded-2xl bg-gradient-to-r from-[#2563EB]/30 via-[#A855F7]/30 to-[#FF5C8A]/30 border border-[#FACC15]/50 p-4 flex flex-wrap items-center gap-4">
          <Trophy className="w-8 h-8 text-[#FACC15] shrink-0" />
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#FACC15]">
              Party Selesai!
            </p>
            <p className="font-display font-extrabold text-lg">
              {match.winReason || 'Pertandingan selesai!'}
            </p>
          </div>
        </div>
      )}

      {/* Roster / Standings + Live Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-2 rounded-2xl bg-slate-900/90 border border-slate-700 p-3 space-y-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
            Klasemen & Peserta ({players.length}/{match.maxPlayers})
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {players.map((p, idx) => {
              const finishedRound = match.roundFinishedUids?.includes(p.uid);
              const app = resolvePlayerAppearance({
                uid: p.uid,
                isMe: Boolean(myUid && p.uid === myUid),
                appearanceMap,
                localUserUid: myUid,
              });
              return (
                <div
                  key={p.uid}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-800/80 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-display font-extrabold text-[#FACC15] w-5 shrink-0">
                      #{idx + 1}
                    </span>
                    <FramedAvatar
                      avatarId={p.avatarId || 'petir'}
                      photoUrl={avatarMap[p.uid]}
                      size="sm"
                      appearance={app}
                      adminCosmetics={adminCosmetics}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 flex-wrap">
                        <p className="font-bold truncate flex items-center gap-1">
                          {p.displayName}
                          {p.uid === match.hostUid && (
                            <Crown className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                          )}
                        </p>
                        <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                        <PlayerTitleBadge uid={p.uid} className="text-[9px] py-0.5 px-1" />
                      </div>
                      <p className="text-[10px] text-slate-400">
                        {match.status === 'waiting'
                          ? p.ready
                            ? 'Siap main'
                            : 'Menunggu siap...'
                          : finishedRound
                            ? 'Selesai ronde ini ✓'
                            : 'Sedang bermain...'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-display font-extrabold text-sm tabular-nums text-emerald-400">
                      {p.score || 0}
                    </span>
                    {isHost && p.uid !== match.hostUid && (
                      <button
                        type="button"
                        aria-label={`Kick ${p.displayName}`}
                        onClick={() => kickArcadePlayer(match.id, p.uid)}
                        className="p-1 rounded-lg bg-rose-600/30 hover:bg-rose-600 text-rose-200 cursor-pointer"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mini Room Chat */}
        <div className="rounded-2xl bg-slate-900/90 border border-slate-700 p-3 flex flex-col gap-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5" />
            Chat Room
          </p>
          <div className="flex-1 min-h-[72px] max-h-28 overflow-y-auto space-y-1 text-xs pr-1">
            {chatMsgs.length === 0 ? (
              <p className="text-slate-500 italic">Belum ada obrolan.</p>
            ) : (
              chatMsgs.map((m) => (
                <p key={m.id} className="leading-snug break-words">
                  <span className="font-bold text-[#FACC15]">{m.senderName}: </span>
                  <span className="text-slate-200">{m.text}</span>
                </p>
              ))
            )}
          </div>
          <form onSubmit={handleSendChat} className="flex gap-1.5">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              maxLength={200}
              placeholder="Sapa room..."
              className="flex-1 min-w-0 rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500"
            />
            <button
              type="submit"
              aria-label="Kirim pesan"
              className="rounded-lg bg-[#2563EB] hover:bg-blue-600 p-1.5 text-white cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
