import React from 'react';
import { Award, Medal, Trophy } from 'lucide-react';
import { TournamentMedal } from '../game/featuresStore';

interface TournamentMedalsShelfProps {
  medals?: TournamentMedal[] | null;
  compact?: boolean;
}

const RANK_STYLE: Record<1 | 2 | 3, { label: string; bg: string; iconCls: string }> = {
  1: { label: 'Emas #1', bg: 'bg-gradient-to-br from-amber-100 to-yellow-200 border-amber-400 text-amber-950', iconCls: 'text-amber-600' },
  2: { label: 'Perak #2', bg: 'bg-gradient-to-br from-slate-100 to-slate-200 border-slate-400 text-slate-900', iconCls: 'text-slate-600' },
  3: { label: 'Perunggu #3', bg: 'bg-gradient-to-br from-orange-100 to-amber-200 border-orange-400 text-orange-950', iconCls: 'text-orange-700' },
};

export const TournamentMedalsShelf: React.FC<TournamentMedalsShelfProps> = ({
  medals = [],
  compact = false,
}) => {
  const list = Array.isArray(medals) ? medals : [];
  if (list.length === 0) {
    if (compact) return null;
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center">
        <Award className="w-6 h-6 text-slate-400 mx-auto mb-1" />
        <p className="text-xs font-bold text-slate-600">Belum ada medali turnamen.</p>
        <p className="text-[11px] text-slate-500">Ikuti Turnamen Mini di menu Turnamen untuk meraih medali permanen!</p>
      </div>
    );
  }

  const shown = compact ? list.slice(0, 4) : list;

  return (
    <div className={compact ? 'flex flex-wrap gap-1.5' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5'}>
      {shown.map((m) => {
        const st = RANK_STYLE[m.rank] || RANK_STYLE[3];
        const Icon = m.rank === 1 ? Trophy : m.rank === 2 ? Medal : Award;
        if (compact) {
          return (
            <span
              key={m.id}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-black ${st.bg}`}
              title={`${st.label} — ${m.tournamentName}`}
            >
              <Icon className={`w-3 h-3 ${st.iconCls}`} />
              {m.tournamentName}
            </span>
          );
        }
        return (
          <div
            key={m.id}
            className={`rounded-2xl border p-3 flex items-center gap-3 shadow-sm ${st.bg}`}
          >
            <div className="w-10 h-10 rounded-xl bg-white/80 flex items-center justify-center shrink-0">
              <Icon className={`w-5 h-5 ${st.iconCls}`} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-wider opacity-80">{st.label}</p>
              <p className="font-display font-extrabold text-sm truncate">{m.tournamentName}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
