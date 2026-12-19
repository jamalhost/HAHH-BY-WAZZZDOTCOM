import React, { useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  BarChart3,
  Calendar,
  Flag,
  Loader2,
  Lock,
  Megaphone,
  Plus,
  Shield,
  Trash2,
  Edit3,
  LogIn,
} from 'lucide-react';
import {
  AnnouncementItem,
  CategoryId,
  Difficulty,
  PublicProfile,
  Question,
  ReportItem,
} from '../types';
import { CATEGORY_META, getTodayKey } from '../game/engine';
import {
  deleteAnnouncementAdmin,
  deleteQuestionAdmin,
  fetchAllAnnouncementsAdmin,
  fetchAllQuestionsAdmin,
  fetchDailyChallenge,
  fetchPlayerStatsAdmin,
  fetchReportsAdmin,
  saveAnnouncementAdmin,
  saveDailyChallengeAdmin,
  updateReportStatusAdmin,
  upsertQuestionAdmin,
} from '../lib/firestoreService';

interface AdminDashboardPageProps {
  user: FirebaseUser | null;
  isAdmin: boolean;
  localQuestionCount: number;
  allQuestions: Question[];
  onSignIn: () => void;
  onRefreshRemoteData: () => void;
}

type AdminTab = 'stats' | 'questions' | 'daily' | 'reports' | 'announcements';

