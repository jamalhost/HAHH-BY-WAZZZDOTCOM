import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Compass, Loader2, MapPin, Play, RotateCcw, Search, Users, XCircle } from 'lucide-react';
import {
  buildNusantaraQuestions,
  INDONESIA_PROVINCES,
  NUSANTARA_REGIONS,
  NusantaraQuestion,
  NusantaraQuizKind,
  NusantaraRegion,
} from '../data/atlasNusantara';
import { createFamilyRoom } from '../lib/familyService';
import type { FamilyCustomQuestion } from '../types/family';

interface AtlasNusantaraPageProps {
  onBack: () => void;
  onAwardCoins?: (coins: number, label: string) => void;
  hostName?: string;
  onOpenMultiplayerRoom?: (roomCode: string) => void;
}

const KIND_OPTIONS: Array<{ id: NusantaraQuizKind; label: string }> = [
  { id: 'mix', label: 'Campuran' },
  { id: 'capital', label: 'Ibu Kota' },
  { id: 'food', label: 'Makanan Khas' },
  { id: 'house', label: 'Rumah Adat' },
  { id: 'song', label: 'Lagu Daerah' },
];

export const AtlasNusantaraPage: React.FC<AtlasNusantaraPageProps> = ({
  onBack,
  onAwardCoins,
  hostName = 'Host Nusantara',
  onOpenMultiplayerRoom,
}) => {
  const [region, setRegion] = useState<NusantaraRegion | 'semua'>('semua');
  const [query, setQuery] = useState('');
  const [quizKind, setQuizKind] = useState<NusantaraQuizKind>('mix');
  const [creatingMp, setCreatingMp] = useState(false);

  const handleStartMultiplayer = async () => {
    if (!onOpenMultiplayerRoom) return;
    setCreatingMp(true);
    try {
      const built = buildNusantaraQuestions(quizKind, region, 12, Date.now());
      const customQuestions: FamilyCustomQuestion[] = built.map((q, idx) => ({
        id: `nus_${idx}_${Date.now().toString(36)}`,
        question: q.prompt,
        options: [q.options[0], q.options[1], q.options[2], q.options[3]],
        answerIndex: q.correctIndex as 0 | 1 | 2 | 3,
        category: 'sejarah',
        explanation: q.explanation,
      }));
      const res = await createFamilyRoom({
        title: `Atlas Nusantara (${region === 'semua' ? '38 Provinsi' : region})`,
        hostName,
        category: 'sejarah',
        difficulty: 'sedang',
        answerMode: 'mcq',
        durationSec: 20,
        questionCount: customQuestions.length,
        showOptionsOnTv: true,
        questionPool: [],
        gameVariant: 'classic',
        customQuestions,
        customOnly: true,
      });
      onOpenMultiplayerRoom(res.code);
    } catch {
      // ignore error silently or let user retry
    } finally {
      setCreatingMp(false);
    }
  };

  // Quiz state
  const [questions, setQuestions] = useState<NusantaraQuestion[] | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [finished, setFinished] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INDONESIA_PROVINCES.filter((p) => {
      if (region !== 'semua' && p.region !== region) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.capital.toLowerCase().includes(q) ||
        p.traditionalFood.toLowerCase().includes(q) ||
        p.traditionalHouse.toLowerCase().includes(q) ||
        p.regionalSong.toLowerCase().includes(q)
      );
    });
  }, [region, query]);

  const startQuiz = () => {
    const built = buildNusantaraQuestions(quizKind, region, 10, Date.now());
    if (built.length === 0) return;
    setQuestions(built);
    setQIndex(0);
    setSelected(null);
    setScore(0);
    setCorrect(0);
    setFinished(false);
  };

  const handleAnswer = (optIdx: number) => {
    if (!questions || selected !== null) return;
    setSelected(optIdx);
    const cur = questions[qIndex];
    if (optIdx === cur.correctIndex) {
      setScore((s) => s + 100);
      setCorrect((c) => c + 1);
    }
  };

  const handleNext = () => {
    if (!questions) return;
    if (qIndex + 1 >= questions.length) {
      setFinished(true);
      const earned = 10 + correct * 6;
      onAwardCoins?.(earned, `Kuis Atlas Nusantara (+${earned} koin)`);
    } else {
      setQIndex((i) => i + 1);
      setSelected(null);
    }
  };

  if (questions) {
    const current = questions[qIndex];
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setQuestions(null)}
            className="inline-flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-bold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Atlas
          </button>
          <span className="text-xs font-extrabold text-[#2563EB] dark:text-[#FACC15] tabular-nums">
            Skor: {score} · Soal {qIndex + 1}/{questions.length}
          </span>
        </div>

        {finished ? (
          <section className="rounded-3xl bg-[#111827] text-white border-2 border-[#111827] p-8 text-center space-y-5 hah-card-shadow-dark">
            <Compass className="w-12 h-12 text-[#FACC15] mx-auto" />
            <h2 className="font-display font-extrabold text-3xl">Kuis Nusantara Selesai!</h2>
            <p className="text-lg font-bold text-[#FACC15] tabular-nums">
              {correct}/{questions.length} benar · {score} poin
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={startQuiz}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-6 py-3 border-2 border-[#111827] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Main Lagi
              </button>
              <button
                type="button"
                onClick={() => setQuestions(null)}
                className="rounded-2xl bg-white/10 text-white font-bold text-sm px-6 py-3 border border-white/20 cursor-pointer"
              >
                Lihat 38 Provinsi
              </button>
            </div>
          </section>
        ) : (
          <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 md:p-8 space-y-5 hah-card-shadow-soft">
            <p className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              {current.hint}
            </p>
            <h2 className="font-display font-extrabold text-xl md:text-2xl text-slate-900 dark:text-white">
              {current.prompt}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {current.options.map((opt, idx) => {
                const isPicked = selected === idx;
                const isRight = idx === current.correctIndex;
                let cls =
                  'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white hover:border-[#2563EB]';
                if (selected !== null) {
                  if (isRight) cls = 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 text-emerald-800 dark:text-emerald-200';
                  else if (isPicked) cls = 'bg-rose-50 dark:bg-rose-950/60 border-rose-600 text-rose-800 dark:text-rose-200';
                  else cls = 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 opacity-60';
                }
                return (
                  <button
                    key={opt + idx}
                    type="button"
                    disabled={selected !== null}
                    onClick={() => handleAnswer(idx)}
                    className={`rounded-2xl border-2 p-4 text-left font-bold text-sm transition cursor-pointer flex items-center justify-between gap-2 ${cls}`}
                  >
                    <span>{opt}</span>
                    {selected !== null && isRight && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                    {selected !== null && isPicked && !isRight && <XCircle className="w-5 h-5 text-rose-600 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {selected !== null && (
              <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{current.explanation}</p>
                <button
                  type="button"
                  onClick={handleNext}
                  className="rounded-xl bg-[#2563EB] text-white font-bold text-xs px-5 py-2.5 cursor-pointer shrink-0"
                >
                  {qIndex + 1 >= questions.length ? 'Lihat Hasil' : 'Lanjut →'}
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    );
  }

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
            Atlas Nusantara (38 Provinsi)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Jelajahi ibu kota, makanan khas, rumah adat, dan lagu daerah dari Sabang sampai Merauke.
          </p>
        </div>
      </div>

      {/* Quiz Launcher */}
      <section className="rounded-3xl bg-gradient-to-r from-red-600 via-rose-600 to-[#111827] text-white border-2 border-[#111827] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hah-card-shadow-dark">
        <div className="space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#FACC15]">
            Tantangan Peta & Budaya Indonesia
          </p>
          <h2 className="font-display font-extrabold text-xl md:text-2xl">
            Uji Hafalan 38 Provinsi Nusantara
          </h2>
          <div className="pt-2 flex flex-wrap gap-1.5">
            {KIND_OPTIONS.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setQuizKind(k.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer transition ${
                  quizKind === k.id
                    ? 'bg-[#FACC15] text-[#111827]'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
          <button
            type="button"
            onClick={startQuiz}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-5 py-3.5 border-2 border-[#111827] hah-card-shadow-yellow hah-btn-press cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Main Solo
          </button>
          {onOpenMultiplayerRoom && (
            <button
              type="button"
              disabled={creatingMp}
              onClick={handleStartMultiplayer}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2563EB] text-white font-display font-extrabold text-sm px-5 py-3.5 border-2 border-[#111827] hah-card-shadow-blue hah-btn-press cursor-pointer disabled:opacity-50"
            >
              {creatingMp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Users className="w-4 h-4" />}
              Multiplayer
            </button>
          )}
        </div>
      </section>

      {/* Filters */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setRegion('semua')}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer ${
              region === 'semua'
                ? 'bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] border-[#111827]'
                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            Semua (38)
          </button>
          {NUSANTARA_REGIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRegion(r)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                region === r
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari provinsi, kota, kuliner..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white"
          />
        </div>
      </section>

      {/* Provinces Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((p) => (
          <article
            key={p.id}
            className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900/10 dark:border-slate-800 p-5 space-y-2.5 hah-card-shadow-soft"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  {p.region}
                </p>
                <h3 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
                  {p.name}
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] dark:text-[#60A5FA] bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1 rounded-xl shrink-0">
                <MapPin className="w-3.5 h-3.5" />
                {p.capital}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1 text-xs text-slate-600 dark:text-slate-300 pt-1">
              <p><strong>Makanan:</strong> {p.traditionalFood}</p>
              <p><strong>Rumah Adat:</strong> {p.traditionalHouse}</p>
              <p><strong>Lagu Daerah:</strong> {p.regionalSong}</p>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-1.5 border-t border-slate-100 dark:border-slate-800 leading-relaxed">
              {p.funFact}
            </p>
          </article>
        ))}
      </section>
    </div>
  );
};
