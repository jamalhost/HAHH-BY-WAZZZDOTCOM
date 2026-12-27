import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Gamepad2,
  Globe,
  HardDrive,
  Loader2,
  Medal,
  RefreshCw,
  Search,
  Trophy,
  User,
} from 'lucide-react';
import {
  BestRecordDoc,
  BestRecordPeriodType,
  getPeriodKeys,
  isRatingGame,
} from '../game/bestRecords';
import { CATEGORY_META } from '../game/engine';
import { LocalScoreRow } from '../game/storage';
import { PlayerTitleBadge } from '../components/PlayerTitleBadge';
import { fetchBestRecordsLeaderboard } from '../lib/bestRecordService';
import { ARCADE_GAMES } from '../arcade/registry';
import { CategoryId } from '../types';
import { usePlayerAvatars } from '../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  getPlayerProfileThemeClass,
  isDarkPlayerProfileTheme,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from '../components/PlayerCosmeticUI';

interface LeaderboardPageProps {
  localScores: LocalScoreRow[];
  isOnline: boolean;
  currentUserUid?: string;
  currentDisplayName?: string;
  onStartPlay: (mode: 'solo' | 'daily' | 'survival' | 'trap' | 'speed' | 'mix' | 'world') => void;
}

type LeaderboardPeriodTab = BestRecordPeriodType | 'local';
type BoardGroup = 'quiz' | 'arcade';

interface BoardOption {
  id: string;
  group: BoardGroup;
  gameId: string;
  mode: string;
  label: string;
  metric: 'score' | 'rating';
  supportsCategory: boolean;
  quizPlayMode?: 'solo' | 'daily' | 'survival' | 'trap' | 'speed' | 'mix' | 'world';
}

const QUIZ_BOARDS: BoardOption[] = [
  { id: 'quiz:solo', group: 'quiz', gameId: 'quiz', mode: 'solo', label: 'Solo', metric: 'score', supportsCategory: true, quizPlayMode: 'solo' },
  { id: 'quiz:daily', group: 'quiz', gameId: 'quiz', mode: 'daily', label: 'Daily', metric: 'score', supportsCategory: false, quizPlayMode: 'daily' },
  { id: 'quiz:survival', group: 'quiz', gameId: 'quiz', mode: 'survival', label: 'Survival', metric: 'score', supportsCategory: false, quizPlayMode: 'survival' },
  { id: 'quiz:trap', group: 'quiz', gameId: 'quiz', mode: 'trap', label: 'Jebakan', metric: 'score', supportsCategory: false, quizPlayMode: 'trap' },
  { id: 'quiz:speed', group: 'quiz', gameId: 'quiz', mode: 'speed', label: 'Speed', metric: 'score', supportsCategory: true, quizPlayMode: 'speed' },
  { id: 'quiz:mix', group: 'quiz', gameId: 'quiz', mode: 'mix', label: 'Mix', metric: 'score', supportsCategory: false, quizPlayMode: 'mix' },
  { id: 'world:world', group: 'quiz', gameId: 'world', mode: 'world', label: 'World Challenge', metric: 'score', supportsCategory: false, quizPlayMode: 'world' },
];

const ARCADE_BOARDS: BoardOption[] = ARCADE_GAMES.map((g) => {
  const rated = isRatingGame(g.id);
  return {
    id: `${g.id}:${rated ? 'ranked' : 'solo'}`,
    group: 'arcade',
    gameId: g.id,
    mode: rated ? 'ranked' : 'solo',
    label: rated ? `${g.name} (Rating)` : g.name,
    metric: rated ? 'rating' : 'score',
    supportsCategory: false,
  };
});

const ALL_BOARDS: BoardOption[] = [...QUIZ_BOARDS, ...ARCADE_BOARDS];

const PAGE_SIZE = 15;

