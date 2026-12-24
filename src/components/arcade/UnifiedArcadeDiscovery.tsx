import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Gamepad2,
  Play,
  QrCode,
  Search,
  Sparkles,
  Trophy,
  Tv,
  Users,
  Zap,
} from 'lucide-react';
import {
  UNIFIED_CATEGORY_LIST,
  type UnifiedGameCategory,
  type UnifiedGameEntry,
} from '../../game/ecosystemLogic';
import {
  filterUnifiedGames,
  loadRecentlyPlayedGames,
  recordRecentlyPlayedGame,
  UNIFIED_GAMES,
} from '../../arcade/unifiedRegistry';
import type { PlayroomGameId, PlayroomRoomSummary } from '../../playroom/types/playroom';
import type { ArcadeGameId } from '../../types/arcade';
import type { FeatureLockConfig } from '../../types/adminControl';
import { QrShareModal } from '../QrShareModal';
import { buildPlayroomApiUrl } from '../../playroom/network/playroomClient';

interface UnifiedArcadeDiscoveryProps {
  arcadeGameLocks?: Record<string, FeatureLockConfig>;
  onLaunchArcadeGame: (gameId: ArcadeGameId) => void;
  onLaunchPlayroomTv: (gameId: PlayroomGameId) => void;
  onOpenFamily: () => void;
  onOpenJoinPage: (code?: string) => void;
  onOpenTournaments: () => void;
  onOpenDailyQuiz: () => void;
}

