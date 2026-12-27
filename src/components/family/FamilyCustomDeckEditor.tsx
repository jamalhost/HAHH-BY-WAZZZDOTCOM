import React, { useState } from 'react';
import { Plus, Trash2, BookOpen, Check } from 'lucide-react';
import {
  FamilyCustomQuestion,
  MAX_CUSTOM_QUESTIONS_PER_ROOM,
  sanitizeCustomQuestion,
} from '../../game/familyExtras';

interface FamilyCustomDeckEditorProps {
  questions: FamilyCustomQuestion[];
  onChange: (next: FamilyCustomQuestion[]) => void;
  customOnly: boolean;
  onCustomOnlyChange: (val: boolean) => void;
}

export const FamilyCustomDeckEditor: React.FC<FamilyCustomDeckEditorProps> = ({
  questions,
  onChange,
  customOnly,
  onCustomOnlyChange,
}) => {
  const [open, setOpen] = useState(false);
  const [draftQ, setDraftQ] = useState('');
  const [opts, setOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [answerIndex, setAnswerIndex] = useState<0 | 1 | 2 | 3>(0);
  const [category, setCategory] = useState('Keluarga');
  const [error, setError] = useState('');

  const handleAdd = () => {
    setError('');
    if (questions.length >= MAX_CUSTOM_QUESTIONS_PER_ROOM) {
      setError(`Maksimal ${MAX_CUSTOM_QUESTIONS_PER_ROOM} soal custom per room.`);
      return;
    }
    const clean = sanitizeCustomQuestion(
      {
        question: draftQ,
        options: opts,
        answerIndex,
        category,
      },
      questions.length
    );
    if (!clean) {
      setError('Isi pertanyaan dan ke-4 opsi jawaban dengan lengkap.');
      return;
    }
    onChange([...questions, clean]);
    setDraftQ('');
    setOpts(['', '', '', '']);
    setAnswerIndex(0);
  };

  const handleDelete = (id: string) => {
    onChange(questions.filter((q) => q.id !== id));
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 text-left text-sm font-extrabold text-slate-900 dark:text-white cursor-pointer"
        >
          <BookOpen className="h-4 w-4 text-[#FF5C8A]" />
          Soal Buatan Keluarga ({questions.length}/{MAX_CUSTOM_QUESTIONS_PER_ROOM})
          <span className="rounded-full bg-slate-200 dark:bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-300">
            {open ? 'Tutup' : 'Kelola'}
          </span>
        </button>

        {questions.length > 0 && (
          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={customOnly}
              onChange={(e) => onCustomOnlyChange(e.target.checked)}
              disabled={questions.length < 3}
              className="h-4 w-4 accent-[#FF5C8A]"
            />
            Hanya soal custom {questions.length < 3 ? '(min 3)' : ''}
          </label>
        )}
      </div>

      {open && (
        <div className="mt-4 space-y-3 border-t border-slate-200 dark:border-slate-700 pt-4">
          <div className="grid gap-2 sm:grid-cols-4">
            <input
              type="text"
              value={draftQ}
              onChange={(e) => setDraftQ(e.target.value)}
              placeholder="Contoh: Makanan favorit Ibu?"
              maxLength={160}
              className="rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950/70 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-[#FF5C8A] focus:outline-none sm:col-span-3"
            />
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Kategori"
              maxLength={32}
              className="rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950/70 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-[#FF5C8A] focus:outline-none"
            />
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {([0, 1, 2, 3] as const).map((i) => (
              <div key={i} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAnswerIndex(i)}
                  title="Tandai sebagai jawaban benar"
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-xs font-black transition cursor-pointer ${
                    answerIndex === i
                      ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                      : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950/70 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                  }`}
                >
                  {answerIndex === i ? <Check className="h-4 w-4" /> : String.fromCharCode(65 + i)}
                </button>
                <input
                  type="text"
                  value={opts[i]}
                  onChange={(e) => {
                    const next = [...opts] as [string, string, string, string];
                    next[i] = e.target.value;
                    setOpts(next);
                  }}
                  placeholder={`Opsi ${String.fromCharCode(65 + i)}`}
                  maxLength={60}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950/70 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:border-[#FF5C8A] focus:outline-none"
                />
              </div>
            ))}
          </div>

          {error && <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{error}</p>}

          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 px-4 py-2 text-xs font-extrabold text-white transition hover:opacity-95 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Tambah Soal ke Deck
          </button>

          {questions.length > 0 && (
            <ul className="max-h-52 space-y-2 overflow-y-auto pt-2">
              {questions.map((q, idx) => (
                <li
                  key={q.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/50 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 dark:text-white">
                      {idx + 1}. {q.question}
                    </p>
                    <p className="mt-0.5 text-emerald-700 dark:text-emerald-300 font-semibold">
                      Jawaban: {String.fromCharCode(65 + q.answerIndex)} — {q.options[q.answerIndex]}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(q.id)}
                    className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300 cursor-pointer"
                    aria-label="Hapus soal"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
