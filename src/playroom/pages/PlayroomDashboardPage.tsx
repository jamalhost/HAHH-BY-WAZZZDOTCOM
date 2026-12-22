import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bomb,
  Car,
  CircleDot,
  Compass,
  Crown,
  Disc,
  ExternalLink,
  Gamepad2,
  Grid2X2,
  Hash,
  HelpCircle,
  Layers,
  Music,
  Palette,
  Play,
  Plus,
  Search,
  Smartphone,
  Sparkles,
  Table2,
  Trophy,
  Tv,
  Type,
  Users,
  Waves,
  Wifi,
  Zap,
  Box,
} from 'lucide-react';
import {
  LIVE_PLAYROOM_GAMES,
  PLAYROOM_CATEGORY_META,
  PLAYROOM_GAMES,
} from '../catalog';
import type {
  PlayroomCategory,
  PlayroomConnectionMode,
  PlayroomGameDef,
  PlayroomGameId,
  PlayroomRoomSummary,
} from '../types/playroom';
import {
  fetchPlayroomNetworkInfo,
  fetchPublicPlayroomList,
  getPreferredServerUrl,
  PlayroomSocketClient,
  setPreferredServerUrl,
} from '../network/playroomClient';
import {
  fetchPlayroomGameSettings,
  fetchPlayroomLeaderboard,
  PlayroomGameSettingDoc,
  PlayroomPlayerStatsDoc,
} from '../services/playroomFirestoreService';
import { PlayroomWordmark } from '../components/PlayroomWordmark';
import { sanitizeRoomCode } from '../logic/playroomLogic';

interface PlayroomDashboardPageProps {
  displayName: string;
  avatarId: string;
  userUid?: string;
  onOpenTv: (roomCode?: string, initialGameId?: PlayroomGameId, mode?: PlayroomConnectionMode) => void;
  onOpenController: (roomCode: string) => void;
  onOpenArcade: (arcadeGameId?: string) => void;
  onOpenDailyQuiz: () => void;
  onShowToast: (msg: string) => void;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  waves: Waves,
  car: Car,
  help: HelpCircle,
  activity: Activity,
  theater: Sparkles,
  palette: Palette,
  type: Type,
  sparkles: Sparkles,
  grid: Grid2X2,
  hash: Hash,
  circle: CircleDot,
  crown: Crown,
  disc: Disc,
  box: Box,
  compass: Compass,
  layers: Layers,
  table: Table2,
  bomb: Bomb,
  zap: Zap,
  music: Music,
};

