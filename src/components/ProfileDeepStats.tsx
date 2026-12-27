import React, { useMemo } from 'react';
import { BarChart3, Clock, Target } from 'lucide-react';
import { CategoryId, PlayerProgress } from '../types';
import { CATEGORY_META } from '../game/engine';
import { computeCategoryAccuracyStats, loadSmartReview } from '../game/upgradeStore';

interface ProfileDeepStatsProps {
  progress: PlayerProgress;
  onOpenSmartReview?: () => void;
}

export const ProfileDeepStats: React.FC<ProfileDeepStatsProps> = ({
  progress,
  onOpenSmartReview,
}) => {
  const { rows, fastestSec, dueCount } = useMemo(() => {
    const rev = loadSmartReview();
    const computed = computeCategoryAccuracyStats(rev, progress);
    const fastest = computed.reduce<number | null>((best, r) => {
      if (r.fastestSec === null) return best;
      return best === null ? r.fastestSec : Math.min(best, r.fastestSec);
    }, null);
    return {
      rows: computed,
      fastestSec: fastest,
      dueCount: Object.keys(rev.records).length,
    };
  }, [progress]);

  const strongest = rows[0] || null;
  const weakest = rows.length > 1 ? rows[rows.length - 1] : null;

  return (
    <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-5 hah-card-shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[#2563EB] dark:text-[#60A5FA]" />
          <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
            Statistik Mendalam per Kategori
          </h2>
        </div>
        {onOpenSmartReview && (
          <button
            type="button"
            onClick={onOpenSmartReview}
            className="rounded-xl bg-[#A855F7] text-white text-xs font-bold px-3.5 py-2 cursor-pointer"
          >
            Latihan Cerdas ({dueCount})
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3.5">
          <p className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5" /> Kategori Terkuat
          </p>
          <p className="mt-1 font-display font-extrabold text-base text-slate-900 dark:text-white">
            {strongest ? `${CATEGORY_META[strongest.category as CategoryId]?.shortName || strongest.category} (${strongest.accuracy}%)` : '-'}
          </p>
        </div>

        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3.5">
          <p className="font-semibold text-rose-700 dark:text-rose-300">Perlu Ditingkatkan</p>
          <p className="mt-1 font-display font-extrabold text-base text-slate-900 dark:text-white">
            {weakest ? `${CATEGORY_META[weakest.category as CategoryId]?.shortName || weakest.category} (${weakest.accuracy}%)` : '-'}
          </p>
        </div>

        <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-3.5">
          <p className="font-semibold text-[#2563EB] dark:text-[#60A5FA] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> Rekor Jawab Tercepat
          </p>
          <p className="mt-1 font-display font-extrabold text-base text-slate-900 dark:text-white tabular-nums">
            {fastestSec !== null ? `${fastestSec} detik` : '-'}
          </p>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Mainkan kuis untuk menampilkan grafik batang akurasi per kategori di sini.
        </p>
      ) : (
        <div className="space-y-2.5">
          {rows.slice(0, 8).map((r) => (
            <div key={r.category} className="space-y-1">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-700 dark:text-slate-200">
                  {CATEGORY_META[r.category as CategoryId]?.name || r.category}
                </span>
                <span className="tabular-nums text-slate-600 dark:text-slate-300">
                  {r.accuracy}% ({r.correct}/{r.answered})
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  style={{ width: `${r.accuracy}%` }}
                  className={`h-full rounded-full transition-all ${
                    r.accuracy >= 80 ? 'bg-emerald-500' : r.accuracy >= 55 ? 'bg-[#2563EB]' : 'bg-rose-500'
                  }`}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
