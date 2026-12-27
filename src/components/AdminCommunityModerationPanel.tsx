import React, { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import {
  CommunityQuestionDoc,
  CommunityQuestionStatus,
  fetchCommunityQuestionsAdmin,
  reviewCommunityQuestionAdmin,
} from '../lib/communityQuestionService';
import { CATEGORY_META } from '../game/engine';

interface AdminCommunityModerationPanelProps {
  adminUid: string;
  onApprovedRefresh?: () => void;
}

export const AdminCommunityModerationPanel: React.FC<AdminCommunityModerationPanelProps> = ({
  adminUid,
  onApprovedRefresh,
}) => {
  const [filter, setFilter] = useState<CommunityQuestionStatus | 'all'>('pending');
  const [items, setItems] = useState<CommunityQuestionDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');

  const load = async (target = filter) => {
    setLoading(true);
    try {
      setItems(await fetchCommunityQuestionsAdmin(target));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filter);
  }, [filter]);

  const handleReview = async (item: CommunityQuestionDoc, decision: 'approved' | 'rejected') => {
    setNotice('');
    try {
      await reviewCommunityQuestionAdmin({
        item,
        decision,
        moderatorNote: notes[item.id] || '',
        adminUid,
      });
      setNotice(
        decision === 'approved'
          ? `Soal "${item.question.slice(0, 32)}…" disetujui & ditambahkan ke bank soal aktif!`
          : `Soal "${item.question.slice(0, 32)}…" ditolak.`
      );
      if (decision === 'approved') onApprovedRefresh?.();
      load(filter);
    } catch {
      setNotice('Gagal memproses moderasi soal komunitas.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-xl text-slate-900 dark:text-white">
            Moderasi Soal Komunitas
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tinjau kiriman soal dari pemain sebelum masuk ke bank soal global.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['pending', 'approved', 'rejected', 'all'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                filter === st
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {st === 'pending' ? 'Menunggu' : st === 'approved' ? 'Disetujui' : st === 'rejected' ? 'Ditolak' : 'Semua'}
            </button>
          ))}
          <button
            type="button"
            onClick={() => load(filter)}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 cursor-pointer"
            aria-label="Muat ulang"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-400 px-4 py-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-200">
          {notice}
        </div>
      )}

      {items.length === 0 ? (
        <p className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-6 text-center text-sm text-slate-500">
          Tidak ada soal pada filter ini.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((it) => (
            <article
              key={it.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold text-[#2563EB] dark:text-[#60A5FA]">
                    Oleh {it.authorName} · {CATEGORY_META[it.category]?.shortName || it.category} · {it.difficulty}
                  </p>
                  <h3 className="font-display font-bold text-base text-slate-900 dark:text-white mt-0.5">
                    {it.question}
                  </h3>
                </div>
                <span className="text-xs font-extrabold uppercase px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  {it.status}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                {it.options.map((opt, idx) => (
                  <p
                    key={opt + idx}
                    className={`rounded-lg px-2.5 py-1.5 ${
                      idx === it.correctIndex
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 font-bold'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {['A', 'B', 'C', 'D'][idx]}. {opt}
                  </p>
                ))}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                <strong>Pembahasan:</strong> {it.explanation}
                {it.formula ? ` · Rumus: ${it.formula}` : ''}
              </p>

              {it.status === 'pending' && (
                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <input
                    type="text"
                    maxLength={200}
                    value={notes[it.id] || ''}
                    onChange={(e) => setNotes((p) => ({ ...p, [it.id]: e.target.value }))}
                    placeholder="Catatan moderator (opsional)"
                    className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleReview(it, 'approved')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold px-4 py-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Setujui
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReview(it, 'rejected')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold px-4 py-2 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" /> Tolak
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
