import React, { useMemo, useState } from 'react';
import { Bookmark, Eye, EyeOff, Play, Search } from 'lucide-react';
import { CategoryId, Difficulty, Question } from '../types';
import { CATEGORY_META } from '../game/engine';
import { QuestionFormulaHint } from '../components/QuestionFormulaHint';

interface BookmarksPageProps {
  allQuestions: Question[];
  bookmarkedIds: string[];
  onToggleBookmark: (questionId: string) => void;
  onPracticeQuestions: (questions: Question[]) => void;
}

export const BookmarksPage: React.FC<BookmarksPageProps> = ({
  allQuestions,
  bookmarkedIds,
  onToggleBookmark,
  onPracticeQuestions,
}) => {
  const [view, setView] = useState<'all' | 'saved'>('all');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryId | 'semua'>('semua');
  const [difficulty, setDifficulty] = useState<Difficulty | 'semua'>('semua');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const bookmarkSet = useMemo(() => new Set(bookmarkedIds), [bookmarkedIds]);

  const filtered = useMemo(() => {
    const qLower = search.trim().toLowerCase();
    return allQuestions.filter((item) => {
      if (view === 'saved' && !bookmarkSet.has(item.id)) return false;
      if (category !== 'semua' && item.category !== category) return false;
      if (difficulty !== 'semua' && item.difficulty !== difficulty) return false;
      if (qLower) {
        return (
          item.question.toLowerCase().includes(qLower) ||
          item.explanation.toLowerCase().includes(qLower) ||
          item.options.some((o) => o.toLowerCase().includes(qLower))
        );
      }
      return true;
    });
  }, [allQuestions, view, bookmarkSet, category, difficulty, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl md:text-3xl text-slate-900 dark:text-white">
            Bank Soal & Favorit
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Cari dari {allQuestions.length.toLocaleString('id-ID')} soal, simpan favorit, atau langsung latihan santai tanpa timer.
          </p>
        </div>

        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={() => onPracticeQuestions(filtered.slice(0, 20))}
          className="inline-flex items-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-5 py-2.5 hah-card-shadow-yellow cursor-pointer disabled:opacity-50 self-start"
        >
          <Play className="w-4 h-4 fill-current" />
          Latihan ({Math.min(filtered.length, 20)} Soal)
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-4 hah-card-shadow-soft">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setView('all')}
            className={`px-4 py-2 rounded-xl text-xs font-bold border-2 cursor-pointer ${
              view === 'all'
                ? 'bg-[#2563EB] text-white border-slate-900'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            Semua Soal ({allQuestions.length})
          </button>
          <button
            type="button"
            onClick={() => setView('saved')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border-2 cursor-pointer ${
              view === 'saved'
                ? 'bg-[#FF5C8A] text-white border-slate-900'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            Favorit ({bookmarkedIds.length})
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kata kunci soal..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2.5 text-sm"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as CategoryId | 'semua')}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm"
          >
            <option value="semua">Semua Kategori</option>
            {Object.values(CATEGORY_META).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as Difficulty | 'semua')}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm"
          >
            <option value="semua">Semua Kesulitan</option>
            <option value="mudah">Mudah</option>
            <option value="sedang">Sedang</option>
            <option value="sulit">Sulit</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-14 px-6 text-center">
          <Bookmark className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="mt-3 font-display font-bold text-base text-slate-900 dark:text-white">
            {view === 'saved' ? 'Belum ada soal favorit' : 'Tidak ada soal cocok dengan pencarian'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {view === 'saved'
              ? 'Tekan ikon bintang/bookmark saat bermain atau di daftar ini untuk menyimpan soal.'
              : 'Coba ubah kata kunci atau filter kategori.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Menampilkan {Math.min(filtered.length, 40)} dari {filtered.length} soal
          </p>
          {filtered.slice(0, 40).map((item) => {
            const saved = bookmarkSet.has(item.id);
            const revealed = Boolean(revealedIds[item.id]);
            const meta = CATEGORY_META[item.category];
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      {meta.shortName} · {item.difficulty}
                      {item.isTrap ? ' · Jebakan' : ''}
                    </p>
                    <p className="mt-0.5 font-display font-bold text-sm md:text-base text-slate-900 dark:text-white">
                      {item.question}
                    </p>
                    <QuestionFormulaHint question={item} compact className="mt-2" />
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                      }
                      aria-label={revealed ? 'Sembunyikan jawaban' : 'Lihat jawaban'}
                      className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(item.id)}
                      aria-label={saved ? 'Hapus favorit' : 'Simpan favorit'}
                      className={`p-2 rounded-xl cursor-pointer ${
                        saved
                          ? 'text-[#FF5C8A] bg-pink-50 dark:bg-pink-950/60'
                          : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>

                {revealed && (
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 text-xs space-y-1">
                    <p className="font-bold text-emerald-800 dark:text-emerald-300">
                      Jawaban benar: {item.options[item.correctIndex]}
                    </p>
                    <p className="text-slate-700 dark:text-slate-300">{item.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