export const UnifiedArcadeDiscovery: React.FC<UnifiedArcadeDiscoveryProps> = ({
  arcadeGameLocks,
  onLaunchArcadeGame,
  onLaunchPlayroomTv,
  onOpenFamily,
  onOpenJoinPage,
  onOpenTournaments,
  onOpenDailyQuiz,
}) => {
  const [category, setCategory] = useState<UnifiedGameCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [tvFilter, setTvFilter] = useState(false);
  const [recentIds, setRecentIds] = useState<string[]>(() => loadRecentlyPlayedGames());
  const [activeRooms, setActiveRooms] = useState<PlayroomRoomSummary[]>([]);
  const [qrTarget, setQrTarget] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch(buildPlayroomApiUrl('/api/playroom/rooms'))
      .then((r) => (r.ok ? r.json() : { rooms: [] }))
      .then((data: { rooms?: PlayroomRoomSummary[] }) => {
        if (active && Array.isArray(data.rooms)) setActiveRooms(data.rooms.slice(0, 6));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(
    () => filterUnifiedGames(UNIFIED_GAMES, { category, search, tvOnly: tvFilter }),
    [category, search, tvFilter]
  );

  const featured = useMemo(() => UNIFIED_GAMES.filter((g) => g.featured && g.availability === 'live').slice(0, 6), []);
  const recentGames = useMemo(
    () =>
      recentIds
        .map((id) => UNIFIED_GAMES.find((g) => g.id === id))
        .filter((g): g is UnifiedGameEntry => Boolean(g))
        .slice(0, 4),
    [recentIds]
  );

  const handlePlay = (g: UnifiedGameEntry) => {
    if (g.availability !== 'live') return;
    setRecentIds(recordRecentlyPlayedGame(g.id));
    if (g.engine === 'playroom_live' && g.playroomGameId) {
      onLaunchPlayroomTv(g.playroomGameId);
      return;
    }
    if (g.engine === 'family') {
      onOpenFamily();
      return;
    }
    if (g.engine === 'arcade' && g.arcadeGameId) {
      onLaunchArcadeGame(g.arcadeGameId);
    }
  };

  const handleQuickPlay = () => {
    const liveGames = UNIFIED_GAMES.filter((g) => g.availability === 'live');
    if (liveGames.length === 0) return;
    const pick = liveGames[Math.floor(Math.random() * liveGames.length)];
    handlePlay(pick);
  };

  return (
    <div className="space-y-6">
      {/* Unified Hero Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-[#2563EB] via-[#7C3AED] to-[#FF5C8A] text-white border-2 border-slate-900 p-6 sm:p-7 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest bg-[#111827]/70 text-[#FACC15] px-3 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5" /> HAH?! ARCADE × PLAYROOM
            </p>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl leading-tight">
              PLAY TOGETHER. ANYWHERE.
            </h1>
            <p className="text-sm text-white/90 leading-relaxed">
              Satu ekosistem game lengkap: Solo, Duel, Party hingga 8 pemain, Mode Keluarga, dan Smart TV Controller tanpa duplikat sistem.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={handleQuickPlay}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] text-xs font-extrabold cursor-pointer hover:opacity-95"
            >
              <Zap className="w-4 h-4" /> Quick Play
            </button>
            <button
              type="button"
              onClick={() => onLaunchPlayroomTv('snake')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#111827] text-white text-xs font-bold cursor-pointer hover:opacity-95"
            >
              <Tv className="w-4 h-4" /> Mode Smart TV
            </button>
            <button
              type="button"
              onClick={() => onOpenJoinPage()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white/20 backdrop-blur border border-white/40 text-white text-xs font-bold cursor-pointer hover:bg-white/30"
            >
              <QrCode className="w-4 h-4" /> Gabung Kode / QR
            </button>
          </div>
        </div>

        {/* Quick Ecosystem Actions */}
        <div className="mt-5 pt-4 border-t border-white/20 flex flex-wrap gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={onOpenDailyQuiz}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" /> Daily Challenge
          </button>
          <button
            type="button"
            onClick={onOpenTournaments}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5" /> Turnamen Aktif
          </button>
          <button
            type="button"
            onClick={onOpenFamily}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" /> Mode Keluarga TV
          </button>
        </div>
      </section>

      {/* Active Playroom Rooms (Real Live Data Only) */}
      {activeRooms.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="font-display font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            Room Aktif Sekarang ({activeRooms.length})
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeRooms.map((rm) => (
              <button
                key={rm.roomId}
                type="button"
                onClick={() => onOpenJoinPage(rm.code)}
                className="text-left rounded-2xl bg-white dark:bg-slate-900 border-2 border-emerald-500/60 p-3.5 hover:border-emerald-500 cursor-pointer flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm truncate">{rm.name}</p>
                  <p className="text-[11px] text-slate-500">
                    Host: {rm.hostName} · {rm.playerCount}/{rm.maxPlayers} pemain
                  </p>
                </div>
                <span className="font-mono font-extrabold text-xs px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shrink-0">
                  {rm.code}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Recently Played */}
      {recentGames.length > 0 && category === 'all' && !search && (
        <section className="space-y-2.5">
          <h2 className="font-display font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#2563EB]" /> Terakhir Dimainkan
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {recentGames.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => handlePlay(g)}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 text-left hover:border-[#2563EB] cursor-pointer flex items-center gap-3"
              >
                <span
                  style={{ background: `linear-gradient(135deg, ${g.gradientFrom}, ${g.gradientTo})` }}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-lg shrink-0"
                >
                  {g.coverEmoji}
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-xs truncate text-slate-900 dark:text-white">{g.name}</p>
                  <p className="text-[11px] text-[#2563EB] font-semibold">Lanjut Main</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Category Pills & Search */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari game Arcade, Playroom, Racing, Party..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-xs font-medium focus:outline-none focus:border-[#2563EB]"
            />
          </div>
          <button
            type="button"
            onClick={() => setTvFilter((v) => !v)}
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold border-2 cursor-pointer whitespace-nowrap ${
              tvFilter
                ? 'bg-[#111827] text-[#FACC15] border-[#111827]'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Tv className="w-4 h-4" /> Support Smart TV
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {UNIFIED_CATEGORY_LIST.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer border transition-colors ${
                  active
                    ? 'bg-[#2563EB] text-white border-slate-900'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Featured Row (only on default view) */}
      {category === 'all' && !search && featured.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#FACC15]" /> Game Unggulan
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featured.map((g) => (
              <article
                key={`feat_${g.id}`}
                style={{ background: `linear-gradient(135deg, ${g.gradientFrom}, ${g.gradientTo})` }}
                className="rounded-3xl p-5 text-white border-2 border-slate-900 flex flex-col justify-between gap-4 shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/20">
                      {g.engine === 'playroom_live' ? 'TV + 8 HP LIVE' : g.engine === 'family' ? 'KELUARGA TV' : 'ARCADE'}
                    </span>
                    <h3 className="font-display font-extrabold text-xl">{g.name}</h3>
                    <p className="text-xs text-white/85">{g.tagline}</p>
                  </div>
                  <span className="text-3xl shrink-0">{g.coverEmoji}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-white/85">
                    {g.minPlayers}–{g.maxPlayers} Pemain
                  </span>
                  <button
                    type="button"
                    onClick={() => handlePlay(g)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] text-xs font-extrabold cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" /> Play
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Full Unified Catalog */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-[#A855F7]" /> Semua Permainan ({filtered.length})
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((g) => {
            const lock = g.arcadeGameId ? arcadeGameLocks?.[g.arcadeGameId] : undefined;
            const locked = lock && lock.status !== 'open';
            const comingSoon = g.availability === 'coming_soon';
            return (
              <article
                key={g.id}
                className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-4 flex flex-col justify-between gap-3 hover:border-[#2563EB] transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start gap-3">
                    <div
                      style={{ background: `linear-gradient(135deg, ${g.gradientFrom}, ${g.gradientTo})` }}
                      className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-display font-extrabold text-xl shrink-0 border-2 border-slate-900"
                    >
                      {g.coverEmoji}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="font-display font-extrabold text-base text-slate-900 dark:text-white truncate">
                          {g.name}
                        </h3>
                        {comingSoon && (
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                            Coming Soon
                          </span>
                        )}
                        {locked && !comingSoon && (
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                            {lock?.status === 'closed' ? 'Ditutup' : 'Maintenance'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {g.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 uppercase">
                      {g.primaryCategory}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA]">
                      {g.minPlayers}–{g.maxPlayers} Pemain
                    </span>
                    {g.supportsTv && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/50 text-[#A855F7]">
                        <Tv className="w-3 h-3" /> TV
                      </span>
                    )}
                    {g.controllers.includes('motion') && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
                        Motion
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={comingSoon || Boolean(locked)}
                    onClick={() => handlePlay(g)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                      comingSoon || locked
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                        : 'bg-[#2563EB] text-white hover:opacity-90'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5" />
                    {comingSoon ? 'Segera Hadir' : locked ? 'Maintenance' : 'Play'}
                  </button>
                  {!comingSoon && (
                    <button
                      type="button"
                      onClick={() => setQrTarget({ id: g.id, name: g.name })}
                      aria-label={`Bagikan QR ${g.name}`}
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer hover:bg-slate-200"
                    >
                      <QrCode className="w-3.5 h-3.5" /> Invite
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <QrShareModal
        open={Boolean(qrTarget)}
        kind="room"
        targetId={qrTarget?.id || 'arcade'}
        displayLabel={qrTarget?.name || 'HAH?! Arcade'}
        subtitle="Scan untuk membuka & mengajak teman bermain game ini."
        onClose={() => setQrTarget(null)}
      />
    </div>
  );
};
