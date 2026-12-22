import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Database,
  Edit3,
  History,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { BestRecordDoc } from '../game/bestRecords';
import { maxTheoreticalScore } from '../game/engine';
import { LeaderboardEntry } from '../types';
import {
  adminCorrectBestRecord,
  auditLegacyLeaderboardDuplicates,
  BestRecordChangeLog,
  deleteBestRecordAdmin,
  fetchBestRecordsAdminSummary,
  LegacyAuditSummary,
  migrateLegacyLeaderboardToBestRecords,
} from '../lib/bestRecordService';
import { appendAdminLog } from '../lib/firestoreService';

interface AdminLeaderboardPanelProps {
  legacyEntries: LeaderboardEntry[];
  onDeleteLegacyEntry: (entryId: string) => void;
  onNotify: (msg: string) => void;
}

export const AdminLeaderboardPanel: React.FC<AdminLeaderboardPanelProps> = ({
  legacyEntries,
  onDeleteLegacyEntry,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'best' | 'migrate' | 'changes' | 'legacy'>('best');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [totalBestRecords, setTotalBestRecords] = useState(0);
  const [uniqueAccounts, setUniqueAccounts] = useState(0);
  const [lastUpdatedAtMs, setLastUpdatedAtMs] = useState(0);
  const [records, setRecords] = useState<BestRecordDoc[]>([]);
  const [changes, setChanges] = useState<BestRecordChangeLog[]>([]);

  const [audit, setAudit] = useState<LegacyAuditSummary | null>(null);
  const [removeDups, setRemoveDups] = useState(false);
  const [dupsFixedThisSession, setDupsFixedThisSession] = useState(0);

  const [search, setSearch] = useState('');
  const [editTarget, setEditTarget] = useState<BestRecordDoc | null>(null);
  const [editScore, setEditScore] = useState('');
  const [editReason, setEditReason] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [summary, legacyAudit] = await Promise.all([
        fetchBestRecordsAdminSummary(),
        auditLegacyLeaderboardDuplicates().catch(() => null),
      ]);
      setTotalBestRecords(summary.totalBestRecords);
      setUniqueAccounts(summary.uniqueAccountsInBest);
      setLastUpdatedAtMs(summary.lastUpdatedAtMs);
      setRecords(summary.records);
      setChanges(summary.changes);
      if (legacyAudit) setAudit(legacyAudit);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.username.toLowerCase().includes(q) ||
        r.gameId.toLowerCase().includes(q) ||
        r.mode.toLowerCase().includes(q) ||
        r.periodKey.toLowerCase().includes(q)
    );
  }, [records, search]);

  const handleRunMigration = async () => {
    setBusy(true);
    try {
      const res = await migrateLegacyLeaderboardToBestRecords({
        removeDuplicatesFromLegacy: removeDups,
      });
      await appendAdminLog(
        'Migrasi Leaderboard Best Records',
        `backup=${res.backupId} written=${res.recordsWritten} removed=${res.duplicatesRemoved}`
      ).catch(() => {});
      setDupsFixedThisSession((prev) => prev + res.duplicatesRemoved);
      onNotify(
        `Migrasi selesai! Backup ${res.backupId}, ${res.recordsWritten} rekor ditulis, ${res.duplicatesRemoved} duplikat dihapus dari daftar lama.`
      );
      await loadAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menjalankan migrasi.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    const numeric = Number(editScore);
    if (!Number.isFinite(numeric) || numeric < 0) {
      onNotify('Skor baru tidak valid.');
      return;
    }
    setBusy(true);
    try {
      await adminCorrectBestRecord({
        record: editTarget,
        newScore: numeric,
        reason: editReason,
      });
      await appendAdminLog(
        'Koreksi Best Record',
        `${editTarget.username} (${editTarget.gameId}/${editTarget.mode}): ${editTarget.bestScore} -> ${numeric} (${editReason.trim()})`
      ).catch(() => {});
      onNotify(`Rekor ${editTarget.username} berhasil dikoreksi & dicatat di audit log.`);
      setEditTarget(null);
      setEditReason('');
      await loadAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengoreksi rekor.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteBestRecord = async (rec: BestRecordDoc) => {
    setBusy(true);
    try {
      await deleteBestRecordAdmin(rec.id);
      await appendAdminLog('Hapus Best Record', `${rec.username} (${rec.id})`).catch(() => {});
      onNotify(`Rekor ${rec.username} dihapus dari best_records.`);
      await loadAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus rekor.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Akun Unik', val: uniqueAccounts.toLocaleString('id-ID'), color: 'text-[#2563EB]' },
          { label: 'Total Best Records', val: totalBestRecords.toLocaleString('id-ID'), color: 'text-emerald-600' },
          { label: 'Duplikasi Lama', val: (audit?.duplicateCount ?? 0).toLocaleString('id-ID'), color: 'text-amber-600' },
          { label: 'Duplikat Dibersihkan', val: dupsFixedThisSession.toLocaleString('id-ID'), color: 'text-[#A855F7]' },
          {
            label: 'Update Terakhir',
            val: lastUpdatedAtMs
              ? new Date(lastUpdatedAtMs).toLocaleDateString('id-ID', {
                  day: '2-digit',
                  month: 'short',
                })
              : '-',
            color: 'text-slate-700 dark:text-slate-200',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4"
          >
            <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
            <p className={`mt-1 font-display font-extrabold text-xl tabular-nums ${kpi.color}`}>
              {kpi.val}
            </p>
          </div>
        ))}
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'best' as const, label: `Best Records (${records.length})`, Icon: ShieldCheck },
            { id: 'migrate' as const, label: 'Audit & Migrasi', Icon: Database },
            { id: 'changes' as const, label: `Riwayat Koreksi (${changes.length})`, Icon: History },
            { id: 'legacy' as const, label: `Data Lama (${legacyEntries.length})`, Icon: AlertTriangle },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 border cursor-pointer ${
                subTab === id
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={loadAll}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Segarkan
        </button>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" />
        </div>
      ) : subTab === 'best' ? (
        <div className="space-y-3">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari username, game, mode, periode..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
            />
          </div>

          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="py-3 px-4">Pemain</th>
                  <th className="py-3 px-3">Game / Mode</th>
                  <th className="py-3 px-3">Periode</th>
                  <th className="py-3 px-3">Metrik</th>
                  <th className="py-3 px-3 text-right">Nilai</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                      Belum ada rekor di koleksi best_records. Jalankan migrasi di tab Audit & Migrasi atau mainkan game baru.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((rec) => (
                    <tr key={rec.id}>
                      <td className="py-3 px-4 font-bold">{rec.username}</td>
                      <td className="py-3 px-3 text-xs">
                        {rec.gameId} / {rec.mode}
                        {rec.categoryId !== 'semua' ? ` · ${rec.categoryId}` : ''}
                      </td>
                      <td className="py-3 px-3 text-xs font-mono">{rec.periodKey}</td>
                      <td className="py-3 px-3 text-xs uppercase font-bold text-slate-500">
                        {rec.metricType === 'rating' ? 'Rating Elo' : 'Skor'}
                      </td>
                      <td className="py-3 px-3 text-right font-bold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                        {rec.bestScore.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditTarget(rec);
                            setEditScore(String(rec.bestScore));
                            setEditReason('');
                          }}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Koreksi
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDeleteBestRecord(rec)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : subTab === 'migrate' ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-6 space-y-5 max-w-2xl">
          <div>
            <h3 className="font-display font-extrabold text-lg">
              Migrasi Aman Data Lama → best_records
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Sistem otomatis membuat snapshot cadangan di{' '}
              <span className="font-mono text-xs">leaderboard_backups</span> sebelum menulis rekor
              terbaik unik per akun. Riwayat asli tetap aman kecuali kamu memilih hapus duplikat di bawah.
            </p>
          </div>

          {audit && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3">
                <p className="text-[11px] font-semibold text-slate-500">Total Entri Lama</p>
                <p className="font-display font-extrabold text-lg tabular-nums">{audit.totalEntries}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3">
                <p className="text-[11px] font-semibold text-slate-500">Akun Unik</p>
                <p className="font-display font-extrabold text-lg tabular-nums">{audit.uniqueAccounts}</p>
              </div>
              <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 p-3">
                <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">Duplikat</p>
                <p className="font-display font-extrabold text-lg text-amber-700 dark:text-amber-300 tabular-nums">
                  {audit.duplicateCount}
                </p>
              </div>
              <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 p-3">
                <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">Rekor Dirancang</p>
                <p className="font-display font-extrabold text-lg text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {audit.bestRecordsPlanned}
                </p>
              </div>
            </div>
          )}

          <label className="flex items-start gap-2.5 text-sm font-medium rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 p-4">
            <input
              type="checkbox"
              checked={removeDups}
              onChange={(e) => setRemoveDups(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              <strong>Hapus duplikat dari daftar lama (leaderboardEntries)</strong> setelah backup
              tersimpan. Biarkan tidak dicentang jika ingin menyimpan 100% riwayat pertandingan lama.
            </span>
          </label>

          <button
            type="button"
            disabled={busy || !audit || audit.totalEntries === 0}
            onClick={handleRunMigration}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] text-white font-display font-extrabold text-sm px-6 py-3 cursor-pointer disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
            Jalankan Migrasi Aman
          </button>
        </div>
      ) : subTab === 'changes' ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-3">Pemain</th>
                <th className="py-3 px-3">Game/Mode</th>
                <th className="py-3 px-3 text-right">Perubahan</th>
                <th className="py-3 px-3">Alasan</th>
                <th className="py-3 px-4">Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {changes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                    Belum ada koreksi manual tercatat.
                  </td>
                </tr>
              ) : (
                changes.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4 text-xs text-slate-500 tabular-nums">
                      {new Date(c.changedAtMs).toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-3 font-bold">{c.username}</td>
                    <td className="py-3 px-3 text-xs">{c.gameId}/{c.mode}</td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                      {c.previousScore.toLocaleString('id-ID')} →{' '}
                      <strong className="text-[#2563EB] dark:text-[#60A5FA]">
                        {c.newScore.toLocaleString('id-ID')}
                      </strong>
                    </td>
                    <td className="py-3 px-3 text-xs">{c.reason}</td>
                    <td className="py-3 px-4 text-xs text-slate-500">{c.adminEmail}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <th className="py-3 px-4">Pemain</th>
                <th className="py-3 px-3">Mode</th>
                <th className="py-3 px-3 text-right">Benar</th>
                <th className="py-3 px-3 text-right">Skor</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {legacyEntries.map((entry) => {
                const cap = maxTheoreticalScore(entry.totalQuestions, entry.correctCount);
                const suspicious = entry.score > cap || entry.durationSec < entry.totalQuestions * 0.5;
                return (
                  <tr key={entry.id}>
                    <td className="py-3 px-4 font-bold">{entry.displayName}</td>
                    <td className="py-3 px-3 capitalize text-xs">{entry.mode}</td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      {entry.correctCount}/{entry.totalQuestions}
                    </td>
                    <td className="py-3 px-3 text-right font-bold tabular-nums">
                      {entry.score.toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-3 text-center">
                      {suspicious ? (
                        <span className="text-xs font-bold text-rose-600">Anomali</span>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-600">Valid</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteLegacyEntry(entry.id)}
                        className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Audited Correction Modal */}
      {editTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveCorrection}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-extrabold text-lg">Koreksi Rekor Terbaik</h3>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                aria-label="Tutup"
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              <strong>{editTarget.username}</strong> · {editTarget.gameId}/{editTarget.mode} ({editTarget.periodKey})
            </p>
            <div>
              <label className="block text-xs font-bold mb-1">
                {editTarget.metricType === 'rating' ? 'Rating Elo Baru' : 'Skor Terbaik Baru'}
              </label>
              <input
                type="number"
                required
                min={0}
                max={1000000}
                value={editScore}
                onChange={(e) => setEditScore(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Alasan Koreksi (Wajib Audit Log)</label>
              <textarea
                rows={3}
                required
                minLength={3}
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                placeholder="Contoh: Validasi skor anomali atau kompensasi bug ronde..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold py-2.5 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy || editReason.trim().length < 3}
                className="rounded-xl bg-[#2563EB] text-white text-xs font-bold py-2.5 cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Menyimpan...' : 'Simpan & Catat Log'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
