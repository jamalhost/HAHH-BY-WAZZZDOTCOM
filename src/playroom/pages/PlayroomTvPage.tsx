import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Eye,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Settings2,
  Smartphone,
  Trophy,
  UserX,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { LIVE_PLAYROOM_GAMES, PLAYROOM_GAMES_BY_ID } from '../catalog';
import {
  fetchPlayroomNetworkInfo,
  getPreferredServerUrl,
  PlayroomSocketClient,
} from '../network/playroomClient';
import { getSlotColor, PLAYROOM_MAX_PLAYERS } from '../logic/playroomLogic';
import type {
  PlayroomConnectionMode,
  PlayroomConnectionStatus,
  PlayroomGameId,
  PlayroomGameStatePayload,
  PlayroomMatchResult,
  PlayroomRoomSnapshot,
} from '../types/playroom';
import { PlayroomWordmark } from '../components/PlayroomWordmark';
import { GameBoardRenderer } from '../components/GameBoardRenderer';
import { playClickSound, playFinishSound } from '../../game/sound';
import { PlayerTitleBadge } from '../../components/PlayerTitleBadge';
import { usePlayerAvatars } from '../../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from '../../components/PlayerCosmeticUI';

interface PlayroomTvPageProps {
  initialRoomCode?: string;
  initialGameId?: PlayroomGameId;
  initialConnectionMode?: PlayroomConnectionMode;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onRoomCodeReady?: (code: string) => void;
  onExit: () => void;
  onShowToast: (msg: string) => void;
}

