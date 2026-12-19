import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, Globe, HardDrive, Loader2, RefreshCw, Trophy } from 'lucide-react';
import { LeaderboardEntry } from '../types';
import { getTodayKey } from '../game/engine';
import { LocalScoreRow } from '../game/storage';
import { fetchLeaderboard } from '../lib/firestoreService';
import { AvatarBadge } from '../components/AvatarBadge';

interface LeaderboardPageProps {
  localScores: LocalScoreRow[];
  isOnline: boolean;
  onStartPlay: (mode: 'solo' | 'daily' | 'survival' | 'trap' | 'speed' | 'mix' | 'world') => void;
}

type LeaderboardModeTab = 'solo' | 'daily' | 'survival' | 'trap' | 'speed' | 'mix' | 'world';
type LeaderboardScope = 'daily' | 'weekly' | 'global' | 'local';

const MODES: Array<{ id: LeaderboardModeTab; label: string; globalSupported: boolean }> = [
  { id: 'solo', label: 'Solo', globalSupported: true },
  { id: 'daily', label: 'Daily', globalSupported: true },
  { id: 'survival', label: 'Survival', globalSupported: true },
  { id: 'trap', label: 'Jebakan', globalSupported: true },
  { id: 'speed', label: 'Speed', globalSupported: false },
  { id: 'mix', label: 'Mix', globalSupported: false },
  { id: 'world', label: 'World', globalSupported: false },
];

function extractTimestampMs(value: unknown): number | null {
  if (!value) return null;
  if (typeof value === 'string') {
    const t = Date.parse(value);
    return Number.isNaN(t) ? null : t;
  }
  if (typeof value === 'object' && value !== null) {
    const maybeTs = value as { toMillis?: () => number; seconds?: number };
    if (typeof maybeTs.toMillis === 'function') return maybeTs.toMillis();
    if (typeof maybeTs.seconds === 'number') return maybeTs.seconds * 1000;
  }
  return null;
}