export const LeaderboardPage: React.FC<LeaderboardPageProps> = ({
  localScores,
  isOnline,
  currentUserUid = '',
  currentDisplayName = '',
  onStartPlay,
}) => {
  const [group, setGroup] = useState<BoardGroup>('quiz');
  const [boardId, setBoardId] = useState<string>('quiz:solo');
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | 'semua'>('semua');
  const [period, setPeriod] = useState<LeaderboardPeriodTab>(isOnline ? 'all' : 'local');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<Array<BestRecordDoc & { rank: number }>>([]);
  const [loading, setLoading] = useState(false);

  const selectedBoard = useMemo(
    () => ALL_BOARDS.find((b) => b.id === boardId) ?? QUIZ_BOARDS[0],
    [boardId]
  );

  const periodKeys = useMemo(() => getPeriodKeys(Date.now()), []);
  const activePeriodKey = useMemo(() => {
    if (period === 'daily') return periodKeys.dailyKey;
    if (period === 'weekly') return periodKeys.weeklyKey;
    if (period === 'monthly') return periodKeys.monthlyKey;
    return 'all';
  }, [period, periodKeys]);

  const effectiveCategory = selectedBoard.supportsCategory ? categoryFilter : 'semua';

  const loadRemote = useCallback(async () => {
    if (!isOnline || period === 'local') {
      setRows([]);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchBestRecordsLeaderboard({
        gameId: selectedBoard.gameId,
        mode: selectedBoard.mode,
        categoryId: effectiveCategory,
        periodType: period,
        periodKey: activePeriodKey,
        maxLimit: 200,
      });
      setRows(data);
    } finally {
      setLoading(false);
    }
  }, [isOnline, period, selectedBoard, effectiveCategory, activePeriodKey]);

  useEffect(() => {
    setPage(1);
    loadRemote();
  }, [loadRemote]);

  // Reset pagination when searching
  useEffect(() => {
    setPage(1);
  }, [search]);

  // Deduped local records for offline / Lokal tab
  const localRankedRows = useMemo<Array<BestRecordDoc & { rank: number }>>(() => {
    if (selectedBoard.group !== 'quiz') return [];
    const targetMode = selectedBoard.mode;
    const filtered = localScores.filter((r) => r.mode === targetMode);
    const bestByName = new Map<string, LocalScoreRow>();
    for (const r of filtered) {
      const key = r.displayName.trim().toLowerCase() || 'pemain';
      const prev = bestByName.get(key);
      if (
        !prev ||
        r.score > prev.score ||
        (r.score === prev.score && Date.parse(r.playedAt) < Date.parse(prev.playedAt))
      ) {
        bestByName.set(key, r);
      }
    }
    const sorted = Array.from(bestByName.values()).sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return Date.parse(a.playedAt) - Date.parse(b.playedAt);
    });
    return sorted.map((r, idx) => ({
      id: r.id,
      userId: `local_${r.displayName.trim().toLowerCase()}`,
      username: r.displayName,
      avatarId: r.avatarId,
      gameId: selectedBoard.gameId,
      mode: selectedBoard.mode,
      categoryId: 'semua',
      periodType: 'all',
      periodKey: 'all',
      metricType: 'score',
      bestScore: r.score,
      correctCount: r.correctCount,
      totalQuestions: r.totalQuestions,
      maxCombo: r.maxCombo,
      durationSec: r.durationSec,
      achievedAtMs: Date.parse(r.playedAt) || Date.now(),
      updatedAtMs: Date.parse(r.playedAt) || Date.now(),
      createdAtMs: Date.parse(r.playedAt) || Date.now(),
      rank: idx + 1,
    }));
  }, [localScores, selectedBoard]);

  const rankedAll = period === 'local' ? localRankedRows : rows;

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rankedAll;
    return rankedAll.filter((r) => r.username.toLowerCase().includes(q));
  }, [rankedAll, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(
    () => filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredRows, safePage]
  );

  const podiumRows = search.trim() ? [] : rankedAll.slice(0, 3);

  const myRow = useMemo(() => {
    if (period === 'local') {
      const target = currentDisplayName.trim().toLowerCase();
      return rankedAll.find((r) => r.username.trim().toLowerCase() === target) ?? null;
    }
    if (!currentUserUid) return null;
    return rankedAll.find((r) => r.userId === currentUserUid) ?? null;
  }, [rankedAll, period, currentUserUid, currentDisplayName]);

  const visibleAppearanceUids = useMemo(() => {
    const out: string[] = [];
    if (currentUserUid) out.push(currentUserUid);
    for (const r of podiumRows) {
      if (r.userId && !r.userId.startsWith('local_')) out.push(r.userId);
    }
    for (const r of pageRows) {
      if (r.userId && !r.userId.startsWith('local_')) out.push(r.userId);
    }
    return out;
  }, [currentUserUid, podiumRows, pageRows]);
  const { appearanceMap, adminCosmetics } = usePublicAppearances(visibleAppearanceUids);
  const avatarMap = usePlayerAvatars(visibleAppearanceUids);

  const metricLabel = selectedBoard.metric === 'rating' ? 'Rating Elo' : 'Skor';
  const visibleBoards = group === 'quiz' ? QUIZ_BOARDS : ARCADE_BOARDS;

  const handleGroupSwitch = (nextGroup: BoardGroup) => {
    setGroup(nextGroup);
    if (nextGroup === 'quiz') {
      setBoardId('quiz:solo');
    } else {
      setBoardId('chess:ranked');
      if (period === 'local') setPeriod(isOnline ? 'all' : 'local');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Period Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl md:text-3xl text-slate-900 dark:text-white">
            Papan Peringkat
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            1 Akun = 1 Rekor Terbaik per kategori, mode, game, dan periode (WIB).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-slate-200/75 dark:bg-slate-800 self-start">
          {(
            [
              { id: 'all', label: 'All-Time', Icon: Globe },
              { id: 'daily', label: 'Harian', Icon: Calendar },
              { id: 'weekly', label: 'Mingguan', Icon: Clock },
              { id: 'monthly', label: 'Bulanan', Icon: Trophy },
              { id: 'local', label: 'Lokal', Icon: HardDrive },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setPeriod(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                period === id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Group Tabs + Game Selector + Search */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleGroupSwitch('quiz')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 cursor-pointer ${
                group === 'quiz'
                  ? 'bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] border-slate-900'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              Quiz & World
            </button>
            <button
              type="button"
              onClick={() => handleGroupSwitch('arcade')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 cursor-pointer ${
                group === 'arcade'
                  ? 'bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] border-slate-900'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              Arcade & Chess
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari username..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-xs font-medium"
              />
            </div>

            {selectedBoard.supportsCategory && period !== 'local' && (
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as CategoryId | 'semua')}
                aria-label="Filter kategori"
                className="flex-1 sm:flex-none rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-bold"
              >
                <option value="semua">Semua Kategori</option>
                {Object.values(CATEGORY_META)
                  .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            )}

            {period !== 'local' && isOnline && (
              <button
                type="button"
                onClick={loadRemote}
                aria-label="Segarkan peringkat"
                className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer shrink-0"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Game / Mode Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {visibleBoards.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setBoardId(b.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border-2 cursor-pointer transition-colors ${
                boardId === b.id
                  ? 'bg-[#2563EB] text-white border-slate-900'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        {/* Active Board Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
          <span>
            Periode aktif:{' '}
            <strong className="text-slate-700 dark:text-slate-200">
              {period === 'all'
                ? 'Semua Waktu'
                : period === 'daily'
                  ? `Harian (${periodKeys.dailyKey} WIB)`
                  : period === 'weekly'
                    ? `Mingguan (${periodKeys.weeklyKey} WIB)`
                    : period === 'monthly'
                      ? `Bulanan (${periodKeys.monthlyKey} WIB)`
                      : 'Rekor Lokal Perangkat'}
            </strong>
          </span>
          <span>
            Metrik:{' '}
            <strong className="text-[#2563EB] dark:text-[#60A5FA]">{metricLabel}</strong> ·{' '}
            {rankedAll.length} akun unik
          </span>
        </div>
      </div>

      {/* Logged-in Player Position Card */}
      <div className="rounded-2xl bg-[#111827] text-white border-2 border-[#111827] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#FACC15] text-[#111827] flex items-center justify-center shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Posisi Kamu · {selectedBoard.label}
            </p>
            <p className="font-display font-extrabold text-sm sm:text-base leading-snug">
              {myRow
                ? `#${myRow.rank} — ${myRow.username}`
                : period !== 'local' && !currentUserUid
                  ? 'Masuk dengan Google untuk menyimpan rekor global'
                  : 'Belum ada rekor di papan ini'}
            </p>
          </div>
        </div>
        {myRow ? (
          <div className="text-right shrink-0">
            <p className="text-[11px] font-semibold text-slate-400">{metricLabel} Terbaik</p>
            <p className="font-display font-extrabold text-xl text-[#FACC15] tabular-nums">
              {myRow.bestScore.toLocaleString('id-ID')}
            </p>
          </div>
        ) : (
          selectedBoard.quizPlayMode && (
            <button
              type="button"
              onClick={() => onStartPlay(selectedBoard.quizPlayMode!)}
              className="rounded-xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-xs px-4 py-2 cursor-pointer shrink-0"
            >
              Main Sekarang
            </button>
          )
        )}
      </div>

      {/* Top 3 Podium */}
      {!loading && podiumRows.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {podiumRows.map((entry) => {
            const isFirst = entry.rank === 1;
            const isSecond = entry.rank === 2;
            const ringClass = isFirst
              ? 'border-[#CA8A04] bg-amber-50/90 dark:bg-amber-950/30'
              : isSecond
                ? 'border-slate-400 bg-slate-50 dark:bg-slate-900'
                : 'border-orange-400 bg-orange-50/70 dark:bg-orange-950/25';
            const BadgeIcon = isFirst ? Crown : Medal;
            const badgeColor = isFirst
              ? 'text-[#CA8A04] dark:text-[#FACC15]'
              : isSecond
                ? 'text-slate-500 dark:text-slate-300'
                : 'text-orange-600 dark:text-orange-400';
            const isMeRow =
              period === 'local'
                ? entry.username.trim().toLowerCase() ===
                  currentDisplayName.trim().toLowerCase()
                : Boolean(currentUserUid && entry.userId === currentUserUid);
            const app = resolvePlayerAppearance({
              uid: entry.userId.startsWith('local_') ? null : entry.userId,
              isMe: isMeRow,
              appearanceMap,
              localUserUid: currentUserUid,
            });
            const profCls = getPlayerProfileThemeClass(app, adminCosmetics);
            const darkProf = isDarkPlayerProfileTheme(app, adminCosmetics);
            return (
              <div
                key={entry.id}
                className={`rounded-3xl border-2 p-4 flex items-center gap-3.5 ${
                  profCls ? `${profCls} ${isFirst ? 'border-[#CA8A04]' : isSecond ? 'border-slate-400' : 'border-orange-400'}` : ringClass
                }`}
              >
                <div className="relative shrink-0">
                  <FramedAvatar
                    avatarId={entry.avatarId}
                    photoUrl={entry.userId.startsWith('local_') ? null : avatarMap[entry.userId]}
                    size="md"
                    appearance={app}
                    adminCosmetics={adminCosmetics}
                  />
                  <span
                    className={`absolute -top-2 -right-2 w-6 h-6 rounded-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 flex items-center justify-center z-20 ${badgeColor}`}
                  >
                    <BadgeIcon className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`text-[11px] font-extrabold uppercase ${darkProf && isSecond ? 'text-slate-200' : badgeColor}`}>
                    Juara #{entry.rank}
                  </p>
                  <p
                    className={`font-display font-extrabold text-sm flex flex-wrap items-center gap-1.5 ${
                      darkProf ? 'text-white' : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    <span className="truncate">{entry.username}</span>
                    <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                  </p>
                  <p className={`font-display font-extrabold text-lg tabular-nums ${darkProf ? 'text-sky-300' : 'text-[#2563EB] dark:text-[#60A5FA]'}`}>
                    {entry.bestScore.toLocaleString('id-ID')}{' '}
                    <span className={`text-[11px] font-bold ${darkProf ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'}`}>
                      {selectedBoard.metric === 'rating' ? 'Elo' : 'poin'}
                    </span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Ranked Table */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 overflow-hidden hah-card-shadow-soft">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" />
            <p className="text-sm font-medium">Memuat rekor terbaik...</p>
          </div>
        ) : pageRows.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <Trophy className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
            <h2 className="mt-3 font-display font-extrabold text-lg text-slate-900 dark:text-white">
              {period !== 'local' && !isOnline
                ? 'Sedang Offline'
                : search.trim()
                  ? 'Username Tidak Ditemukan'
                  : 'Belum Ada Rekor Tercatat'}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              {period !== 'local' && !isOnline
                ? 'Peringkat global membutuhkan koneksi internet. Beralih ke tab Lokal untuk melihat rekor perangkat ini.'
                : search.trim()
                  ? `Tidak ada pemain dengan nama "${search.trim()}" di papan ini.`
                  : 'Jadilah pemain pertama yang mencetak rekor terbaik resmi di sini!'}
            </p>
            {!search.trim() && selectedBoard.quizPlayMode && (
              <button
                type="button"
                onClick={() => onStartPlay(selectedBoard.quizPlayMode!)}
                className="mt-5 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-6 py-3 border-2 border-slate-900 hah-card-shadow-yellow cursor-pointer"
              >
                Mainkan {selectedBoard.label}
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 pl-5 pr-2 w-14">#</th>
                    <th className="py-3.5 px-3">Pemain</th>
                    {selectedBoard.group === 'quiz' && (
                      <th className="py-3.5 px-3 text-right hidden sm:table-cell">Benar</th>
                    )}
                    {selectedBoard.group === 'quiz' && (
                      <th className="py-3.5 px-3 text-right hidden md:table-cell">Combo</th>
                    )}
                    <th className="py-3.5 px-3 text-right hidden sm:table-cell">Tanggal</th>
                    <th className="py-3.5 pl-3 pr-5 text-right">{metricLabel}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pageRows.map((entry) => {
                    const isMe =
                      period === 'local'
                        ? entry.username.trim().toLowerCase() ===
                          currentDisplayName.trim().toLowerCase()
                        : Boolean(currentUserUid && entry.userId === currentUserUid);
                    const app = resolvePlayerAppearance({
                      uid: entry.userId.startsWith('local_') ? null : entry.userId,
                      isMe,
                      appearanceMap,
                      localUserUid: currentUserUid,
                    });
                    const profCls = getPlayerProfileThemeClass(app, adminCosmetics);
                    const darkProf = isDarkPlayerProfileTheme(app, adminCosmetics);
                    return (
                      <tr
                        key={entry.id}
                        className={
                          profCls
                            ? profCls
                            : isMe
                              ? 'bg-blue-50/70 dark:bg-blue-950/30'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }
                      >
                        <td className="py-3.5 pl-5 pr-2 font-display font-extrabold text-sm tabular-nums">
                          <span
                            className={
                              entry.rank === 1
                                ? 'text-[#CA8A04] dark:text-[#FACC15]'
                                : entry.rank === 2
                                  ? darkProf ? 'text-slate-200' : 'text-slate-500 dark:text-slate-300'
                                  : entry.rank === 3
                                    ? 'text-orange-500 dark:text-orange-400'
                                    : darkProf ? 'text-slate-200' : 'text-slate-400'
                            }
                          >
                            {entry.rank}
                          </span>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <FramedAvatar
                              avatarId={entry.avatarId}
                              photoUrl={entry.userId.startsWith('local_') ? null : avatarMap[entry.userId]}
                              size="sm"
                              appearance={app}
                              adminCosmetics={adminCosmetics}
                            />
                            <div className="min-w-0">
                              <p
                                className={`font-bold text-sm flex flex-wrap items-center gap-1.5 ${
                                  darkProf ? 'text-white' : 'text-slate-900 dark:text-white'
                                }`}
                              >
                                <span className="truncate">{entry.username}</span>
                                <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                                <PlayerTitleBadge uid={entry.userId} />
                                {isMe && (
                                  <span className={`text-[11px] font-extrabold ${darkProf ? 'text-yellow-300' : 'text-[#2563EB] dark:text-[#60A5FA]'}`}>
                                    (Kamu)
                                  </span>
                                )}
                              </p>
                              <p className={`text-[11px] tabular-nums ${darkProf ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'}`}>
                                {entry.durationSec ? `${entry.durationSec} dtk` : metricLabel}
                                {period === 'local' ? ' · Lokal' : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        {selectedBoard.group === 'quiz' && (
                          <td className={`py-3.5 px-3 text-right text-sm font-semibold tabular-nums hidden sm:table-cell ${darkProf ? 'text-slate-100' : 'text-slate-700 dark:text-slate-200'}`}>
                            {entry.totalQuestions
                              ? `${entry.correctCount || 0}/${entry.totalQuestions}`
                              : '-'}
                          </td>
                        )}
                        {selectedBoard.group === 'quiz' && (
                          <td className="py-3.5 px-3 text-right text-sm font-semibold text-[#FF5C8A] tabular-nums hidden md:table-cell">
                            {entry.maxCombo ? `${entry.maxCombo}x` : '-'}
                          </td>
                        )}
                        <td className={`py-3.5 px-3 text-right text-xs tabular-nums hidden sm:table-cell ${darkProf ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'}`}>
                          {entry.achievedAtMs
                            ? new Date(entry.achievedAtMs).toLocaleDateString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })
                            : '-'}
                        </td>
                        <td className={`py-3.5 pl-3 pr-5 text-right font-display font-extrabold text-base tabular-nums ${darkProf ? 'text-yellow-300' : 'text-[#2563EB] dark:text-[#60A5FA]'}`}>
                          {entry.bestScore.toLocaleString('id-ID')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900">
                <p className="text-xs font-semibold text-slate-500 tabular-nums">
                  Halaman {safePage} dari {totalPages} · {filteredRows.length} akun
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Halaman sebelumnya"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Halaman berikutnya"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
