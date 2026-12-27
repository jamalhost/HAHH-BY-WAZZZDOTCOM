import React, { useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { ArrowLeft, CheckCircle2, Clock, LogIn, PenLine, Send, XCircle } from 'lucide-react';
import { CategoryId, Difficulty } from '../types';
import { CATEGORY_META } from '../game/engine';
import { validateCommunityQuestion } from '../game/upgradeStore';
import {
  CommunityQuestionDoc,
  fetchMyCommunityQuestions,
  submitCommunityQuestion,
} from '../lib/communityQuestionService';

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

      {!user && (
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
    </div>
  );
};