export const LeaderboardPage: React.FC<LeaderboardPageProps> = ({
  localScores,
  isOnline,
  onStartPlay,
}) => {
  const [mode, setMode] = useState<LeaderboardModeTab>('solo');
  const [scope, setScope] = useState<LeaderboardScope>(isOnline ? 'global' : 'local');
  const [remoteRows, setRemoteRows] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const selectedModeMeta = MODES.find((m) => m.id === mode) ?? MODES[0];

  const loadGlobal = async (targetMode: LeaderboardModeTab) => {
    if (!isOnline || !['solo', 'daily', 'survival', 'trap'].includes(targetMode)) {
      setRemoteRows([]);
      return;
    }
    setLoading(true);
    try {
      const m = targetMode as 'solo' | 'daily' | 'survival' | 'trap';
      const data = await fetchLeaderboard(m, m === 'daily' ? getTodayKey() : undefined);
      setRemoteRows(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (scope !== 'local' && selectedModeMeta.globalSupported) {
      loadGlobal(mode);
    } else if (!selectedModeMeta.globalSupported) {
      setRemoteRows([]);
    }
  }, [mode, scope, isOnline, selectedModeMeta.globalSupported]);

  const displayedRows = useMemo(() => {
    const nowMs = Date.now();
    const todayKey = getTodayKey();
    const weekAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000;

    if (scope === 'local' || !selectedModeMeta.globalSupported) {
      return localScores
        .filter((row) => row.mode === mode)
        .map((row) => ({
          id: row.id,
          uid: 'local',
          displayName: row.displayName,
          avatarId: row.avatarId,
          mode: (['solo', 'daily', 'survival', 'trap'].includes(row.mode)
            ? row.mode
            : 'solo') as 'solo' | 'daily' | 'survival' | 'trap',
          score: row.score,
          correctCount: row.correctCount,
          totalQuestions: row.totalQuestions,
          maxCombo: row.maxCombo,
          durationSec: row.durationSec,
          dailyKey: row.dailyKey,
          createdAt: row.playedAt,
          isLocal: true,
        }));
    }

    if (scope === 'daily') {
      return remoteRows.filter((row) => {
        if (row.dailyKey === todayKey) return true;
        const ms = extractTimestampMs(row.createdAt);
        if (!ms) return false;
        return getTodayKey(new Date(ms)) === todayKey;
      });
    }

    if (scope === 'weekly') {
      return remoteRows.filter((row) => {
        const ms = extractTimestampMs(row.createdAt);
        return ms === null ? true : ms >= weekAgoMs;
      });
    }

    return remoteRows;
  }, [scope, mode, localScores, remoteRows, selectedModeMeta.globalSupported]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl md:text-3xl text-slate-900 dark:text-white">
            Papan Peringkat
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Pantau peringkat harian, mingguan, global, serta rekor lokal di perangkat ini.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800 self-start">
          {(
            [
              { id: 'daily', label: 'Harian', Icon: Calendar },
              { id: 'weekly', label: 'Mingguan', Icon: Clock },
              { id: 'global', label: 'Global', Icon: Globe },
              { id: 'local', label: 'Lokal', Icon: HardDrive },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setScope(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                scope === id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap shrink-0 border-2 cursor-pointer transition-colors ${
              mode === m.id
                ? 'bg-[#2563EB] text-white border-slate-900'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
            }`}
          >
            {m.label}
          </button>
        ))}

        {scope !== 'local' && selectedModeMeta.globalSupported && isOnline && (
          <button
            type="button"
            onClick={() => loadGlobal(mode)}
            aria-label="Segarkan peringkat"
            className="ml-auto p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        )}
      </div>

      {!selectedModeMeta.globalSupported && scope !== 'local' && (
        <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 px-4 py-3 text-xs font-medium text-blue-900 dark:text-blue-200">
          Skor mode <strong>{selectedModeMeta.label}</strong> saat ini disimpan sebagai rekor lokal di perangkat ini.
        </div>
      )}

      {/* List Container */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 overflow-hidden hah-card-shadow-soft">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" />
            <p className="text-sm font-medium">Memuat skor global...</p>
          </div>
        ) : displayedRows.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <Trophy className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
            <h2 className="mt-3 font-display font-extrabold text-lg text-slate-900 dark:text-white">
              {scope !== 'local' && selectedModeMeta.globalSupported && !isOnline
                ? 'Sedang Offline'
                : 'Belum Ada Skor Tercatat'}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              {scope !== 'local' && selectedModeMeta.globalSupported && !isOnline
                ? 'Peringkat global butuh koneksi internet. Beralih ke tab Lokal untuk melihat skormu di perangkat ini.'
                : 'Jadilah yang pertama mengisi papan peringkat di mode ini!'}
            </p>
            <button
              type="button"
              onClick={() => onStartPlay(mode)}
              className="mt-5 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-6 py-3 border-2 border-slate-900 hah-card-shadow-yellow cursor-pointer"
            >
              Mainkan Mode Ini
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 pl-5 pr-2 w-14">#</th>
                  <th className="py-3.5 px-3">Pemain</th>
                  <th className="py-3.5 px-3 text-right">Benar</th>
                  <th className="py-3.5 px-3 text-right hidden sm:table-cell">Combo</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Skor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {displayedRows.map((entry, idx) => {
                  const rank = idx + 1;
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3.5 pl-5 pr-2 font-display font-extrabold text-sm tabular-nums">
                        <span
                          className={
                            rank === 1
                              ? 'text-[#CA8A04] dark:text-[#FACC15]'
                              : rank === 2
                                ? 'text-slate-500 dark:text-slate-300'
                                : rank === 3
                                  ? 'text-orange-600 dark:text-orange-400'
                                  : 'text-slate-400'
                          }
                        >
                          {rank}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-3">
                          <AvatarBadge avatarId={entry.avatarId} size="sm" />
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                              {entry.displayName}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {entry.durationSec} dtk{entry.isLocal ? ' · Lokal' : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right text-sm font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                        {entry.correctCount}/{entry.totalQuestions}
                      </td>
                      <td className="py-3.5 px-3 text-right text-sm font-semibold text-[#FF5C8A] tabular-nums hidden sm:table-cell">
                        {entry.maxCombo}x
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right font-display font-extrabold text-base text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                        {entry.score.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
