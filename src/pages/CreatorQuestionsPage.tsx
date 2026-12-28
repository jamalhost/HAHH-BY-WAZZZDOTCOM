import React, { useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { ArrowLeft, CheckCircle2, Clock, Copy, ListPlus, LogIn, PenLine, Plus, Search, Send, Trash2, XCircle } from 'lucide-react';
import { CategoryId, Difficulty } from '../types';
import { CATEGORY_META } from '../game/engine';
import { validateCommunityQuestion } from '../game/upgradeStore';
import {
  CommunityQuestionDoc,
  fetchMyCommunityQuestions,
  submitCommunityQuestion,
} from '../lib/communityQuestionService';
import {
  CustomPlaylist,
  generatePlaylistCode,
  loadLocalPlaylists,
  PlaylistQuestionItem,
  sanitizePlaylistCode,
  validateCustomPlaylist,
} from '../game/featuresStore';
import {
  deletePlaylistEverywhere,
  fetchPlaylistByCode,
  savePlaylistToCloud,
} from '../lib/playlistService';

interface CreatorQuestionsPageProps {
  user: FirebaseUser | null;
  displayName: string;
  onSignIn: () => void;
  onBack: () => void;
  onShowToast?: (msg: string) => void;
}

const CATS = Object.values(CATEGORY_META).filter((c) => c.id !== 'random');

export const CreatorQuestionsPage: React.FC<CreatorQuestionsPageProps> = ({
  user,
  displayName,
  onSignIn,
  onBack,
  onShowToast,
}) => {
  const [tab, setTab] = useState<'submit' | 'playlist'>('playlist');
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState<0 | 1 | 2 | 3>(0);
  const [explanation, setExplanation] = useState('');
  const [category, setCategory] = useState<CategoryId>('umum');
  const [difficulty, setDifficulty] = useState<Difficulty>('sedang');
  const [formula, setFormula] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [myItems, setMyItems] = useState<CommunityQuestionDoc[]>([]);

  // Custom Playlist state
  const [playlists, setPlaylists] = useState<CustomPlaylist[]>(() => loadLocalPlaylists());
  const [plTitle, setPlTitle] = useState('');
  const [plDesc, setPlDesc] = useState('');
  const [plCategory, setPlCategory] = useState<CategoryId>('umum');
  const [plDifficulty, setPlDifficulty] = useState<Difficulty>('sedang');
  const [plItems, setPlItems] = useState<PlaylistQuestionItem[]>([
    { question: '', options: ['', '', '', ''], correctIndex: 0 },
    { question: '', options: ['', '', '', ''], correctIndex: 0 },
  ]);
  const [importCode, setImportCode] = useState('');
  const [plBusy, setPlBusy] = useState(false);
  const [plError, setPlError] = useState('');

  const handleSavePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlError('');
    const check = validateCustomPlaylist({ title: plTitle, questions: plItems });
    if (!check.valid) {
      setPlError(check.error || 'Playlist belum valid.');
      return;
    }
    setPlBusy(true);
    try {
      const code = generatePlaylistCode();
      const saved = await savePlaylistToCloud({
        code,
        title: plTitle,
        description: plDesc,
        category: plCategory,
        difficulty: plDifficulty,
        authorUid: user?.uid,
        authorName: displayName,
        questions: plItems,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      });
      setPlaylists(loadLocalPlaylists());
      setPlTitle('');
      setPlDesc('');
      setPlItems([
        { question: '', options: ['', '', '', ''], correctIndex: 0 },
        { question: '', options: ['', '', '', ''], correctIndex: 0 },
      ]);
      onShowToast?.(`Playlist tersimpan! Kode share: ${saved.code}`);
    } finally {
      setPlBusy(false);
    }
  };

  const handleImportByCode = async () => {
    setPlError('');
    const clean = sanitizePlaylistCode(importCode);
    if (clean.length < 4) {
      setPlError('Masukkan kode playlist 6 karakter (contoh: PL7K2M).');
      return;
    }
    setPlBusy(true);
    try {
      const found = await fetchPlaylistByCode(clean);
      if (!found) {
        setPlError(`Playlist dengan kode "${clean}" tidak ditemukan.`);
        return;
      }
      setPlaylists(loadLocalPlaylists());
      setImportCode('');
      onShowToast?.(`Playlist "${found.title}" (${found.code}) berhasil diimpor!`);
    } finally {
      setPlBusy(false);
    }
  };

  const loadMine = async () => {
    if (!user) return;
    const rows = await fetchMyCommunityQuestions(user.uid);
    setMyItems(rows);
  };

  useEffect(() => {
    loadMine();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!user) {
      onSignIn();
      return;
    }
    const check = validateCommunityQuestion({
      question,
      options,
      correctIndex,
      explanation,
      category,
      difficulty,
      formula,
    });
    if (!check.valid) {
      setError(check.error || 'Form belum lengkap.');
      return;
    }
    setBusy(true);
    try {
      await submitCommunityQuestion({
        draft: { question, options, correctIndex, explanation, category, difficulty, formula },
        authorUid: user.uid,
        authorName: displayName,
      });
      setQuestion('');
      setOptions(['', '', '', '']);
      setCorrectIndex(0);
      setExplanation('');
      setFormula('');
      onShowToast?.('Soal berhasil dikirim! Menunggu moderasi admin.');
      loadMine();
    } catch {
      setError('Gagal mengirim soal. Pastikan kamu login dengan akun Google terverifikasi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 inline-flex items-center justify-center cursor-pointer hover:border-[#2563EB]"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-display font-extrabold text-2xl md:text-3xl text-slate-900 dark:text-white">
            Mode Creator: Kirim Soal Komunitas
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Soal yang disetujui admin akan masuk ke bank soal global & kamu berhak atas badge <strong>Kontributor</strong>!
          </p>
        </div>
      </div>

      {/* Tabs: Playlist Kustom / Kirim Soal Global */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('playlist')}
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold border-2 cursor-pointer ${
            tab === 'playlist'
              ? 'bg-[#111827] text-[#FACC15] border-[#FACC15]'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
          }`}
        >
          <ListPlus className="w-4 h-4" /> Playlist Soal &amp; Kode Share ({playlists.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('submit')}
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold border-2 cursor-pointer ${
            tab === 'submit'
              ? 'bg-[#FF5C8A] text-white border-[#111827]'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
          }`}
        >
          <PenLine className="w-4 h-4" /> Kirim ke Bank Soal Global
        </button>
      </div>

      {tab === 'playlist' && (
        <div className="space-y-5">
          {/* Import by Share Code */}
          <section className="rounded-3xl bg-indigo-50 dark:bg-indigo-950/35 border-2 border-indigo-300 dark:border-indigo-700 p-5 space-y-3">
            <h2 className="font-display font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Search className="w-4 h-4 text-indigo-600" /> Impor Playlist dengan Kode Share
            </h2>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                maxLength={6}
                value={importCode}
                onChange={(e) => setImportCode(sanitizePlaylistCode(e.target.value))}
                placeholder="Contoh: PL7K2M"
                className="flex-1 min-w-[160px] rounded-xl border-2 border-indigo-200 bg-white dark:bg-slate-900 px-3.5 py-2 font-mono font-black uppercase text-sm"
              />
              <button
                type="button"
                disabled={plBusy}
                onClick={handleImportByCode}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-display font-bold text-sm cursor-pointer disabled:opacity-50"
              >
                Impor Kode
              </button>
            </div>
          </section>

          {/* Create New Playlist */}
          <form
            onSubmit={handleSavePlaylist}
            className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-4 hah-card-shadow-soft"
          >
            <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
              Buat Playlist Kuis Baru (2–20 Soal)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                maxLength={60}
                value={plTitle}
                onChange={(e) => setPlTitle(e.target.value)}
                placeholder="Judul playlist (contoh: Tebak Anime 90an)"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm font-bold"
              />
              <input
                type="text"
                maxLength={140}
                value={plDesc}
                onChange={(e) => setPlDesc(e.target.value)}
                placeholder="Deskripsi singkat (opsional)"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
              <select
                value={plCategory}
                onChange={(e) => setPlCategory(e.target.value as CategoryId)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-semibold"
              >
                {CATS.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <select
                value={plDifficulty}
                onChange={(e) => setPlDifficulty(e.target.value as Difficulty)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-semibold"
              >
                <option value="mudah">Mudah</option>
                <option value="sedang">Sedang</option>
                <option value="sulit">Sulit</option>
              </select>
            </div>

            <div className="space-y-3">
              {plItems.map((it, qIdx) => (
                <div key={qIdx} className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-600 dark:text-slate-300">Soal #{qIdx + 1}</span>
                    {plItems.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setPlItems((prev) => prev.filter((_, i) => i !== qIdx))}
                        className="text-rose-600 hover:underline text-xs font-bold cursor-pointer"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    maxLength={240}
                    value={it.question}
                    onChange={(e) => {
                      const v = e.target.value;
                      setPlItems((prev) => prev.map((row, i) => (i === qIdx ? { ...row, question: v } : row)));
                    }}
                    placeholder="Tulis pertanyaan..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(['A', 'B', 'C', 'D'] as const).map((ltr, oIdx) => (
                      <div key={ltr} className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setPlItems((prev) =>
                              prev.map((row, i) => (i === qIdx ? { ...row, correctIndex: oIdx as 0 | 1 | 2 | 3 } : row))
                            )
                          }
                          className={`w-8 h-8 rounded-lg text-xs font-black border cursor-pointer shrink-0 ${
                            it.correctIndex === oIdx ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-white dark:bg-slate-900 border-slate-300 text-slate-600'
                          }`}
                        >
                          {ltr}
                        </button>
                        <input
                          type="text"
                          maxLength={100}
                          value={it.options[oIdx]}
                          onChange={(e) => {
                            const v = e.target.value;
                            setPlItems((prev) =>
                              prev.map((row, i) => {
                                if (i !== qIdx) return row;
                                const opts = [...row.options] as [string, string, string, string];
                                opts[oIdx] = v;
                                return { ...row, options: opts };
                              })
                            );
                          }}
                          placeholder={`Opsi ${ltr}`}
                          className="flex-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {plError && <p className="text-xs font-bold text-rose-600">{plError}</p>}

            <div className="flex flex-wrap gap-2">
              {plItems.length < 20 && (
                <button
                  type="button"
                  onClick={() =>
                    setPlItems((prev) => [...prev, { question: '', options: ['', '', '', ''], correctIndex: 0 }])
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Tambah Soal
                </button>
              )}
              <button
                type="submit"
                disabled={plBusy}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-yellow-300 text-[#111827] border-2 border-[#111827] font-display font-black text-sm cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" /> Simpan &amp; Buat Kode Share
              </button>
            </div>
          </form>

          {/* Saved Playlists */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-5 space-y-3">
            <h2 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
              Playlist Tersimpan ({playlists.length})
            </h2>
            {playlists.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada playlist. Buat baru atau impor lewat kode 6 karakter!</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {playlists.map((pl) => (
                  <div key={pl.code} className="rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-display font-extrabold text-sm text-slate-900 dark:text-white truncate">{pl.title}</p>
                        <p className="text-[11px] text-slate-500">{pl.questions.length} soal • oleh {pl.authorName}</p>
                      </div>
                      <span className="px-2 py-1 rounded-lg bg-[#111827] text-[#FACC15] font-mono text-xs font-black shrink-0">
                        {pl.code}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(pl.code).catch(() => {});
                          onShowToast?.(`Kode ${pl.code} disalin!`);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-xl bg-blue-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> Salin Kode
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deletePlaylistEverywhere(pl.code, Boolean(user && pl.authorUid === user.uid));
                          setPlaylists(loadLocalPlaylists());
                          onShowToast?.(`Playlist ${pl.code} dihapus.`);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-[11px] font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'submit' && !user && (
        <section className="rounded-3xl bg-blue-50 dark:bg-blue-950/40 border-2 border-[#2563EB] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Masuk dengan akun Google untuk mengirim soal dan memantau status moderasinya.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2563EB] text-white text-sm font-bold px-5 py-2.5 cursor-pointer shrink-0"
          >
            <LogIn className="w-4 h-4" /> Masuk Google
          </button>
        </section>
      )}

      {tab === 'submit' && (<>
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-4 hah-card-shadow-soft"
      >
        <h2 className="font-display font-extrabold text-lg flex items-center gap-2 text-slate-900 dark:text-white">
          <PenLine className="w-5 h-5 text-[#FF5C8A]" /> Tulis Soal Baru
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1 text-xs font-bold">
            <span className="text-slate-600 dark:text-slate-300">Kategori</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryId)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-semibold"
            >
              {CATS.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-xs font-bold">
            <span className="text-slate-600 dark:text-slate-300">Tingkat Kesulitan</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-semibold"
            >
              <option value="mudah">Mudah</option>
              <option value="sedang">Sedang</option>
              <option value="sulit">Sulit</option>
            </select>
          </label>
        </div>

        <label className="block space-y-1 text-xs font-bold">
          <span className="text-slate-600 dark:text-slate-300">Pertanyaan ({question.length}/320)</span>
          <textarea
            rows={3}
            maxLength={320}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Tulis pertanyaan yang jelas, seru, dan faktual..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm font-medium"
          />
        </label>

        <div className="space-y-2">
          <span className="block text-xs font-bold text-slate-600 dark:text-slate-300">
            Pilihan Jawaban (pilih tombol huruf untuk menandai jawaban benar)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(['A', 'B', 'C', 'D'] as const).map((letter, idx) => (
              <div key={letter} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCorrectIndex(idx as 0 | 1 | 2 | 3)}
                  aria-label={`Tandai ${letter} sebagai jawaban benar`}
                  className={`w-10 h-10 rounded-xl font-display font-extrabold text-sm border-2 shrink-0 cursor-pointer ${
                    correctIndex === idx
                      ? 'bg-emerald-600 border-emerald-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {letter}
                </button>
                <input
                  type="text"
                  maxLength={140}
                  value={options[idx]}
                  onChange={(e) => {
                    const next = [...options] as [string, string, string, string];
                    next[idx] = e.target.value;
                    setOptions(next);
                  }}
                  placeholder={`Pilihan ${letter}`}
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
            ))}
          </div>
        </div>

        <label className="block space-y-1 text-xs font-bold">
          <span className="text-slate-600 dark:text-slate-300">Pembahasan / Penjelasan ({explanation.length}/360)</span>
          <textarea
            rows={2}
            maxLength={360}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Jelaskan singkat mengapa jawaban tersebut benar..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm font-medium"
          />
        </label>

        <label className="block space-y-1 text-xs font-bold">
          <span className="text-slate-600 dark:text-slate-300">Rumus Matematika/Sains (Opsional)</span>
          <input
            type="text"
            maxLength={140}
            value={formula}
            onChange={(e) => setFormula(e.target.value)}
            placeholder="Contoh: L = π × r² atau v = s / t"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm font-mono"
          />
        </label>

        {error && <p className="text-xs font-bold text-rose-600">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FF5C8A] text-white font-display font-extrabold text-sm px-6 py-3 border-2 border-[#111827] hah-card-shadow-pink hah-btn-press cursor-pointer disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          {busy ? 'Mengirim...' : 'Kirim ke Moderasi Admin'}
        </button>
      </form>

      {/* My Submissions */}
      {user && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft space-y-3">
          <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
            Riwayat Kirimanmu ({myItems.length})
          </h2>
          {myItems.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Kamu belum pernah mengirim soal komunitas.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {myItems.map((it) => (
                <div key={it.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{it.question}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {CATEGORY_META[it.category]?.shortName || it.category} · {it.difficulty}
                      {it.moderatorNote ? ` · Catatan Admin: ${it.moderatorNote}` : ''}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-extrabold shrink-0 ${
                      it.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : it.status === 'rejected'
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {it.status === 'approved' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : it.status === 'rejected' ? (
                      <XCircle className="w-3.5 h-3.5" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                    {it.status === 'approved' ? 'Disetujui' : it.status === 'rejected' ? 'Ditolak' : 'Menunggu'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
      </>)}
    </div>
  );
};