export const PlayroomTvPage: React.FC<PlayroomTvPageProps> = ({
  initialRoomCode = '',
  initialGameId = 'snake',
  initialConnectionMode = 'online',
  soundEnabled,
  onToggleSound,
  onRoomCodeReady,
  onExit,
  onShowToast,
}) => {
  const clientRef = useRef<PlayroomSocketClient | null>(null);
  const [connStatus, setConnStatus] = useState<PlayroomConnectionStatus>('connecting');
  const [connError, setConnError] = useState('');
  const [snapshot, setSnapshot] = useState<PlayroomRoomSnapshot | null>(null);
  const [liveGameState, setLiveGameState] = useState<PlayroomGameStatePayload | null>(null);
  const [matchResult, setMatchResult] = useState<PlayroomMatchResult | null>(null);
  const [lanUrls, setLanUrls] = useState<string[]>([]);
  const [copiedKey, setCopiedKey] = useState<'join' | 'spec' | 'code' | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const initDoneRef = useRef(false);

  useEffect(() => {
    fetchPlayroomNetworkInfo(getPreferredServerUrl()).then((info) => {
      if (info?.lanUrls) setLanUrls(info.lanUrls);
    });

    const client = new PlayroomSocketClient();
    clientRef.current = client;

    client.connect({
      onStatus: async (st, err) => {
        setConnStatus(st);
        if (err) setConnError(err);
        if (st === 'connected' && !initDoneRef.current) {
          initDoneRef.current = true;
          try {
            if (initialRoomCode) {
              const attached = await client.attachTv(initialRoomCode);
              if (attached.ok && attached.room) {
                setSnapshot(attached.room);
                setLiveGameState(attached.room.gameState);
                setMatchResult(attached.room.lastResult);
                return;
              }
            }
            const created = await client.createRoom({
              gameId: initialGameId,
              isTvOnly: true,
              settings: {
                connectionMode: initialConnectionMode,
                maxPlayers: PLAYROOM_GAMES_BY_ID[initialGameId]?.maxPlayers || 8,
                isPublic: true,
                gameMode: 'party',
              },
            });
            if (created.ok && created.room && created.code) {
              setSnapshot(created.room);
              onRoomCodeReady?.(created.code);
            } else {
              setConnError(created.error || 'Gagal membuat room TV.');
            }
          } catch (e) {
            setConnError(e instanceof Error ? e.message : 'Gagal menghubungkan ke server TV.');
          }
        }
      },
      onRoomState: (snap) => {
        setSnapshot(snap);
        if (snap.gameState) setLiveGameState(snap.gameState);
        if (snap.phase === 'lobby') setLiveGameState(null);
        if (snap.lastResult && snap.phase === 'results') setMatchResult(snap.lastResult);
      },
      onGameState: (gs) => {
        setLiveGameState(gs);
      },
      onMatchFinished: (res) => {
        setMatchResult(res);
        playFinishSound(soundEnabled, true);
      },
      onRoomClosed: (reason) => {
        setConnError(reason);
      },
    });

    return () => {
      client.disconnect();
    };
  }, [initialRoomCode, initialGameId, initialConnectionMode]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Smart TV browsers sometimes disallow programmatic fullscreen
    }
  };

  const baseOrigin = useMemo(() => {
    if (snapshot?.settings.connectionMode === 'local' && lanUrls.length > 0) {
      return lanUrls[0];
    }
    return window.location.origin;
  }, [snapshot?.settings.connectionMode, lanUrls]);

  const joinUrl = snapshot ? `${baseOrigin}/playroom/controller/${snapshot.code}` : '';
  const spectateUrl = snapshot
    ? `${baseOrigin}/playroom/controller/${snapshot.code}?spectate=1`
    : '';

  const copyText = async (text: string, key: 'join' | 'spec' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onShowToast('Gagal menyalin teks.');
    }
  };

  const handleStart = async () => {
    playClickSound(soundEnabled);
    const res = await clientRef.current?.startMatch();
    if (res && !res.ok) {
      onShowToast(res.error || 'Belum bisa memulai permainan.');
    }
  };

  const handleBackLobby = () => {
    playClickSound(soundEnabled);
    clientRef.current?.backToLobby();
  };

  const handleCloseRoom = () => {
    clientRef.current?.closeRoom();
    onExit();
  };

  const gameDef = snapshot ? PLAYROOM_GAMES_BY_ID[snapshot.gameId] : PLAYROOM_GAMES_BY_ID[initialGameId];
  const isActuallyLive = connStatus === 'connected' && Boolean(snapshot);
  const activePlayers = snapshot?.players || [];
  const playroomUids = [
    ...activePlayers.map((p) => p.uid),
    ...(matchResult?.rankings || []).map((r) => r.uid),
  ];
  const avatarMap = usePlayerAvatars(playroomUids);
  const { appearanceMap, adminCosmetics } = usePublicAppearances(playroomUids);
  const maxSlots = snapshot?.settings.maxPlayers || PLAYROOM_MAX_PLAYERS;
  const activeGameState = liveGameState || snapshot?.gameState || null;

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#0B1120] text-white select-none">
      {/* Top TV Bar */}
      <header className="h-14 shrink-0 px-4 md:px-6 bg-[#111827] border-b border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            aria-label="Kembali"
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <PlayroomWordmark compact dark />
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wider shrink-0 ${
              isActuallyLive
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : connStatus === 'connecting' || connStatus === 'reconnecting'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
            }`}
          >
            {isActuallyLive ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {isActuallyLive
              ? 'LIVE'
              : connStatus === 'connecting'
                ? 'Menghubungkan...'
                : connStatus === 'reconnecting'
                  ? 'Menyambung ulang...'
                  : 'Terputus'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {snapshot && (
            <button
              type="button"
              onClick={() => copyText(snapshot.code, 'code')}
              className="px-3 py-1.5 rounded-xl bg-[#FACC15] text-[#111827] font-mono font-extrabold text-sm tracking-widest flex items-center gap-1.5 cursor-pointer"
            >
              {snapshot.code}
              {copiedKey === 'code' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          )}
          <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 tabular-nums">
            <Eye className="w-3.5 h-3.5" /> {snapshot?.spectatorCount || 0}
          </span>
          {snapshot?.phase === 'lobby' && (
            <button
              type="button"
              onClick={() => setShowSettings((v) => !v)}
              aria-label="Pengaturan Room"
              className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
            >
              <Settings2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleSound}
            aria-label="Suara"
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Layar penuh"
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="flex-1 min-h-0 relative overflow-hidden">
        {connError && !snapshot && (
          <div className="h-full flex flex-col items-center justify-center gap-4 p-6 text-center">
            <XCircle className="w-12 h-12 text-rose-500" />
            <h2 className="font-display font-extrabold text-2xl">Belum Bisa Membuka Layar TV</h2>
            <p className="text-sm text-slate-400 max-w-md">{connError}</p>
            <button
              type="button"
              onClick={onExit}
              className="px-6 py-3 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm cursor-pointer"
            >
              Kembali ke Playroom
            </button>
          </div>
        )}

        {!snapshot && !connError && (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-slate-300">
            <div className="w-10 h-10 rounded-full border-4 border-[#FACC15] border-t-transparent animate-spin" />
            <p className="font-display font-bold text-lg">Menyiapkan room HAH?! PLAYROOM...</p>
          </div>
        )}

        {/* LOBBY PHASE */}
        {snapshot && snapshot.phase === 'lobby' && (
          <div className="h-full w-full p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 overflow-y-auto lg:overflow-hidden">
            {/* Left: QR Code & Join Instructions */}
            <section className="lg:col-span-4 rounded-3xl bg-[#111827] border-2 border-slate-700 p-5 flex flex-col items-center justify-between text-center gap-3">
              <div className="space-y-1">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#FACC15]">
                  Scan dengan Smartphone
                </p>
                <p className="font-mono font-extrabold text-4xl md:text-5xl tracking-[0.2em] text-white">
                  {snapshot.code}
                </p>
                <p className="text-xs text-slate-400">
                  Mode: <strong className="text-white">{snapshot.settings.connectionMode === 'local' ? 'Wi-Fi Lokal (LAN)' : 'Online Internet'}</strong>
                </p>
              </div>

              <div className="p-4 rounded-3xl bg-white shadow-2xl">
                <QRCodeSVG value={joinUrl} size={184} level="M" includeMargin={false} />
              </div>

              <div className="w-full space-y-2 text-xs">
                <p className="font-mono text-[11px] text-slate-300 break-all bg-slate-900 border border-slate-700 rounded-xl px-3 py-2">
                  {joinUrl}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => copyText(joinUrl, 'join')}
                    className="py-2 rounded-xl bg-[#2563EB] text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'join' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    Link Pemain
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(spectateUrl, 'spec')}
                    className="py-2 rounded-xl bg-slate-800 border border-slate-600 text-slate-200 font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'spec' ? <Check className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    Link Penonton
                  </button>
                </div>
              </div>
            </section>

            {/* Right: Game Selector + 8 Player Slots + Start CTA */}
            <section className="lg:col-span-8 flex flex-col gap-4 min-h-0">
              <div className="rounded-3xl bg-[#111827] border-2 border-slate-700 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold uppercase text-[#FF5C8A]">Game Dipilih</p>
                  <h2 className="font-display font-extrabold text-xl md:text-2xl truncate">
                    {gameDef?.name}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Minimal {gameDef?.minPlayers || 1} pemain · Maksimal {maxSlots} pemain ·{' '}
                    {snapshot.settings.rounds} ronde
                  </p>
                </div>

                <select
                  value={snapshot.gameId}
                  onChange={(e) =>
                    clientRef.current?.updateSettings({
                      gameId: e.target.value as PlayroomGameId,
                    })
                  }
                  className="rounded-xl bg-slate-900 border-2 border-slate-600 px-3 py-2 text-xs font-extrabold text-white cursor-pointer"
                >
                  {LIVE_PLAYROOM_GAMES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 8 Player Slots Grid (P1..P8) */}
              <div className="flex-1 min-h-0 grid grid-cols-2 sm:grid-cols-4 lg:grid-rows-2 gap-3.5">
                {Array.from({ length: PLAYROOM_MAX_PLAYERS }).map((_, idx) => {
                  const slot = idx + 1;
                  const locked = slot > maxSlots;
                  const player = activePlayers.find((p) => p.slot === slot);
                  const slotColor = getSlotColor(slot);

                  return (
                    <div
                      key={slot}
                      style={{
                        borderColor: player ? slotColor : undefined,
                      }}
                      className={`rounded-2xl border-2 p-4 flex flex-col justify-between min-h-[120px] lg:h-full transition-all ${
                        locked
                          ? 'bg-slate-900/30 border-slate-800/60 opacity-35'
                          : player
                            ? 'bg-slate-900 shadow-lg'
                            : 'bg-slate-900/60 border-dashed border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          style={{ backgroundColor: locked ? '#334155' : slotColor }}
                          className="px-2 py-0.5 rounded-lg text-[11px] font-extrabold text-white"
                        >
                          P{slot}
                        </span>
                        {player && (
                          <div className="flex items-center gap-1">
                            {player.isHost && <Crown className="w-4 h-4 text-[#FACC15]" />}
                            {!player.isHost && (
                              <>
                                <button
                                  type="button"
                                  title="Jadikan Host"
                                  onClick={() => clientRef.current?.transferHost(player.id)}
                                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer"
                                >
                                  <Crown className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  title="Keluarkan"
                                  onClick={() => clientRef.current?.kickPlayer(player.id)}
                                  className="p-1 rounded bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white cursor-pointer"
                                >
                                  <UserX className="w-3 h-3" />
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      {player ? (
                        (() => {
                          const app = resolvePlayerAppearance({
                            uid: player.uid,
                            appearanceMap,
                          });
                          return (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <FramedAvatar
                              avatarId={player.avatarId || 'petir'}
                              photoUrl={player.uid ? avatarMap[player.uid] : null}
                              size="sm"
                              appearance={app}
                              adminCosmetics={adminCosmetics}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1 flex-wrap">
                                <p className="font-display font-extrabold text-sm truncate text-white">
                                  {player.displayName}
                                </p>
                                <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                              </div>
                              {player.uid && (
                                <PlayerTitleBadge uid={player.uid} className="text-[9px] py-0.5 px-1" />
                              )}
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-[10px] font-bold">
                            <span className="inline-flex items-center gap-1 text-slate-400 uppercase">
                              <Smartphone className="w-3 h-3" /> {player.controllerType}
                            </span>
                            <span
                              className={
                                !player.connected
                                  ? 'text-amber-400'
                                  : player.ready
                                    ? 'text-emerald-400'
                                    : 'text-slate-500'
                              }
                            >
                              {!player.connected
                                ? 'Reconnecting'
                                : player.ready
                                  ? 'SIAP'
                                  : 'Menunggu'}
                            </span>
                          </div>
                        </div>
                          );
                        })()
                      ) : (
                        <p className="text-[11px] font-semibold text-slate-500">
                          {locked ? 'Terkunci' : 'Menunggu HP...'}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Start & Close Action Row */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleStart}
                  disabled={activePlayers.filter((p) => p.connected).length < (gameDef?.minPlayers || 1)}
                  className="flex-1 min-w-[200px] py-4 rounded-2xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] font-display font-extrabold text-lg flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer shadow-[0_4px_0_#000]"
                >
                  <Play className="w-5 h-5" /> MULAI PERTANDINGAN ({activePlayers.filter((p) => p.connected).length}/{maxSlots})
                </button>
                <button
                  type="button"
                  onClick={handleCloseRoom}
                  className="px-5 py-4 rounded-2xl bg-slate-800 border border-slate-600 text-rose-400 font-bold text-sm cursor-pointer"
                >
                  Tutup Room
                </button>
              </div>
            </section>
          </div>
        )}

        {/* COUNTDOWN OVERLAY */}
        {snapshot && snapshot.phase === 'countdown' && (
          <div className="h-full flex flex-col items-center justify-center gap-4 bg-[#0B1120]">
            <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#FF5C8A]">
              Bersiap untuk {gameDef?.name}
            </p>
            <div className="w-36 h-36 rounded-full bg-[#FACC15] text-[#111827] border-4 border-white flex items-center justify-center font-display font-extrabold text-7xl shadow-2xl">
              {snapshot.countdown || 1}
            </div>
          </div>
        )}

        {/* PLAYING PHASE */}
        {snapshot && snapshot.phase === 'playing' && activeGameState && (
          <GameBoardRenderer
            gameState={activeGameState}
            players={snapshot.players}
            showScores
          />
        )}

        {/* RESULTS PODIUM PHASE */}
        {snapshot && snapshot.phase === 'results' && (
          <div className="h-full flex flex-col items-center justify-center gap-6 p-6 text-center overflow-y-auto">
            <div className="space-y-1">
              <Trophy className="w-12 h-12 text-[#FACC15] mx-auto" />
              <h2 className="font-display font-extrabold text-3xl md:text-4xl">
                Hasil Akhir {gameDef?.name}
              </h2>
              <p className="text-sm text-slate-400">
                Durasi: {matchResult?.durationSec || 0} detik
              </p>
            </div>

            <div className="w-full max-w-2xl space-y-2.5">
              {(matchResult?.rankings || []).map((row) => {
                const app = resolvePlayerAppearance({
                  uid: row.uid,
                  appearanceMap,
                });
                return (
                <div
                  key={row.playerId}
                  className={`rounded-2xl p-4 border-2 flex items-center justify-between gap-4 ${
                    row.rank === 1
                      ? 'bg-[#FACC15]/15 border-[#FACC15]'
                      : 'bg-[#111827] border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-display font-extrabold text-2xl w-9 tabular-nums text-[#FACC15]">
                      #{row.rank}
                    </span>
                    <span
                      style={{ backgroundColor: row.color }}
                      className="px-2.5 py-1 rounded-lg text-xs font-extrabold text-white shrink-0"
                    >
                      {row.slotLabel}
                    </span>
                    <FramedAvatar
                      avatarId={row.avatarId || 'petir'}
                      photoUrl={row.uid ? avatarMap[row.uid] : null}
                      size="sm"
                      appearance={app}
                      adminCosmetics={adminCosmetics}
                    />
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                      <span className="font-display font-extrabold text-base truncate">
                        {row.displayName}
                      </span>
                      <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                      {row.uid && <PlayerTitleBadge uid={row.uid} />}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-display font-extrabold text-xl text-white tabular-nums">
                      {row.score} pts
                    </p>
                    <p className="text-[11px] font-bold text-emerald-400">+{row.xpEarned} XP</p>
                  </div>
                </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleStart}
                className="px-6 py-3 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Main Lagi
              </button>
              <button
                type="button"
                onClick={handleBackLobby}
                className="px-6 py-3 rounded-2xl bg-[#2563EB] text-white font-display font-extrabold text-sm cursor-pointer"
              >
                Pilih Game / Lobby
              </button>
              <button
                type="button"
                onClick={handleCloseRoom}
                className="px-5 py-3 rounded-2xl bg-slate-800 border border-slate-600 text-rose-400 font-bold text-sm cursor-pointer"
              >
                Tutup Room
              </button>
            </div>
          </div>
        )}

        {/* Quick Settings Modal on TV */}
        {showSettings && snapshot && (
          <div className="absolute top-4 right-4 z-30 w-72 rounded-2xl bg-[#111827] border-2 border-slate-600 p-4 space-y-3 text-xs shadow-2xl">
            <h3 className="font-display font-extrabold text-sm">Pengaturan Room</h3>
            <label className="block space-y-1 font-bold">
              <span>Jumlah Ronde ({snapshot.settings.rounds})</span>
              <input
                type="range"
                min={1}
                max={12}
                value={snapshot.settings.rounds}
                onChange={(e) =>
                  clientRef.current?.updateSettings({
                    settings: { rounds: Number(e.target.value) },
                  })
                }
                className="w-full accent-[#FACC15]"
              />
            </label>
            <label className="block space-y-1 font-bold">
              <span>Maks Pemain ({snapshot.settings.maxPlayers})</span>
              <select
                value={snapshot.settings.maxPlayers}
                onChange={(e) =>
                  clientRef.current?.updateSettings({
                    settings: { maxPlayers: Number(e.target.value) },
                  })
                }
                className="w-full rounded-lg bg-slate-900 border border-slate-600 px-2 py-1.5 font-bold"
              >
                {[2, 4, 6, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} pemain
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center justify-between font-bold cursor-pointer">
              <span>Izinkan Penonton</span>
              <input
                type="checkbox"
                checked={snapshot.settings.allowSpectators}
                onChange={(e) =>
                  clientRef.current?.updateSettings({
                    settings: { allowSpectators: e.target.checked },
                  })
                }
                className="accent-[#FACC15]"
              />
            </label>
            <label className="flex items-center justify-between font-bold cursor-pointer">
              <span>Chat Room Aktif</span>
              <input
                type="checkbox"
                checked={snapshot.settings.chatEnabled}
                onChange={(e) =>
                  clientRef.current?.updateSettings({
                    settings: { chatEnabled: e.target.checked },
                  })
                }
                className="accent-[#FACC15]"
              />
            </label>
            <button
              type="button"
              onClick={() => setShowSettings(false)}
              className="w-full py-2 rounded-xl bg-slate-800 font-bold cursor-pointer"
            >
              Selesai
            </button>
          </div>
        )}
      </main>
    </div>
  );
};