const EMPTY_FORM: Question = {
  id: '',
  question: '',
  options: ['', '', '', ''],
  correctIndex: 0,
  explanation: '',
  category: 'logika',
  difficulty: 'sedang',
  timeLimit: 12,
  isTrap: false,
  active: true,
};

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  user,
  isAdmin,
  localQuestionCount,
  allQuestions,
  onSignIn,
  onRefreshRemoteData,
}) => {
  const [tab, setTab] = useState<AdminTab>('stats');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');

  const [stats, setStats] = useState<{ profilesCount: number; scoresCount: number; topPlayers: PublicProfile[] }>({
    profilesCount: 0,
    scoresCount: 0,
    topPlayers: [],
  });
  const [questions, setQuestions] = useState<Question[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);

  const [qForm, setQForm] = useState<Question>(EMPTY_FORM);
  const [showQForm, setShowQForm] = useState(false);

  const [dailyDate, setDailyDate] = useState(getTodayKey());
  const [dailyTitle, setDailyTitle] = useState('Edisi Harian Spesial');
  const [dailyDesc, setDailyDesc] = useState('7 soal pilihan admin untuk hari ini.');
  const [dailyBonusXp, setDailyBonusXp] = useState(50);
  const [dailyIdsText, setDailyIdsText] = useState('');

  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annType, setAnnType] = useState<'info' | 'event' | 'warning'>('info');

  const loadTabData = async (target: AdminTab) => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      if (target === 'stats') {
        setStats(await fetchPlayerStatsAdmin());
      } else if (target === 'questions') {
        setQuestions(await fetchAllQuestionsAdmin());
      } else if (target === 'reports') {
        setReports(await fetchReportsAdmin());
      } else if (target === 'announcements') {
        setAnnouncements(await fetchAllAnnouncementsAdmin());
      } else if (target === 'daily') {
        const cfg = await fetchDailyChallenge(dailyDate);
        if (cfg) {
          setDailyTitle(cfg.title);
          setDailyDesc(cfg.description);
          setDailyBonusXp(cfg.bonusXp);
          setDailyIdsText(cfg.questionIds.join(', '));
        }
      }
    } catch {
      setNotice('Gagal memuat data admin. Periksa koneksi dan hak akses Firestore.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTabData(tab);
  }, [tab, isAdmin]);

  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto py-12">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-8 text-center hah-card-shadow-soft">
          <div className="w-14 h-14 rounded-2xl bg-[#111827] text-[#FACC15] mx-auto flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="mt-4 font-display font-extrabold text-2xl text-slate-900 dark:text-white">
            Area Khusus Admin
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Dashboard ini dilindungi oleh autentikasi Google dan Firestore Security Rules di sisi server.
          </p>
          {!user ? (
            <button
              type="button"
              onClick={onSignIn}
              className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] text-white font-bold text-sm px-6 py-3 border-2 border-slate-900 hah-card-shadow-dark cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              Masuk dengan Google
            </button>
          ) : (
            <p className="mt-4 text-xs font-semibold text-rose-600 dark:text-rose-400">
              Akun ({user.email}) tidak terdaftar sebagai admin.
            </p>
          )}
        </div>
      </div>
    );
  }

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qForm.question.trim() || qForm.options.some((o) => !o.trim())) {
      setNotice('Isi teks soal dan keempat opsi jawaban.');
      return;
    }
    await upsertQuestionAdmin({
      ...qForm,
      id: qForm.id || `custom-${Date.now()}`,
    });
    setShowQForm(false);
    setQForm(EMPTY_FORM);
    setNotice('Soal berhasil disimpan ke Firestore!');
    loadTabData('questions');
    onRefreshRemoteData();
  };

  const handleSaveDaily = async (e: React.FormEvent) => {
    e.preventDefault();
    const ids = dailyIdsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);
    await saveDailyChallengeAdmin({
      dateKey: dailyDate,
      title: dailyTitle,
      description: dailyDesc,
      questionIds: ids,
      bonusXp: Number(dailyBonusXp) || 50,
    });
    setNotice(`Tantangan Daily HAH?! untuk ${dailyDate} berhasil disimpan!`);
    onRefreshRemoteData();
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    await saveAnnouncementAdmin({
      title: annTitle,
      body: annBody,
      type: annType,
      active: true,
    });
    setAnnTitle('');
    setAnnBody('');
    setNotice('Pengumuman baru berhasil dipublikasikan.');
    loadTabData('announcements');
    onRefreshRemoteData();
  };

  const categoryCounts = allQuestions.reduce<Record<string, number>>((acc, q) => {
    acc[q.category] = (acc[q.category] || 0) + 1;
    return acc;
  }, {});

  const tabs: Array<{ id: AdminTab; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'stats', label: 'Statistik', Icon: BarChart3 },
    { id: 'questions', label: 'Soal', Icon: Edit3 },
    { id: 'daily', label: 'Daily', Icon: Calendar },
    { id: 'reports', label: 'Laporan', Icon: Flag },
    { id: 'announcements', label: 'Pengumuman', Icon: Megaphone },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#A855F7] text-white border-2 border-slate-900 flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
              Dashboard Admin
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Terverifikasi sebagai {user.email}
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 px-4 py-3 text-sm font-medium text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="text-xs font-bold cursor-pointer">
            Tutup
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap shrink-0 border-2 cursor-pointer ${
              tab === id
                ? 'bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] border-slate-900'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="py-10 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" />
        </div>
      )}

      {/* STATS TAB */}
      {!loading && tab === 'stats' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-500">Pemain Terdaftar</p>
              <p className="mt-1 font-display font-extrabold text-3xl tabular-nums">{stats.profilesCount}</p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-500">Skor Masuk</p>
              <p className="mt-1 font-display font-extrabold text-3xl tabular-nums">{stats.scoresCount}</p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-500">Soal Lokal</p>
              <p className="mt-1 font-display font-extrabold text-3xl tabular-nums">{localQuestionCount}</p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-500">Total Aktif</p>
              <p className="mt-1 font-display font-extrabold text-3xl tabular-nums">{allQuestions.length}</p>
            </div>
          </div>

          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
            <h2 className="font-display font-extrabold text-base mb-4">Sebaran Kategori Soal</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Object.values(CATEGORY_META).map((c) => (
                <div key={c.id} className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{c.name}</p>
                  <p className="font-display font-extrabold text-xl tabular-nums text-slate-900 dark:text-white">
                    {categoryCounts[c.id] || 0}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* QUESTIONS CRUD TAB */}
      {!loading && tab === 'questions' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {questions.length} soal online tambahan tersimpan di Firestore.
            </p>
            <button
              type="button"
              onClick={() => {
                setQForm(EMPTY_FORM);
                setShowQForm(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold px-4 py-2.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Soal Online
            </button>
          </div>

          {showQForm && (
            <form onSubmit={handleSaveQuestion} className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-4">
              <h3 className="font-display font-extrabold text-lg">
                {qForm.id ? 'Edit Soal' : 'Soal Baru'}
              </h3>
              <textarea
                rows={2}
                required
                value={qForm.question}
                onChange={(e) => setQForm({ ...qForm, question: e.target.value })}
                placeholder="Teks pertanyaan..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {qForm.options.map((opt, idx) => (
                  <input
                    key={idx}
                    type="text"
                    required
                    value={opt}
                    onChange={(e) => {
                      const next = [...qForm.options] as [string, string, string, string];
                      next[idx] = e.target.value;
                      setQForm({ ...qForm, options: next });
                    }}
                    placeholder={`Opsi ${['A', 'B', 'C', 'D'][idx]}`}
                    className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm"
                  />
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <select
                  value={qForm.correctIndex}
                  onChange={(e) => setQForm({ ...qForm, correctIndex: Number(e.target.value) as 0 | 1 | 2 | 3 })}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  <option value={0}>Benar: A</option>
                  <option value={1}>Benar: B</option>
                  <option value={2}>Benar: C</option>
                  <option value={3}>Benar: D</option>
                </select>
                <select
                  value={qForm.category}
                  onChange={(e) => setQForm({ ...qForm, category: e.target.value as CategoryId })}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  {Object.values(CATEGORY_META).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <select
                  value={qForm.difficulty}
                  onChange={(e) => setQForm({ ...qForm, difficulty: e.target.value as Difficulty })}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  <option value="mudah">Mudah</option>
                  <option value="sedang">Sedang</option>
                  <option value="sulit">Sulit</option>
                </select>
                <input
                  type="number"
                  min={5}
                  max={30}
                  value={qForm.timeLimit}
                  onChange={(e) => setQForm({ ...qForm, timeLimit: Number(e.target.value) })}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <input
                type="text"
                required
                value={qForm.explanation}
                onChange={(e) => setQForm({ ...qForm, explanation: e.target.value })}
                placeholder="Penjelasan jawaban..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
              <label className="inline-flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={Boolean(qForm.isTrap)}
                  onChange={(e) => setQForm({ ...qForm, isTrap: e.target.checked })}
                />
                Tandai sebagai soal Mode Jebakan
              </label>
              <div className="flex gap-2">
                <button type="submit" className="rounded-xl bg-[#2563EB] text-white text-sm font-bold px-5 py-2.5 cursor-pointer">
                  Simpan Soal
                </button>
                <button type="button" onClick={() => setShowQForm(false)} className="rounded-xl bg-slate-200 dark:bg-slate-800 text-sm font-bold px-5 py-2.5 cursor-pointer">
                  Batal
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2.5">
            {questions.length === 0 ? (
              <p className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-sm text-slate-500">
                Belum ada soal online tambahan. Aplikasi tetap memakai {localQuestionCount} soal lokal bawaan.
              </p>
            ) : (
              questions.map((q) => (
                <div key={q.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-500">
                      {q.category} · {q.difficulty} · {q.timeLimit} dtk {q.isTrap ? '· Jebakan' : ''}
                    </p>
                    <p className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">{q.question}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setQForm(q);
                        setShowQForm(true);
                      }}
                      aria-label="Edit soal"
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteQuestionAdmin(q.id);
                        loadTabData('questions');
                        onRefreshRemoteData();
                      }}
                      aria-label="Hapus soal"
                      className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* DAILY CHALLENGE TAB */}
      {!loading && tab === 'daily' && (
        <form onSubmit={handleSaveDaily} className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 max-w-xl">
          <h2 className="font-display font-extrabold text-lg">Konfigurasi Daily HAH?!</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Tanggal</label>
              <input type="date" value={dailyDate} onChange={(e) => setDailyDate(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Bonus XP</label>
              <input type="number" min={0} max={500} value={dailyBonusXp} onChange={(e) => setDailyBonusXp(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Judul Tantangan</label>
            <input type="text" value={dailyTitle} onChange={(e) => setDailyTitle(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Deskripsi</label>
            <input type="text" value={dailyDesc} onChange={(e) => setDailyDesc(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">ID Soal Pilihan (pisahkan koma, opsional)</label>
            <input type="text" value={dailyIdsText} onChange={(e) => setDailyIdsText(e.target.value)} placeholder="log-01, abs-02, bud-03, ..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-mono" />
          </div>
          <button type="submit" className="rounded-xl bg-[#A855F7] text-white font-bold text-sm px-5 py-2.5 cursor-pointer">
            Simpan Daily Challenge
          </button>
        </form>
      )}

      {/* REPORTS TAB */}
      {!loading && tab === 'reports' && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <p className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-sm text-slate-500">
              Belum ada laporan soal masuk.
            </p>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-bold text-[#FF5C8A]">
                    {r.reason} · Status: {r.status}
                  </p>
                  <span className="text-xs font-mono text-slate-400">{r.questionId}</span>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{r.questionPreview}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300">{r.details}</p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={async () => {
                      await updateReportStatusAdmin(r.id, 'resolved', 'Sudah diperiksa dan ditindaklanjuti.');
                      loadTabData('reports');
                    }}
                    className="rounded-lg bg-emerald-600 text-white text-xs font-bold px-3 py-1.5 cursor-pointer"
                  >
                    Selesai
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await updateReportStatusAdmin(r.id, 'dismissed', 'Laporan ditolak setelah pengecekan.');
                      loadTabData('reports');
                    }}
                    className="rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-bold px-3 py-1.5 cursor-pointer"
                  >
                    Abaikan
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ANNOUNCEMENTS TAB */}
      {!loading && tab === 'announcements' && (
        <div className="space-y-5">
          <form onSubmit={handleSaveAnnouncement} className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3 max-w-xl">
            <h2 className="font-display font-extrabold text-lg">Buat Pengumuman</h2>
            <input type="text" required value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="Judul pengumuman" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm" />
            <textarea rows={2} required value={annBody} onChange={(e) => setAnnBody(e.target.value)} placeholder="Isi pesan singkat untuk pemain..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm" />
            <div className="flex items-center gap-3">
              <select value={annType} onChange={(e) => setAnnType(e.target.value as typeof annType)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm">
                <option value="info">Info</option>
                <option value="event">Event</option>
                <option value="warning">Peringatan</option>
              </select>
              <button type="submit" className="rounded-xl bg-[#2563EB] text-white font-bold text-sm px-5 py-2 cursor-pointer">
                Terbitkan
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {announcements.map((a) => (
              <div key={a.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500">{a.type} · {a.active ? 'Aktif' : 'Nonaktif'}</p>
                  <p className="font-bold text-sm text-slate-900 dark:text-white">{a.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{a.body}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteAnnouncementAdmin(a.id);
                    loadTabData('announcements');
                    onRefreshRemoteData();
                  }}
                  aria-label="Hapus pengumuman"
                  className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
