import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Flag,
  Gamepad2,
  Loader2,
  Plus,
  Radio,
  RefreshCw,
  Square,
  Trash2,
  Tv,
  Wrench,
} from 'lucide-react';
import {
  ArcadeAiDifficulty,
  ArcadeBroadcastDoc,
  ArcadeGameId,
  ArcadeGameSettingsDoc,
  ArcadeMatchDoc,
  ArcadeReportDoc,
  ArcadeWordEntry,
} from '../types/arcade';
import { ARCADE_GAMES, ARCADE_GAMES_BY_ID } from '../arcade/registry';
import {
  deleteArcadeWordAdmin,
  endArcadeBroadcast,
  fetchAllBroadcastsAdmin,
  fetchArcadeAdminSummary,
  fetchArcadeGameSettings,
  fetchArcadeMatchesAdmin,
  fetchArcadeReportsAdmin,
  fetchArcadeWordBank,
  saveArcadeGameSettingsAdmin,
  saveArcadeWordAdmin,
  updateArcadeReportStatusAdmin,
} from '../lib/arcadeService';
import { appendAdminLog } from '../lib/firestoreService';

type SubTab = 'summary' | 'games' | 'matches' | 'broadcasts' | 'words' | 'reports';

export const AdminArcadePanel: React.FC<{
  onOpenTv?: (broadcastId: string) => void;
}> = ({ onOpenTv }) => {
  const [sub, setSub] = useState<SubTab>('summary');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');

  const [summary, setSummary] = useState({
    totalMatches: 0,
    activeMatches: 0,
    liveBroadcasts: 0,
    openReports: 0,
    totalPlayers: 0,
    queueWaiting: 0,
  });
  const [settingsMap, setSettingsMap] = useState<Record<string, ArcadeGameSettingsDoc>>({});
  const [matches, setMatches] = useState<ArcadeMatchDoc[]>([]);
  const [broadcasts, setBroadcasts] = useState<ArcadeBroadcastDoc[]>([]);
  const [words, setWords] = useState<ArcadeWordEntry[]>([]);
  const [reports, setReports] = useState<ArcadeReportDoc[]>([]);

  const [wordForm, setWordForm] = useState<Omit<ArcadeWordEntry, 'id'>>({
    word: '',
    clue: '',
    language: 'id',
    category: 'Umum',
    difficulty: 'medium',
    active: true,
  });

  const load = async (target: SubTab = sub) => {
    setLoading(true);
    try {
      if (target === 'summary') {
        setSummary(await fetchArcadeAdminSummary());
      } else if (target === 'games') {
        setSettingsMap(await fetchArcadeGameSettings());
      } else if (target === 'matches') {
        setMatches(await fetchArcadeMatchesAdmin());
      } else if (target === 'broadcasts') {
        setBroadcasts(await fetchAllBroadcastsAdmin());
      } else if (target === 'words') {
        setWords(await fetchArcadeWordBank());
      } else if (target === 'reports') {
        setReports(await fetchArcadeReportsAdmin());
      }
    } catch {
      setNotice('Gagal memuat data Arcade dari Firestore.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(sub);
  }, [sub]);

  const handleToggleGame = async (
    gameId: ArcadeGameId,
    patch: Partial<{
      enabled: boolean;
      maintenance: boolean;
      maintenanceNote: string;
      defaultDifficulty: ArcadeAiDifficulty;
    }>
  ) => {
    const curr = settingsMap[gameId];
    const next = {
      enabled: patch.enabled ?? curr?.enabled ?? true,
      maintenance: patch.maintenance ?? curr?.maintenance ?? false,
      maintenanceNote: patch.maintenanceNote ?? curr?.maintenanceNote ?? '',
      defaultDifficulty: patch.defaultDifficulty ?? curr?.defaultDifficulty ?? 'medium',
    };
    try {
      await saveArcadeGameSettingsAdmin(gameId, next);
      await appendAdminLog('Update pengaturan game Arcade', `${gameId} enabled=${next.enabled} maint=${next.maintenance}`);
      setSettingsMap((prev) => ({ ...prev, [gameId]: { gameId, ...next } }));
      setNotice(`Pengaturan ${ARCADE_GAMES_BY_ID[gameId]?.name || gameId} disimpan.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan game.');
    }
  };

  const handleStopBroadcast = async (id: string) => {
    try {
      await endArcadeBroadcast(id);
      await appendAdminLog('Hentikan paksa siaran TV Arcade', id);
      setNotice(`Siaran ${id} dihentikan.`);
      load('broadcasts');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menghentikan siaran.');
    }
  };

  const handleSaveWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wordForm.word.trim() || !wordForm.clue.trim()) return;
    try {
      await saveArcadeWordAdmin(wordForm);
      await appendAdminLog('Tambah kata Arcade', wordForm.word.toUpperCase());
      setWordForm({
        word: '',
        clue: '',
        language: wordForm.language,
        category: 'Umum',
        difficulty: 'medium',
        active: true,
      });
      setNotice('Kata baru ditambahkan ke Bank Kata Arcade.');
      load('words');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menambah kata.');
    }
  };

  const handleDeleteWord = async (id: string, word: string) => {
    try {
      await deleteArcadeWordAdmin(id);
      await appendAdminLog('Hapus kata Arcade', word);
      setNotice(`Kata ${word} dihapus.`);
      load('words');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menghapus kata.');
    }
  };

  const handleReportStatus = async (id: string, status: 'resolved' | 'dismissed') => {
    try {
      await updateArcadeReportStatusAdmin(id, status);
      await appendAdminLog('Tindak lanjuti laporan Arcade', `${id} -> ${status}`);
      setNotice(`Laporan diperbarui ke status ${status}.`);
      load('reports');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal memperbarui laporan.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-xl flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-[#2563EB]" />
            Manajemen HAH?! Arcade & HAH?! TV
          </h2>
          <p className="text-xs text-slate-500">
            Kelola status 14 game, pertandingan online, siaran TV, bank kata, dan laporan pemain.
          </p>
        </div>
        <button
          type="button"
          onClick={() => load(sub)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="font-bold cursor-pointer">
            Tutup
          </button>
        </div>
      )}

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'summary' as const, label: 'Ringkasan', Icon: BarChart3 },
          { id: 'games' as const, label: 'Game & Maintenance', Icon: Wrench },
          { id: 'matches' as const, label: 'Pertandingan', Icon: Gamepad2 },
          { id: 'broadcasts' as const, label: 'Siaran TV', Icon: Tv },
          { id: 'words' as const, label: 'Bank Kata', Icon: BookOpen },
          { id: 'reports' as const, label: 'Laporan', Icon: Flag },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSub(id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border cursor-pointer ${
              sub === id
                ? 'bg-[#2563EB] text-white border-[#2563EB]'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="py-8 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" />
        </div>
      )}

      {!loading && sub === 'summary' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Total Match', val: summary.totalMatches, color: 'text-[#2563EB]' },
            { label: 'Match Aktif', val: summary.activeMatches, color: 'text-emerald-600' },
            { label: 'Siaran Live', val: summary.liveBroadcasts, color: 'text-rose-600' },
            { label: 'Laporan Buka', val: summary.openReports, color: 'text-amber-600' },
            { label: 'Pemain Tercatat', val: summary.totalPlayers, color: 'text-[#A855F7]' },
            { label: 'Antrean Match', val: summary.queueWaiting, color: 'text-slate-700 dark:text-slate-200' },
          ].map((k) => (
            <div
              key={k.label}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4"
            >
              <p className="text-[11px] font-medium text-slate-500">{k.label}</p>
              <p className={`mt-1 font-display font-extrabold text-2xl tabular-nums ${k.color}`}>
                {k.val}
              </p>
            </div>
          ))}
        </div>
      )}

      {!loading && sub === 'games' && (
        <div className="space-y-2.5">
          {ARCADE_GAMES.map((g) => {
            const cfg = settingsMap[g.id];
            const enabled = cfg?.enabled ?? true;
            const maintenance = cfg?.maintenance ?? false;
            const diff = cfg?.defaultDifficulty ?? 'medium';

            return (
              <div
                key={g.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-[200px]">
                  <span className="text-2xl">{g.coverEmoji}</span>
                  <div>
                    <p className="font-bold text-sm">{g.name}</p>
                    <p className="text-xs text-slate-500">{g.category} · {g.modes.join('/')}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) => handleToggleGame(g.id, { enabled: e.target.checked })}
                    />
                    Aktif
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-amber-700 dark:text-amber-400">
                    <input
                      type="checkbox"
                      checked={maintenance}
                      onChange={(e) => handleToggleGame(g.id, { maintenance: e.target.checked })}
                    />
                    Maintenance
                  </label>
                  <select
                    value={diff}
                    onChange={(e) =>
                      handleToggleGame(g.id, {
                        defaultDifficulty: e.target.value as ArcadeAiDifficulty,
                      })
                    }
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1"
                  >
                    <option value="easy">AI Easy</option>
                    <option value="medium">AI Medium</option>
                    <option value="hard">AI Hard</option>
                    <option value="expert">AI Expert</option>
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && sub === 'matches' && (
        <div className="space-y-2">
          {matches.length === 0 ? (
            <p className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-sm text-slate-500">
              Belum ada pertandingan online di Firestore.
            </p>
          ) : (
            matches.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-bold text-sm">
                    {ARCADE_GAMES_BY_ID[m.gameId]?.name || m.gameId}{' '}
                    <span className="font-mono text-xs text-slate-500">#{m.code}</span>
                  </p>
                  <p className="text-slate-500">
                    {m.mode.toUpperCase()} · {m.playerUids.length}/{m.maxPlayers} pemain ·{' '}
                    {new Date(m.updatedAtMs).toLocaleString('id-ID')}
                  </p>
                </div>
                <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 font-extrabold uppercase">
                  {m.status}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {!loading && sub === 'broadcasts' && (
        <div className="space-y-2.5">
          {broadcasts.length === 0 ? (
            <p className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-sm text-slate-500">
              Belum ada siaran HAH?! TV tercatat.
            </p>
          ) : (
            broadcasts.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    {b.status === 'live' ? (
                      <span className="inline-flex items-center gap-1 rounded bg-rose-600 text-white px-2 py-0.5 text-[10px] font-extrabold uppercase">
                        <Radio className="w-3 h-3" />
                        Live
                      </span>
                    ) : (
                      <span className="rounded bg-slate-200 dark:bg-slate-700 px-2 py-0.5 text-[10px] font-bold uppercase">
                        Selesai
                      </span>
                    )}
                    <span className="font-bold text-sm">{b.title}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    ID: <span className="font-mono">{b.id}</span> · Host: {b.hostName} ·{' '}
                    {b.isPublic ? 'Publik' : 'Privat'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {onOpenTv && (
                    <button
                      type="button"
                      onClick={() => onOpenTv(b.id)}
                      className="rounded-xl bg-[#2563EB] text-white text-xs font-bold px-3 py-1.5 cursor-pointer"
                    >
                      Lihat
                    </button>
                  )}
                  {b.status === 'live' && (
                    <button
                      type="button"
                      onClick={() => handleStopBroadcast(b.id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-600 text-white text-xs font-bold px-3 py-1.5 cursor-pointer"
                    >
                      <Square className="w-3 h-3 fill-current" />
                      Hentikan
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {!loading && sub === 'words' && (
        <div className="space-y-4">
          <form
            onSubmit={handleSaveWord}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5"
          >
            <input
              type="text"
              required
              value={wordForm.word}
              onChange={(e) => setWordForm({ ...wordForm, word: e.target.value.toUpperCase() })}
              placeholder="KATA"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-bold uppercase"
            />
            <input
              type="text"
              required
              value={wordForm.clue}
              onChange={(e) => setWordForm({ ...wordForm, clue: e.target.value })}
              placeholder="Petunjuk singkat..."
              className="lg:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            />
            <select
              value={wordForm.language}
              onChange={(e) => setWordForm({ ...wordForm, language: e.target.value as 'id' | 'en' })}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold"
            >
              <option value="id">Indonesia</option>
              <option value="en">English</option>
            </select>
            <select
              value={wordForm.difficulty}
              onChange={(e) =>
                setWordForm({ ...wordForm, difficulty: e.target.value as 'easy' | 'medium' | 'hard' })
              }
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-bold"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#2563EB] text-white text-xs font-bold px-3 py-2 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {words.length === 0 ? (
              <p className="sm:col-span-2 lg:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-sm text-slate-500">
                Belum ada kata tambahan. HAH?! Word saat ini menggunakan bank kata bawaan ID+EN.
              </p>
            ) : (
              words.map((w) => (
                <div
                  key={w.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-mono font-extrabold text-sm">
                      {w.word}{' '}
                      <span className="text-[10px] font-sans uppercase text-slate-400">
                        {w.language} · {w.difficulty}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{w.clue}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteWord(w.id, w.word)}
                    aria-label="Hapus kata"
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {!loading && sub === 'reports' && (
        <div className="space-y-2.5">
          {reports.length === 0 ? (
            <p className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-sm text-slate-500">
              Tidak ada laporan pertandingan Arcade.
            </p>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="font-bold text-sm">
                    {ARCADE_GAMES_BY_ID[r.gameId]?.name || r.gameId} · {r.reason}
                  </p>
                  <p className="text-xs text-slate-500">
                    Oleh {r.reporterName} · Match: <span className="font-mono">{r.matchId}</span> · Status:{' '}
                    <span className="font-bold uppercase">{r.status}</span>
                  </p>
                  {r.details && <p className="text-xs text-slate-600 dark:text-slate-300">{r.details}</p>}
                </div>
                {r.status === 'open' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleReportStatus(r.id, 'resolved')}
                      className="rounded-xl bg-emerald-600 text-white text-xs font-bold px-3 py-1.5 cursor-pointer"
                    >
                      Selesai
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReportStatus(r.id, 'dismissed')}
                      className="rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold px-3 py-1.5 cursor-pointer"
                    >
                      Abaikan
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
