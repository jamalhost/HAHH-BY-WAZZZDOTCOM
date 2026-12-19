import React, { useState } from 'react';
import { BookOpen, CheckCircle2, HelpCircle, MessageSquareWarning, Send } from 'lucide-react';
import { submitQuestionReport } from '../lib/firestoreService';

interface HelpFeedbackPageProps {
  isSignedIn: boolean;
  onRequestSignIn: () => void;
  onOpenTutorial: () => void;
}

const FAQS = [
  {
    q: 'Apakah HAH?! bisa dimainkan tanpa akun atau offline?',
    a: 'Ya! Mode Solo, World Challenge (195 negara + bendera SVG lokal), Speed Quiz, Mix Quiz, Survival, dan Latihan berjalan 100% offline tanpa login. Login Google diperlukan untuk Leaderboard Global, Teman, dan Multiplayer.',
  },
  {
    q: 'Bagaimana perhitungan skor dan bonus?',
    a: 'Jawaban benar: +100 poin. Bonus kecepatan: hingga +50 poin (jika timer aktif). Combo 3x: +50 bonus poin. Combo 5x (dan kelipatannya): +100 bonus poin. Power-up 2x Poin menggandakan poin dasar + kecepatan.',
  },
  {
    q: 'Apa fungsi 3 power-up selama bermain?',
    a: '50/50 menghapus 2 pilihan salah, Freeze +5d membekukan waktu 5 detik, dan 2x Poin menggandakan poin pada satu jawaban benar. Masing-masing bisa dipakai 1x per sesi permainan.',
  },
  {
    q: 'Bagaimana cara bermain 1 VS 1 Duel atau Room Party?',
    a: 'Masuk lewat akun Google, buka menu Mode -> Multiplayer Real-Time. Buat room baru lalu bagikan kode 6 karakter atau tautan undangan ke temanmu.',
  },
];

export const HelpFeedbackPage: React.FC<HelpFeedbackPageProps> = ({
  isSignedIn,
  onRequestSignIn,
  onOpenTutorial,
}) => {
  const [reason, setReason] = useState<'jawaban_salah' | 'typo' | 'kurang_jelas' | 'lainnya'>('lainnya');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) {
      setError('Silakan masuk dengan Google terlebih dahulu agar feedback tercatat aman.');
      return;
    }
    if (!details.trim()) {
      setError('Tuliskan pesan atau laporan masalah terlebih dahulu.');
      return;
    }
    setSending(true);
    setError('');
    try {
      await submitQuestionReport({
        questionId: subject.trim() ? `fb-${subject.trim().slice(0, 40).replace(/[^a-zA-Z0-9_-]/g, '-')}` : 'feedback-umum',
        questionPreview: subject.trim() || 'Feedback & Laporan Aplikasi',
        reason,
        details: details.trim(),
      });
      setSent(true);
      setSubject('');
      setDetails('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim laporan.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl md:text-3xl text-slate-900 dark:text-white">
            Bantuan & Feedback
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Panduan bermain, tanya jawab singkat, dan form laporan bug atau saran fitur.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenTutorial}
          className="inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] text-white font-bold text-xs px-4 py-2.5 border-2 border-slate-900 cursor-pointer"
        >
          <BookOpen className="w-4 h-4" />
          Buka Tutorial Singkat
        </button>
      </div>

      {/* FAQ */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800 hah-card-shadow-soft">
        {FAQS.map((item, idx) => (
          <div key={idx} className="p-5">
            <h2 className="font-display font-bold text-sm md:text-base text-slate-900 dark:text-white flex items-start gap-2">
              <HelpCircle className="w-4 h-4 text-[#2563EB] dark:text-[#FACC15] shrink-0 mt-1" />
              {item.q}
            </h2>
            <p className="mt-1.5 pl-6 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {item.a}
            </p>
          </div>
        ))}
      </section>

      {/* Feedback Form */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft">
        <div className="flex items-center gap-2 mb-4">
          <MessageSquareWarning className="w-5 h-5 text-[#FF5C8A]" />
          <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
            Kirim Feedback / Laporkan Masalah
          </h2>
        </div>

        {sent && (
          <div className="mb-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 p-3.5 text-sm font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Terima kasih! Laporanmu sudah dikirim ke tim admin.
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 p-3.5 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
            <span>{error}</span>
            {!isSignedIn && (
              <button type="button" onClick={onRequestSignIn} className="underline font-bold cursor-pointer shrink-0">
                Masuk Google
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Jenis Laporan</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as typeof reason)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm"
              >
                <option value="lainnya">Saran / Bug Aplikasi</option>
                <option value="jawaban_salah">Soal Salah</option>
                <option value="typo">Typo / Ejaan</option>
                <option value="kurang_jelas">Soal Ambigu</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Topik / ID Soal (opsional)</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Mis. World Challenge / log-01"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Detail Pesan</label>
            <textarea
              rows={3}
              required
              maxLength={400}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Ceritakan masalah yang kamu temui atau ide fitur keren..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] font-display font-extrabold text-sm px-6 py-3 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {sending ? 'Mengirim...' : 'Kirim Laporan'}
          </button>
        </form>
      </section>
    </div>
  );
};