export const PlayroomDashboardPage: React.FC<PlayroomDashboardPageProps> = ({
  displayName,
  avatarId,
  userUid,
  onOpenTv,
  onOpenController,
  onOpenArcade,
  onOpenDailyQuiz,
  onShowToast,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<PlayroomCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [engineFilter, setEngineFilter] = useState<'all' | 'live' | 'arcade'>('all');
  const [joinCode, setJoinCode] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createGameId, setCreateGameId] = useState<PlayroomGameId>('snake');
  const [createMode, setCreateMode] = useState<PlayroomConnectionMode>('online');
  const [createMaxPlayers, setCreateMaxPlayers] = useState(8);
  const [createIsPublic, setCreateIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);

  const [showLocalModal, setShowLocalModal] = useState(false);
  const [localUrlInput, setLocalUrlInput] = useState(getPreferredServerUrl());
  const [lanUrls, setLanUrls] = useState<string[]>([]);
  const [serverEnv, setServerEnv] = useState<'local' | 'cloud' | null>(null);

  const [activeRooms, setActiveRooms] = useState<PlayroomRoomSummary[]>([]);
  const [socketConnected, setSocketConnected] = useState(false);
  const [gameSettings, setGameSettings] = useState<Record<string, PlayroomGameSettingDoc>>({});
  const [leaderboard, setLeaderboard] = useState<PlayroomPlayerStatsDoc[]>([]);

  useEffect(() => {
    const client = new PlayroomSocketClient();
    client.connect({
      onStatus: (st) => setSocketConnected(st === 'connected'),
      onDirectory: (list) => setActiveRooms(list),
    });

    fetchPublicPlayroomList(getPreferredServerUrl()).then((rows) => {
      if (rows.length > 0) setActiveRooms(rows);
    });
    fetchPlayroomNetworkInfo(getPreferredServerUrl()).then((info) => {
      if (info) {
        setLanUrls(info.lanUrls || []);
        setServerEnv(info.environment);
      }
    });
    fetchPlayroomGameSettings().then(setGameSettings);
    fetchPlayroomLeaderboard(10).then(setLeaderboard);

    return () => {
      client.disconnect();
    };
  }, []);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PLAYROOM_GAMES.filter((g) => {
      if (selectedCategory !== 'all' && g.category !== selectedCategory) return false;
      if (engineFilter === 'live' && g.engineType !== 'playroom_live') return false;
      if (engineFilter === 'arcade' && g.engineType !== 'arcade_bridge') return false;
      if (q && !`${g.name} ${g.tagline} ${g.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [selectedCategory, engineFilter, searchQuery]);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeRoomCode(joinCode);
    if (clean.length < 4) {
      onShowToast('Masukkan kode room minimal 4 karakter.');
      return;
    }
    onOpenController(clean);
  };

  const handleCreateRoom = async () => {
    setCreating(true);
    try {
      const client = new PlayroomSocketClient();
      await new Promise<void>((resolve, reject) => {
        client.connect({
          onStatus: (st, err) => {
            if (st === 'connected') resolve();
            if (st === 'failed') reject(new Error(err || 'Gagal terhubung ke server Playroom.'));
          },
        });
        window.setTimeout(() => reject(new Error('Koneksi server timeout.')), 7000);
      });

      const res = await client.createRoom({
        gameId: createGameId,
        hostDisplayName: displayName,
        hostAvatarId: avatarId,
        hostUid: userUid,
        isTvOnly: true,
        settings: {
          connectionMode: createMode,
          maxPlayers: createMaxPlayers,
          isPublic: createIsPublic,
          gameMode: createMaxPlayers === 2 ? 'duel' : 'party',
        },
      });
      client.disconnect();

      if (!res.ok || !res.code) {
        onShowToast(res.error || 'Gagal membuat room.');
        return;
      }
      setShowCreateModal(false);
      onOpenTv(res.code, createGameId, createMode);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Gagal terhubung ke server Playroom.');
    } finally {
      setCreating(false);
    }
  };

  const handleSaveLocalUrl = () => {
    setPreferredServerUrl(localUrlInput);
    setShowLocalModal(false);
    onShowToast(
      localUrlInput.trim()
        ? `Server Local Wi-Fi diset ke ${localUrlInput.trim()}`
        : 'Kembali menggunakan server default (Online).'
    );
    fetchPlayroomNetworkInfo(localUrlInput.trim()).then((info) => {
      if (info) {
        setLanUrls(info.lanUrls || []);
        setServerEnv(info.environment);
      }
    });
  };

  const renderGameCard = (g: PlayroomGameDef) => {
    const Icon = ICON_MAP[g.iconKey] || Gamepad2;
    const isLive = g.engineType === 'playroom_live';
    const remoteCfg = gameSettings[g.id];
    const isDisabled = remoteCfg?.enabled === false;
    const isMaint = Boolean(remoteCfg?.maintenance);

    return (
      <article
        key={g.id}
        className="group rounded-3xl bg-white dark:bg-[#111827] border-2 border-slate-900 dark:border-slate-700 overflow-hidden flex flex-col transition-transform hover:-translate-y-0.5 hah-card-shadow-soft"
      >
        <div
          style={{
            background: `linear-gradient(135deg, ${g.gradientFrom}, ${g.gradientTo})`,
          }}
          className="relative p-4 flex items-center justify-between text-white"
        >
          <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center">
            <Icon className="w-6 h-6" />
          </div>
          <div className="text-right space-y-1">
            <span
              className={`inline-block px-2 py-0.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider ${
                isMaint
                  ? 'bg-amber-400 text-[#111827]'
                  : isDisabled
                    ? 'bg-rose-600 text-white'
                    : isLive
                      ? 'bg-[#FACC15] text-[#111827]'
                      : 'bg-black/35 text-white'
              }`}
            >
              {isMaint
                ? 'Maintenance'
                : isDisabled
                  ? 'Nonaktif'
                  : isLive
                    ? 'TV + HP Live'
                    : 'Via Arcade'}
            </span>
            <p className="text-[11px] font-bold text-white/90">
              {g.minPlayers === g.maxPlayers
                ? `${g.maxPlayers} pemain`
                : `${g.minPlayers}–${g.maxPlayers} pemain`}
            </p>
          </div>
        </div>

        <div className="p-4 flex-1 flex flex-col gap-2">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              {PLAYROOM_CATEGORY_META[g.category].label}
            </p>
            <h3 className="font-display font-extrabold text-base text-slate-900 dark:text-white leading-snug">
              {g.name}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
              {g.tagline}
            </p>
          </div>

          <div className="mt-auto pt-3 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {g.controllers.includes('motion') ? 'Touch & Motion' : 'Touch'}
            </span>
            <button
              type="button"
              disabled={isDisabled || isMaint}
              onClick={() => {
                if (isLive) {
                  setCreateGameId(g.id);
                  setShowCreateModal(true);
                } else {
                  onOpenArcade(g.arcadeGameId);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] text-xs font-extrabold disabled:opacity-40 cursor-pointer"
            >
              {isLive ? <Play className="w-3.5 h-3.5" /> : <ExternalLink className="w-3.5 h-3.5" />}
              {isLive ? 'Main di TV' : 'Buka Arcade'}
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative rounded-3xl bg-[#111827] text-white border-2 border-[#111827] p-6 md:p-10 overflow-hidden shadow-xl">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#2563EB]/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-12 w-72 h-72 rounded-full bg-[#FF5C8A]/25 blur-3xl" />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <PlayroomWordmark dark />
            <h1 className="font-display font-extrabold text-3xl md:text-5xl leading-[1.08] tracking-tight">
              ONE TV. <span className="text-[#FACC15]">EIGHT PHONES.</span> ENDLESS FUN.
            </h1>
            <p className="text-sm md:text-base text-slate-300 max-w-xl">
              Jadikan Smart TV atau laptop sebagai layar utama. Sampai 8 smartphone langsung
              terhubung sebagai controller Touch & Motion secara real-time lewat Online atau Wi-Fi
              Lokal.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenTv('', 'snake', 'online')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] font-display font-extrabold text-sm shadow-[0_4px_0_#000] active:translate-y-0.5 cursor-pointer"
              >
                <Tv className="w-5 h-5" /> PLAY ON TV
              </button>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#2563EB] text-white font-display font-extrabold text-sm hover:bg-blue-600 cursor-pointer"
              >
                <Plus className="w-5 h-5" /> CREATE ROOM
              </button>
              <button
                type="button"
                onClick={() => setShowLocalModal(true)}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-slate-800 border border-slate-600 text-white font-bold text-xs cursor-pointer"
              >
                <Wifi className="w-4 h-4 text-[#10B981]" /> Local Wi-Fi Mode
              </button>
            </div>
          </div>

          {/* Join by Code Box */}
          <div className="lg:col-span-5">
            <form
              onSubmit={handleJoinSubmit}
              className="rounded-3xl bg-slate-900/90 border border-slate-700 p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-display font-extrabold text-sm">
                  <Smartphone className="w-4 h-4 text-[#FF5C8A]" /> Gabung Pakai Kode TV
                </span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md whitespace-nowrap shrink-0 ${
                    socketConnected
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {socketConnected ? 'Terhubung' : 'Menghubungkan...'}
                </span>
              </div>
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(sanitizeRoomCode(e.target.value))}
                placeholder="MISAL: AB12CD"
                maxLength={8}
                className="w-full rounded-2xl bg-slate-950 border-2 border-slate-700 focus:border-[#FACC15] outline-none px-4 py-3 font-mono font-extrabold text-xl tracking-[0.2em] text-center uppercase text-white"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-[#FF5C8A] text-white font-display font-extrabold text-sm hover:opacity-95 cursor-pointer"
              >
                JOIN ROOM SEBAGAI CONTROLLER
              </button>
              <button
                type="button"
                onClick={onOpenDailyQuiz}
                className="w-full py-2 text-xs font-bold text-[#FACC15] hover:underline cursor-pointer"
              >
                Atau main Tantangan Harian HAH?! hari ini →
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Active Public Rooms */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-extrabold text-xl text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-[#2563EB]" /> Room Publik Aktif
          </h2>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
            {activeRooms.length} room
          </span>
        </div>

        {activeRooms.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-[#111827] border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Belum ada room publik yang aktif saat ini. Klik <strong>PLAY ON TV</strong> atau{' '}
            <strong>CREATE ROOM</strong> untuk membuat room pertamamu!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeRooms.map((r) => (
              <div
                key={r.roomId}
                className="rounded-2xl bg-white dark:bg-[#111827] border-2 border-slate-900 dark:border-slate-700 p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs font-extrabold text-[#2563EB] dark:text-[#FACC15]">
                    {r.code} · {r.connectionMode === 'local' ? 'Wi-Fi Lokal' : 'Online'}
                  </p>
                  <p className="font-display font-extrabold text-sm truncate text-slate-900 dark:text-white">
                    {r.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {r.playerCount}/{r.maxPlayers} pemain · Host: {r.hostName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenController(r.code)}
                  className="px-3.5 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-extrabold shrink-0 cursor-pointer"
                >
                  Masuk
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Catalog Filter & Search */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
              Katalog Game ({filteredGames.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {LIVE_PLAYROOM_GAMES.length} game TV + HP real-time siap dimainkan langsung · 9 game
              terhubung ke HAH?! Arcade.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari game..."
                className="rounded-xl bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 pl-9 pr-3 py-2 text-xs font-medium text-slate-900 dark:text-white"
              />
            </div>

            <select
              value={engineFilter}
              onChange={(e) => setEngineFilter(e.target.value as 'all' | 'live' | 'arcade')}
              className="rounded-xl bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
            >
              <option value="all">Semua Tipe</option>
              <option value="live">TV + HP Live (11)</option>
              <option value="arcade">Via Arcade (9)</option>
            </select>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {(Object.keys(PLAYROOM_CATEGORY_META) as Array<PlayroomCategory | 'all'>).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 border-2 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] border-[#111827] dark:border-[#FACC15]'
                    : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                }`}
              >
                {PLAYROOM_CATEGORY_META[cat].label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredGames.map(renderGameCard)}
        </div>
      </section>

      {/* Playroom Leaderboard Preview */}
      {leaderboard.length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-[#111827] border-2 border-slate-900 dark:border-slate-700 p-6 space-y-4">
          <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#FACC15]" /> Top Pemain Playroom
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {leaderboard.slice(0, 6).map((row, idx) => (
              <div key={row.uid} className="py-2.5 flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <span className="w-6 font-display font-extrabold text-slate-400 tabular-nums">
                    #{idx + 1}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">{row.displayName}</span>
                </div>
                <span className="text-xs font-extrabold text-[#2563EB] dark:text-[#FACC15] tabular-nums">
                  {row.totalWins} menang · {row.totalMatches} match
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Create Room Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#111827] border-2 border-slate-900 dark:border-slate-700 p-6 space-y-4 shadow-2xl">
            <h3 className="font-display font-extrabold text-xl text-slate-900 dark:text-white">
              Buat Room HAH?! Playroom
            </h3>
            <div className="space-y-3 text-xs">
              <label className="block space-y-1 font-bold">
                <span className="text-slate-600 dark:text-slate-300">Pilih Game TV + HP</span>
                <select
                  value={createGameId}
                  onChange={(e) => setCreateGameId(e.target.value as PlayroomGameId)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2.5 font-bold"
                >
                  {LIVE_PLAYROOM_GAMES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.minPlayers}–{g.maxPlayers} pemain)
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 font-bold">
                  <span className="text-slate-600 dark:text-slate-300">Koneksi</span>
                  <select
                    value={createMode}
                    onChange={(e) => setCreateMode(e.target.value as PlayroomConnectionMode)}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2.5 font-bold"
                  >
                    <option value="online">Online Internet</option>
                    <option value="local">Wi-Fi Lokal (LAN)</option>
                  </select>
                </label>

                <label className="block space-y-1 font-bold">
                  <span className="text-slate-600 dark:text-slate-300">Maks Pemain</span>
                  <select
                    value={createMaxPlayers}
                    onChange={(e) => setCreateMaxPlayers(Number(e.target.value))}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2.5 font-bold"
                  >
                    {[2, 4, 6, 8].map((n) => (
                      <option key={n} value={n}>
                        {n} pemain
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2.5 font-bold cursor-pointer">
                <span>Tampilkan di daftar Room Publik</span>
                <input
                  type="checkbox"
                  checked={createIsPublic}
                  onChange={(e) => setCreateIsPublic(e.target.checked)}
                  className="w-4 h-4 accent-[#2563EB]"
                />
              </label>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                disabled={creating}
                onClick={handleCreateRoom}
                className="flex-1 py-3 rounded-2xl bg-[#2563EB] text-white font-display font-extrabold text-sm disabled:opacity-50 cursor-pointer"
              >
                {creating ? 'Membuat Room...' : 'Buka Layar TV'}
              </button>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-3 rounded-2xl bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Local Wi-Fi Mode Modal */}
      {showLocalModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#111827] border-2 border-slate-900 dark:border-slate-700 p-6 space-y-4 shadow-2xl">
            <h3 className="font-display font-extrabold text-xl text-slate-900 dark:text-white flex items-center gap-2">
              <Wifi className="w-5 h-5 text-emerald-500" /> Pengaturan Local Wi-Fi Mode
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Mode Wi-Fi Lokal menghubungkan TV & HP langsung ke laptop/PC host di jaringan Wi-Fi
              yang sama (tanpa kuota internet besar). Lingkungan server saat ini:{' '}
              <strong className="uppercase">{serverEnv || 'tidak terdeteksi'}</strong>.
            </p>

            {lanUrls.length > 0 && (
              <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 p-3 space-y-1">
                <p className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300">
                  Alamat LAN Terdeteksi:
                </p>
                {lanUrls.map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setLocalUrlInput(u)}
                    className="block font-mono text-xs font-bold text-emerald-700 dark:text-emerald-200 underline cursor-pointer"
                  >
                    {u}
                  </button>
                ))}
              </div>
            )}

            <label className="block space-y-1 text-xs font-bold">
              <span className="text-slate-600 dark:text-slate-300">
                URL Server Playroom Kustom (kosongkan untuk server default Online)
              </span>
              <input
                type="url"
                value={localUrlInput}
                onChange={(e) => setLocalUrlInput(e.target.value)}
                placeholder="http://192.168.1.10:3000"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2.5 font-mono text-xs"
              />
            </label>

            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 p-3 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
              <strong>Catatan Smart TV & Motion Sensor:</strong> Beberapa browser Smart TV membatasi
              WebSocket lokal atau HTTPS. Untuk hasil terbaik, sambungkan laptop ke TV lewat kabel
              HDMI. Sensor gerak (Motion/Gyroscope) di iOS/Chrome biasanya mewajibkan koneksi HTTPS.
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSaveLocalUrl}
                className="flex-1 py-2.5 rounded-2xl bg-[#10B981] text-white font-display font-extrabold text-sm cursor-pointer"
              >
                Simpan Pengaturan Server
              </button>
              <button
                type="button"
                onClick={() => setShowLocalModal(false)}
                className="px-4 py-2.5 rounded-2xl bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
