import React, { useMemo } from 'react';
import { ArrowLeft, Brain, CheckCircle2, Play, RotateCcw, Target } from 'lucide-react';
import { CategoryId, PlayerHistoryEntry, Question } from '../types';
import {
  computeCategoryAccuracyStats,
  getDueReviewQuestionIds,
  SmartReviewState,
} from '../game/upgradeStore';
import { CATEGORY_META } from '../game/engine';
import { WeeklyStatsChart } from '../components/WeeklyStatsChart';

interface SmartReviewPageProps {
  allQuestions: Question[];
  reviewState: SmartReviewState;
  history?: PlayerHistoryEntry[];
  onStartReviewSession: (questions: Question[]) => void;
  onStartCategoryPractice: (category: CategoryId) => void;
  onBack: () => void;
}

export const SmartReviewPage: React.FC<SmartReviewPageProps> = ({
  allQuestions,
  reviewState,
  history = [],
  onStartReviewSession,
  onStartCategoryPractice,
  onBack,
}) => {
  const qById = useMemo(() => new Map(allQuestions.map((q) => [q.id, q])), [allQuestions]);

  const dueItems = useMemo(() => {
    const ids = getDueReviewQuestionIds(reviewState, 30);
    return ids
      .map((id) => ({ rec: reviewState.records[id], q: qById.get(id) }))
      .filter((x): x is { rec: SmartReviewState['records'][string]; q: Question } => Boolean(x.q && x.rec));
  }, [reviewState, qById]);

  const weakCategories = useMemo(() => {
    return computeCategoryAccuracyStats(reviewState)
      .slice()
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 6);
  }, [reviewState]);

  return (
    <div className="space-y-6">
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
            Latihan Cerdas (Review Salah)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Soal yang pernah salah otomatis dikumpulkan di sini. Jawab benar 2× beruntun untuk menguasainya!
          </p>
        </div>
      </div>

      {/* Hero Action Card */}
      <section className="rounded-3xl bg-[#111827] text-white border-2 border-[#111827] p-6 md:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 hah-card-shadow-dark">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#A855F7] text-white flex items-center justify-center shrink-0">
            <Brain className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#FACC15]">
              Antrian Review Spaced Repetition
            </p>
            <h2 className="mt-0.5 font-display font-extrabold text-2xl tabular-nums">
              {dueItems.length} Soal Perlu Diulang
            </h2>
            <p className="mt-1 text-sm text-slate-300 max-w-lg">
              {dueItems.length > 0
                ? 'Mulai sesi ulangan cepat tanpa tekanan waktu untuk memperbaiki akurasimu.'
                : 'Belum ada soal salah yang menumpuk! Mainkan kuis apa saja untuk mulai melacak progres belajarmu.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={dueItems.length === 0}
          onClick={() => onStartReviewSession(dueItems.slice(0, 15).map((d) => d.q))}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-6 py-3.5 border-2 border-[#111827] hah-card-shadow-yellow hah-btn-press cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
        >
          <Play className="w-4 h-4 fill-current" />
          Ulangi {Math.min(15, dueItems.length)} Soal Sekarang
        </button>
      </section>

      {/* Weekly Visual Stats & Quick Drill */}
      <WeeklyStatsChart
        history={history}
        categoryStats={reviewState.categoryStats}
        onQuickDrill={(categoryId) => onStartCategoryPractice(categoryId)}
      />

      {/* Weak Categories */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft">
        <div className="flex items-center gap-2 mb-4">
          <Target className="w-5 h-5 text-[#FF5C8A]" />
          <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
            Fokus Kategori Terlemah
          </h2>
        </div>

        {weakCategories.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Data akurasi per kategori akan muncul otomatis setelah kamu menyelesaikan minimal 1 ronde kuis.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {weakCategories.map((row) => {
              const meta = CATEGORY_META[row.category as CategoryId];
              return (
                <div
                  key={row.category}
                  className="rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-slate-900 dark:text-white">
                      {meta?.name || row.category}
                    </span>
                    <span className={`text-xs font-extrabold tabular-nums ${row.accuracy < 60 ? 'text-rose-600' : row.accuracy < 80 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {row.accuracy}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      style={{ width: `${row.accuracy}%` }}
                      className={`h-full rounded-full ${row.accuracy < 60 ? 'bg-rose-500' : row.accuracy < 80 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{row.correct}/{row.answered} benar</span>
                    <button
                      type="button"
                      onClick={() => onStartCategoryPractice(row.category as CategoryId)}
                      className="font-bold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      Latih →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Queue List */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft">
        <div className="flex items-center gap-2 mb-4">
          <RotateCcw className="w-5 h-5 text-[#2563EB]" />
          <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
            Daftar Soal Salah ({dueItems.length})
          </h2>
        </div>
        {dueItems.length === 0 ? (
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-6 text-center text-sm font-semibold text-emerald-800 dark:text-emerald-300 flex flex-col items-center gap-2">
            <CheckCircle2 className="w-7 h-7" />
            Mantap! Tidak ada tunggakan soal salah saat ini.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {dueItems.slice(0, 15).map(({ rec, q }) => (
              <div key={q.id} className="py-3.5 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{q.question}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Kategori: {CATEGORY_META[q.category]?.shortName || q.category} · Salah {rec.missCount}× · Streak benar: {rec.streakCorrect}/2
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
