import React from 'react';
import { BarChart3, Target, Zap } from 'lucide-react';
import { CategoryId, PlayerHistoryEntry } from '../types';
import { CATEGORY_META } from '../game/engine';
import { buildWeeklyAccuracySeries } from '../game/featuresStore';

interface WeeklyStatsChartProps {
  history: PlayerHistoryEntry[];
  categoryStats?: Partial<Record<CategoryId, { answered: number; correct: number }>>;
  onQuickDrill: (categoryId: CategoryId) => void;
}

export const WeeklyStatsChart: React.FC<WeeklyStatsChartProps> = ({
  history,
  categoryStats = {},
  onQuickDrill,
}) => {
  const series = buildWeeklyAccuracySeries(history);
  const totalGames = series.reduce((s, d) => s + d.games, 0);
  const avgAccuracy = (() => {
    const active = series.filter((d) => d.answered > 0);
    if (active.length === 0) return 0;
    return Math.round(active.reduce((s, d) => s + d.accuracy, 0) / active.length);
  })();

  const rankedCats = Object.values(CATEGORY_META)
    .filter((cat) => cat.id !== 'random')
    .map((cat) => {
      const st = categoryStats[cat.id as CategoryId];
      const answered = st?.answered || 0;
      const correct = st?.correct || 0;
      const pct = answered > 0 ? Math.round((correct / answered) * 100) : null;
      return { cat, answered, correct, pct };
    })
    .filter((c) => c.answered > 0 && c.pct !== null)
    .sort((a, b) => (a.pct ?? 0) - (b.pct ?? 0));

  const weakest = rankedCats[0] || null;
  const strongest = rankedCats.length > 0 ? rankedCats[rankedCats.length - 1] : null;
  const drillCategory: CategoryId = weakest?.cat.id || 'umum';

  return (
    <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-extrabold text-[#111827] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            Statistik Akurasi 7 Hari Terakhir
          </h3>
          <p className="text-xs text-slate-600">
            {totalGames} sesi bermain • Rata-rata akurasi {avgAccuracy}%
          </p>
        </div>

        <button
          type="button"
          onClick={() => onQuickDrill(drillCategory)}
          className="px-4 py-2.5 rounded-2xl bg-[#FACC15] hover:bg-yellow-300 text-[#111827] font-display font-black text-xs shadow flex items-center gap-1.5 cursor-pointer"
        >
          <Zap className="w-4 h-4" />
          Latihan Kilat (5 Soal)
        </button>
      </div>

      {/* SVG 7-day bar chart */}
      <div className="w-full rounded-2xl bg-slate-50 border border-slate-200 p-3">
        <svg viewBox="0 0 420 140" className="w-full h-36" role="img" aria-label="Grafik akurasi 7 hari">
          {[0, 50, 100].map((v) => {
            const y = 110 - (v / 100) * 86;
            return (
              <g key={v}>
                <line x1="28" y1={y} x2="408" y2={y} stroke="#CBD5E1" strokeDasharray="3 3" strokeWidth="1" />
                <text x="22" y={y + 3} textAnchor="end" fontSize="9" fill="#64748B" fontWeight="700">
                  {v}%
                </text>
              </g>
            );
          })}
          {series.map((d, i) => {
            const barW = 34;
            const gap = (376 - barW * 7) / 6;
            const x = 32 + i * (barW + gap);
            const h = d.answered > 0 ? Math.max(8, (d.accuracy / 100) * 86) : 4;
            const y = 110 - h;
            const fill =
              d.answered === 0
                ? '#CBD5E1'
                : d.accuracy >= 80
                  ? '#10B981'
                  : d.accuracy >= 50
                    ? '#F59E0B'
                    : '#F43F5E';
            return (
              <g key={d.dateKey}>
                <rect x={x} y={y} width={barW} height={h} rx="6" fill={fill} />
                <text x={x + barW / 2} y={y - 4} textAnchor="middle" fontSize="9" fill="#0F172A" fontWeight="800">
                  {d.answered > 0 ? `${d.accuracy}%` : '-'}
                </text>
                <text x={x + barW / 2} y="128" textAnchor="middle" fontSize="9.5" fill="#475569" fontWeight="700">
                  {d.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Strengths & Weaknesses */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5">
          <div className="flex items-center gap-1.5 text-rose-700 text-xs font-black mb-1">
            <Target className="w-4 h-4" /> Rekomendasi Fokus Latihan
          </div>
          {weakest ? (
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-display font-extrabold text-sm text-[#111827]">{weakest.cat.name}</p>
                <p className="text-[11px] text-rose-700 font-semibold">
                  Akurasi {weakest.pct}% ({weakest.correct}/{weakest.answered})
                </p>
              </div>
              <button
                type="button"
                onClick={() => onQuickDrill(weakest.cat.id)}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black cursor-pointer"
              >
                Latih
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-600">Mainkan beberapa kuis agar rekomendasi otomatis muncul.</p>
          )}
        </div>

        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5">
          <div className="text-emerald-700 text-xs font-black mb-1">🏆 Kategori Terkuat</div>
          {strongest ? (
            <div>
              <p className="font-display font-extrabold text-sm text-[#111827]">{strongest.cat.name}</p>
              <p className="text-[11px] text-emerald-700 font-semibold">
                Akurasi {strongest.pct}% ({strongest.correct}/{strongest.answered})
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-600">Belum ada data kategori cukup.</p>
          )}
        </div>
      </div>

      {/* Category mini bars */}
      {rankedCats.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-black text-slate-700 uppercase tracking-wider">Rincian per Kategori</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {rankedCats.slice(0, 8).map((c) => (
              <div key={c.cat.id} className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span className="text-[#111827]">{c.cat.name}</span>
                  <span className="text-slate-600">{c.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      (c.pct ?? 0) >= 80 ? 'bg-emerald-500' : (c.pct ?? 0) >= 50 ? 'bg-amber-400' : 'bg-rose-500'
                    }`}
                    style={{ width: `${c.pct ?? 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
