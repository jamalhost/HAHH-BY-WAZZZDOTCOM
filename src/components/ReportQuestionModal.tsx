import React, { useState } from 'react';
import { Flag, X } from 'lucide-react';
import { Question } from '../types';
import { submitQuestionReport } from '../lib/firestoreService';

interface ReportQuestionModalProps {
  question: Question | null;
  onClose: () => void;
  isSignedIn: boolean;
  onRequestSignIn: () => void;
}

export const ReportQuestionModal: React.FC<ReportQuestionModalProps> = ({
  question,
  onClose,
  isSignedIn,
  onRequestSignIn,
}) => {
  const [reason, setReason] = useState<'jawaban_salah' | 'typo' | 'kurang_jelas' | 'lainnya'>('jawaban_salah');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  if (!question) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!details.trim()) {
      setError('Tuliskan penjelasan singkat supaya admin mudah mengecek.');
      return;
    }
    setSubmitting(true);
    try {
      await submitQuestionReport({
        questionId: question.id,
        questionPreview: question.question,
        reason,
        details,
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim laporan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Laporkan soal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
    >
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Flag className="w-5 h-5 text-[#FF5C8A]" />
            <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              Laporkan Soal
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog laporan"
            className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-xl p-3 line-clamp-2">
          “{question.question}”
        </p>

        {!isSignedIn ? (
          <div className="mt-5 space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Masuk dengan akun Google untuk mengirim laporan soal ke tim moderasi.
            </p>
            <button
              type="button"
              onClick={onRequestSignIn}
              className="w-full rounded-2xl bg-[#2563EB] text-white font-bold text-sm py-3 border-2 border-slate-900 hah-card-shadow-dark cursor-pointer"
            >
              Masuk dengan Google
            </button>
          </div>
        ) : done ? (
          <div className="mt-5 space-y-4 text-center">
            <p className="font-display font-bold text-emerald-700 dark:text-emerald-400">
              Laporan berhasil dikirim!
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Makasih sudah bantu bikin soal HAH?! makin akurat.
            </p>
            <button
              type="button"
              onClick={() => {
                setDone(false);
                setDetails('');
                onClose();
              }}
              className="w-full rounded-2xl bg-slate-900 dark:bg-[#FACC15] text-white dark:text-slate-900 font-bold text-sm py-3 cursor-pointer"
            >
              Kembali ke Permainan
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label htmlFor="report-reason" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Alasan laporan
              </label>
              <select
                id="report-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value as typeof reason)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              >
                <option value="jawaban_salah">Jawaban kurang tepat</option>
                <option value="typo">Ada typo / salah ketik</option>
                <option value="kurang_jelas">Kalimat membingungkan</option>
                <option value="lainnya">Lainnya</option>
              </select>
            </div>

            <div>
              <label htmlFor="report-details" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Catatan singkat
              </label>
              <textarea
                id="report-details"
                rows={3}
                maxLength={400}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Contoh: Seharusnya jawabannya B karena..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white resize-none"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-[#FF5C8A] text-white font-bold text-sm py-3 border-2 border-slate-900 hah-card-shadow-dark disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Mengirim...' : 'Kirim Laporan'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
