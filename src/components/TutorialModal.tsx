import React, { useState } from 'react';
import { Globe, Play, Sparkles, Trophy, X, Zap } from 'lucide-react';

interface TutorialModalProps {
  open: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    Icon: Zap,
    color: 'bg-[#2563EB] text-white',
    title: 'Pilih Mode & 14.600+ Soal',
    body: 'Main Solo santai, Speed Quiz super cepat, Mode Jebakan penuh plot twist, atau pilih kategori spesifik dengan opsi tanpa timer untuk latihan.',
  },
  {
    Icon: Globe,
    color: 'bg-[#0891B2] text-white',
    title: 'World Challenge (195 Negara)',
    body: 'Tebak bendera dan ibu kota seluruh negara di dunia! Filter per benua, atur kesulitan, dan kumpulkan fakta unik tiap negara.',
  },
  {
    Icon: Sparkles,
    color: 'bg-[#A855F7] text-white',
    title: 'Power-Up & Combo Skor',
    body: 'Pakai 50/50, Freeze +5d, dan 2x Poin (1x per sesi). Jaga combo 3x dan 5x buat bonus poin besar serta naik level cepat.',
  },
  {
    Icon: Trophy,
    color: 'bg-[#FACC15] text-[#111827]',
    title: 'Main Offline & Mabar Online',
    body: 'Solo & World Challenge jalan 100% offline. Saat online, tantang teman di Duel 1 VS 1, Room Party, dan papan peringkat global!',
  },
];

export const TutorialModal: React.FC<TutorialModalProps> = ({ open, onClose }) => {
  const [step, setStep] = useState(0);
  if (!open) return null;

  const current = STEPS[step];
  const Icon = current.Icon;
  const isLast = step === STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Panduan cepat HAH?!"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup tutorial"
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className={`w-14 h-14 rounded-2xl border-2 border-slate-900 flex items-center justify-center ${current.color}`}>
          <Icon className="w-7 h-7" />
        </div>

        <p className="mt-4 text-xs font-bold text-slate-400 uppercase tracking-wider">
          Langkah {step + 1} / {STEPS.length}
        </p>
        <h2 className="mt-1 font-display font-extrabold text-xl text-slate-900 dark:text-white">
          {current.title}
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {current.body}
        </p>

        <div className="mt-5 flex items-center gap-1.5">
          {STEPS.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Ke langkah ${idx + 1}`}
              onClick={() => setStep(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === step ? 'w-7 bg-[#2563EB] dark:bg-[#FACC15]' : 'w-2 bg-slate-200 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white px-3 py-2 cursor-pointer"
          >
            Lewati
          </button>
          <button
            type="button"
            onClick={() => {
              if (isLast) onClose();
              else setStep((s) => s + 1);
            }}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-5 py-2.5 hah-card-shadow-yellow cursor-pointer"
          >
            {isLast ? (
              <>
                <Play className="w-4 h-4 fill-current" />
                Siap Main!
              </>
            ) : (
              'Lanjut'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
