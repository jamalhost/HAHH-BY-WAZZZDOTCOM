import React, { useMemo, useState } from 'react';
import {
  BellRing,
  BookOpen,
  Brain,
  Calendar,
  Coins,
  Compass,
  Globe,
  Heart,
  Map as MapIcon,
  PenLine,
  Play,
  Search,
  Shield,
  Shuffle,
  Skull,
  Smile,
  Sparkles,
  Swords,
  Timer,
  TimerOff,
  Tv,
  Users,
  Wifi,
  Zap,
} from 'lucide-react';
import { CategoryId, Difficulty, MultiplayerMode, PageRoute, PlayerProgress, SoloPlayMode } from '../types';
import { CATEGORY_META } from '../game/engine';

interface ModesPageProps {
  progress: PlayerProgress;
  isOnline: boolean;
  totalQuestionCount?: number;
  onStartGame: (
    mode: SoloPlayMode,
    category: CategoryId | 'semua',
    difficulty: Difficulty | 'semua',
    options?: { count?: 5 | 10 | 15 | 20 | 30; untimed?: boolean }
  ) => void;
  onOpenWorld: () => void;
  onOpenMultiplayer: (mode: MultiplayerMode) => void;
  onOpenFamily?: () => void;
  onOpenWatch?: () => void;
  onNavigate?: (route: PageRoute) => void;
}

const ALL_CATEGORY_LIST = Object.values(CATEGORY_META).sort(
  (a, b) => (a.order ?? 99) - (b.order ?? 99)
);

const CATEGORIES: Array<{ id: CategoryId | 'semua'; label: string }> = [
  { id: 'semua', label: 'Semua Kategori' },
  ...ALL_CATEGORY_LIST.map((c) => ({ id: c.id, label: c.name })),
];

const DIFFICULTIES: Array<{ id: Difficulty | 'semua'; label: string }> = [
  { id: 'semua', label: 'Campur (Bertahap)' },
  { id: 'mudah', label: 'Mudah' },
  { id: 'sedang', label: 'Sedang' },
  { id: 'sulit', label: 'Sulit' },
];

const COUNTS: Array<5 | 10 | 15 | 20 | 30> = [5, 10, 15, 20, 30];

export const ModesPage: React.FC<ModesPageProps> = ({
  progress,
  isOnline,
  totalQuestionCount = 1000,
  onStartGame,
  onOpenWorld,
  onOpenMultiplayer,
  onOpenFamily,
  onOpenWatch,
  onNavigate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'semua'>('semua');
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty | 'semua'>('semua');
  const [selectedCount, setSelectedCount] = useState<5 | 10 | 15 | 20 | 30>(10);
  const [useTimer, setUseTimer] = useState(true);
  const [categoryQuery, setCategoryQuery] = useState('');

  const filteredCategories = useMemo(() => {
    const q = categoryQuery.trim().toLowerCase();
    if (!q) return ALL_CATEGORY_LIST;
    return ALL_CATEGORY_LIST.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.shortName.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    );
  }, [categoryQuery]);

  const recommendedCategories = useMemo(() => {
    const playedSet = new Set(progress.categoriesPlayed);
    const unplayed = ALL_CATEGORY_LIST.filter((c) => !playedSet.has(c.id));
    return (unplayed.length > 0 ? unplayed : ALL_CATEGORY_LIST).slice(0, 3);
  }, [progress.categoriesPlayed]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display font-extrabold text-2xl md:text-3xl text-slate-900 dark:text-white">
          Mode Permainan
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {totalQuestionCount.toLocaleString('id-ID')}+ soal siap dimainkan offline maupun online, plus tantangan bendera & ibu kota 195 negara dunia.
        </p>
      </div>

      {/* Solo Quiz Configurator */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 md:p-7 hah-card-shadow-soft">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#2563EB] text-white border-2 border-slate-900 flex items-center justify-center shrink-0">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                Offline & Online · Rekor: {progress.bestByMode.solo.toLocaleString('id-ID')}
              </p>
              <h2 className="font-display font-extrabold text-xl text-slate-900 dark:text-white">
                Solo Quiz
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Atur kategori, tingkat kesulitan, jumlah soal, dan nyalakan atau matikan timer sesuka hatimu.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onStartGame('solo', selectedCategory, selectedDifficulty, {
                count: selectedCount,
                untimed: !useTimer,
              })
            }
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-6 py-3.5 border-2 border-[#111827] hah-card-shadow-yellow hah-btn-press cursor-pointer shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            Mulai Solo Quiz
          </button>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="solo-category" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Kategori
            </label>
            <select
              id="solo-category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as CategoryId | 'semua')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-medium text-slate-900 dark:text-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="solo-difficulty" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Kesulitan
            </label>
            <select
              id="solo-difficulty"
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value as Difficulty | 'semua')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-medium text-slate-900 dark:text-white"
            >
              {DIFFICULTIES.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Jumlah Soal
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {COUNTS.map((cnt) => {
                const active = selectedCount === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setSelectedCount(cnt)}
                    className={`rounded-xl py-2.5 text-xs font-extrabold border transition cursor-pointer tabular-nums ${
                      active
                        ? 'bg-[#2563EB] border-[#2563EB] text-white'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#2563EB]'
                    }`}
                  >
                    {cnt}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Timer Ronde
            </span>
            <button
              type="button"
              onClick={() => setUseTimer((v) => !v)}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-bold border-2 transition cursor-pointer ${
                useTimer
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-600 text-emerald-800 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-400 dark:border-slate-600 text-slate-700 dark:text-slate-300'
              }`}
            >
              {useTimer ? <Timer className="w-4 h-4" /> : <TimerOff className="w-4 h-4" />}
              {useTimer ? 'Timer Aktif' : 'Tanpa Timer'}
            </button>
          </div>
        </div>
      </section>

      {/* Featured World Challenge Banner */}
      <section className="rounded-3xl bg-[#111827] text-white border-2 border-[#111827] p-6 md:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 hah-card-shadow-dark relative overflow-hidden">
        <div aria-hidden="true" className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-[#2563EB]/25 pointer-events-none" />
        <div className="relative z-10 flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500 text-[#111827] border-2 border-white/20 flex items-center justify-center shrink-0">
            <Globe className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold tracking-wider text-[#FACC15]">
              195 NEGARA · 6 BENUA · REKOR: {(progress.bestByMode.world ?? 0).toLocaleString('id-ID')}
            </p>
            <h2 className="mt-0.5 font-display font-extrabold text-xl md:text-2xl">
              World Challenge: Tebak Bendera & Ibu Kota
            </h2>
            <p className="mt-1 text-sm text-slate-300 max-w-xl">
              Jelajahi Asia, Eropa, Afrika, Amerika Utara, Amerika Selatan, hingga Oseania lengkap dengan atlas mini dan bendera SVG tajam offline.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenWorld}
          className="relative z-10 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-6 py-3.5 border-2 border-[#111827] hah-card-shadow-yellow hah-btn-press cursor-pointer shrink-0"
        >
          <Compass className="w-4 h-4" />
          Buka World Challenge
        </button>
      </section>

      {/* Single-Player Modes Grid (6 cards) */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 flex flex-col hah-card-shadow-soft">
          <div className="w-11 h-11 rounded-2xl bg-[#A855F7] text-white border-2 border-slate-900 flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
          <p className="mt-4 text-xs font-semibold text-[#A855F7] dark:text-purple-300">
            7 Soal Harian · Rekor: {progress.bestByMode.daily.toLocaleString('id-ID')}
          </p>
          <h3 className="mt-1 font-display font-extrabold text-lg text-slate-900 dark:text-white">
            Daily HAH?!
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 flex-1">
            Soal seragam setiap hari untuk semua pemain. Pertahankan streak harianmu untuk bonus +50 XP.
          </p>
          <button
            type="button"
            onClick={() => onStartGame('daily', 'semua', 'semua')}
            className="mt-5 w-full rounded-2xl bg-[#A855F7] hover:bg-purple-600 text-white font-bold text-sm py-3 hah-card-shadow-purple hah-btn-press cursor-pointer"
          >
            Main Daily
          </button>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 flex flex-col hah-card-shadow-soft">
          <div className="w-11 h-11 rounded-2xl bg-[#2563EB] text-[#FACC15] border-2 border-slate-900 flex items-center justify-center">
            <Timer className="w-5 h-5" />
          </div>
          <p className="mt-4 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
            Maks. 8 Detik/Soal · Rekor: {(progress.bestByMode.speed ?? 0).toLocaleString('id-ID')}
          </p>
          <h3 className="mt-1 font-display font-extrabold text-lg text-slate-900 dark:text-white">
            Speed Quiz
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 flex-1">
            Adrenalin penuh! Jawab 12 soal secepat kilat dengan batas waktu ekstra ketat untuk bonus poin maksimal.
          </p>
          <button
            type="button"
            onClick={() => onStartGame('speed', 'semua', 'semua', { count: 10 })}
            className="mt-5 w-full rounded-2xl bg-[#2563EB] hover:bg-blue-600 text-white font-bold text-sm py-3 hah-card-shadow-blue hah-btn-press cursor-pointer"
          >
            Uji Kecepatan
          </button>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 flex flex-col hah-card-shadow-soft">
          <div className="w-11 h-11 rounded-2xl bg-[#FF5C8A] text-white border-2 border-slate-900 flex items-center justify-center">
            <Skull className="w-5 h-5" />
          </div>
          <p className="mt-4 text-xs font-semibold text-[#FF5C8A]">
            10 Soal Jebakan · Rekor: {progress.bestByMode.trap.toLocaleString('id-ID')}
          </p>
          <h3 className="mt-1 font-display font-extrabold text-lg text-slate-900 dark:text-white">
            Mode Jebakan
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 flex-1">
            Kumpulan soal plot twist dan logika tipuan. Hati-hati, jangan buru-buru klik sebelum mikir dua kali!
          </p>
          <button
            type="button"
            onClick={() => onStartGame('trap', 'semua', 'semua')}
            className="mt-5 w-full rounded-2xl bg-[#FF5C8A] hover:bg-pink-600 text-white font-bold text-sm py-3 hah-card-shadow-pink hah-btn-press cursor-pointer"
          >
            Berani Coba
          </button>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 flex flex-col hah-card-shadow-soft">
          <div className="w-11 h-11 rounded-2xl bg-[#111827] dark:bg-slate-700 text-[#FACC15] border-2 border-slate-900 flex items-center justify-center">
            <Heart className="w-5 h-5" />
          </div>
          <p className="mt-4 text-xs font-semibold text-slate-600 dark:text-slate-400">
            3 Nyawa · Rekor: {progress.bestByMode.survival.toLocaleString('id-ID')}
          </p>
          <h3 className="mt-1 font-display font-extrabold text-lg text-slate-900 dark:text-white">
            Survival Mode
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 flex-1">
            Soal makin lama makin susah dengan 3 nyawa. Salah atau kehabisan waktu akan mengurangi nyawamu!
          </p>
          <button
            type="button"
            onClick={() => onStartGame('survival', 'semua', 'semua')}
            className="mt-5 w-full rounded-2xl bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] font-bold text-sm py-3 border-b-4 border-slate-950 dark:border-[#CA8A04] hah-btn-press cursor-pointer"
          >
            Mulai Survival
          </button>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 flex flex-col hah-card-shadow-soft">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white border-2 border-slate-900 flex items-center justify-center">
            <Shuffle className="w-5 h-5" />
          </div>
          <p className="mt-4 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Acak 12 Kategori · Rekor: {(progress.bestByMode.mix ?? 0).toLocaleString('id-ID')}
          </p>
          <h3 className="mt-1 font-display font-extrabold text-lg text-slate-900 dark:text-white">
            Mix Quiz
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 flex-1">
            Campuran acak lintas semua kategori dari pengetahuan umum, logika, sains, hingga meme internet.
          </p>
          <button
            type="button"
            onClick={() => onStartGame('mix', 'semua', 'semua', { count: 15 })}
            className="mt-5 w-full rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm py-3 border-b-4 border-emerald-800 hah-btn-press cursor-pointer"
          >
            Acak 15 Soal
          </button>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 flex flex-col hah-card-shadow-soft">
          <div className="w-11 h-11 rounded-2xl bg-amber-500 text-[#111827] border-2 border-slate-900 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <p className="mt-4 text-xs font-semibold text-amber-700 dark:text-amber-300">
            Santai Tanpa Timer · Belajar
          </p>
          <h3 className="mt-1 font-display font-extrabold text-lg text-slate-900 dark:text-white">
            Practice Mode
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 flex-1">
            Latihan tanpa tekanan waktu. Cocok buat baca penjelasan, ngumpulin favorit, dan pelan-pelan nambah wawasan.
          </p>
          <button
            type="button"
            onClick={() =>
              onStartGame('practice', selectedCategory, selectedDifficulty, {
                count: 15,
                untimed: true,
              })
            }
            className="mt-5 w-full rounded-2xl bg-[#FACC15] hover:bg-yellow-400 text-[#111827] font-bold text-sm py-3 border-2 border-[#111827] hah-card-shadow-yellow hah-btn-press cursor-pointer"
          >
            Mulai Latihan
          </button>
        </div>
      </section>

      {/* Category Challenge with Search & Recommendation */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display font-extrabold text-xl text-slate-900 dark:text-white">
              Category Challenge
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Pilih satu fokus kategori untuk ronde 10 soal.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={categoryQuery}
              onChange={(e) => setCategoryQuery(e.target.value)}
              placeholder="Cari kategori..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {!categoryQuery && (
          <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-4 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#2563EB] dark:text-[#60A5FA]">
              <Sparkles className="w-3.5 h-3.5" />
              Rekomendasi untukmu:
            </span>
            {recommendedCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onStartGame('solo', cat.id, 'semua', { count: 10 })}
                className="px-3 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-[#2563EB] cursor-pointer"
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredCategories.map((cat) => {
            const played = progress.categoriesPlayed.includes(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onStartGame('solo', cat.id, 'semua', { count: 10 })}
                className="text-left rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-900/10 dark:border-slate-800 hover:border-[#2563EB] p-4 transition flex flex-col gap-2 cursor-pointer hah-card-shadow-soft"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    style={{ backgroundColor: cat.color }}
                    className="w-3 h-3 rounded-full shrink-0"
                  />
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    {played ? 'Sudah dicoba' : 'Baru'}
                  </span>
                </div>
                <h3 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
                  {cat.name}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed flex-1">
                  {cat.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Real-Time Online Multiplayer Modes */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Shuffle className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" />
            <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
              Mode Multiplayer Real-Time
            </h2>
          </div>
          <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${isOnline ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
            <Wifi className="w-3.5 h-3.5" />
            {isOnline ? 'Online · Siap Main' : 'Butuh Internet'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 flex flex-col hah-card-shadow-soft">
            <div className="flex items-start justify-between gap-4">
              <div className="w-11 h-11 rounded-2xl bg-[#2563EB] text-[#FACC15] border-2 border-slate-900 flex items-center justify-center shrink-0">
                <Swords className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-[#2563EB] dark:text-[#60A5FA]">
                2 Pemain · Online
              </span>
            </div>
            <h3 className="mt-4 font-display font-extrabold text-lg text-slate-900 dark:text-white">
              1 VS 1 Duel
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 flex-1">
              Cari lawan cepat secara publik atau kirim kode duel privat ke teman. Skor tersinkron real-time!
            </p>
            <button
              type="button"
              onClick={() => onOpenMultiplayer('duel')}
              className="mt-5 w-full rounded-2xl bg-[#2563EB] hover:bg-blue-600 text-white font-display font-extrabold text-sm py-3 hah-card-shadow-blue hah-btn-press cursor-pointer"
            >
              Masuk Arena Duel
            </button>
          </div>

          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 flex flex-col hah-card-shadow-soft">
            <div className="flex items-start justify-between gap-4">
              <div className="w-11 h-11 rounded-2xl bg-[#A855F7] text-white border-2 border-slate-900 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-[#A855F7] dark:text-purple-300">
                2–8 Pemain · Online
              </span>
            </div>
            <h3 className="mt-4 font-display font-extrabold text-lg text-slate-900 dark:text-white">
              Room Party
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 flex-1">
              Mabar ramai-ramai dengan kode ruangan atau link undangan lengkap dengan podium langsung.
            </p>
            <button
              type="button"
              onClick={() => onOpenMultiplayer('party')}
              className="mt-5 w-full rounded-2xl bg-[#A855F7] hover:bg-purple-600 text-white font-display font-extrabold text-sm py-3 hah-card-shadow-purple hah-btn-press cursor-pointer"
            >
              Buat / Gabung Party
            </button>
          </div>

          <div className="rounded-3xl bg-[#111827] text-white border-2 border-slate-800 p-6 flex flex-col hah-card-shadow-soft">
            <div className="flex items-start justify-between gap-4">
              <div className="w-11 h-11 rounded-2xl bg-[#FF5C8A] text-white border-2 border-white/20 flex items-center justify-center shrink-0">
                <BellRing className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-[#FACC15]">
                TV + HP · Tanpa Login
              </span>
            </div>
            <h3 className="mt-4 font-display font-extrabold text-lg">
              Mode Keluarga TV
            </h3>
            <p className="mt-1.5 text-sm text-slate-300 flex-1">
              Soal muncul besar di TV, keluarga balapan jawab di HP! Ada <strong>Tombol Bel</strong> (jawab lisan + voting Betul/Salah), <strong>Pilihan Ganda</strong>, dan <strong>Ngetik</strong>.
            </p>
            <button
              type="button"
              onClick={() => onOpenFamily?.()}
              className="mt-5 w-full rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm py-3 border-2 border-[#111827] hah-card-shadow-yellow hah-btn-press cursor-pointer"
            >
              Main Bareng Keluarga
            </button>
          </div>

          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 flex flex-col hah-card-shadow-soft">
            <div className="flex items-start justify-between gap-4">
              <div className="w-11 h-11 rounded-2xl bg-[#111827] text-[#FACC15] border-2 border-slate-900 flex items-center justify-center shrink-0">
                <Tv className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                Kode Room · Tanpa Login
              </span>
            </div>
            <h3 className="mt-4 font-display font-extrabold text-lg text-slate-900 dark:text-white">
              Tonton di TV
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 flex-1">
              Cukup masukkan kode 6 karakter dari pemilik room untuk menonton siaran langsung Duel, Room Party, atau Mode Keluarga di Smart TV.
            </p>
            <button
              type="button"
              onClick={() => onOpenWatch?.()}
              className="mt-5 w-full rounded-2xl bg-[#111827] dark:bg-slate-800 text-white font-display font-extrabold text-sm py-3 border-b-4 border-slate-950 hah-btn-press cursor-pointer"
            >
              Masukkan Kode TV
            </button>
          </div>
        </div>
      </section>

      {/* Additive Upgrades: Exploration, Smart Review, Visual Quiz, Shop, Squads & Creator */}
      {onNavigate && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#FACC15]" />
            <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
              Eksplorasi, Belajar & Komunitas
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onNavigate('smart_review')}
              className="text-left rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-2 hah-card-shadow-soft hover:border-[#A855F7] transition cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#A855F7] text-white inline-flex items-center justify-center">
                <Brain className="w-5 h-5" />
              </div>
              <h3 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
                Latihan Cerdas (Review Salah)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Ulangi otomatis soal yang pernah salah dengan metode spaced repetition & fokus kategori lemah.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('nusantara')}
              className="text-left rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-2 hah-card-shadow-soft hover:border-rose-500 transition cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-rose-600 text-white inline-flex items-center justify-center">
                <MapIcon className="w-5 h-5" />
              </div>
              <h3 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
                Atlas Nusantara (38 Provinsi)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Jelajahi & ikuti kuis ibu kota, makanan khas, rumah adat, dan lagu daerah seluruh Indonesia.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('media_quiz')}
              className="text-left rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-2 hah-card-shadow-soft hover:border-[#2563EB] transition cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#2563EB] text-[#FACC15] inline-flex items-center justify-center">
                <Smile className="w-5 h-5" />
              </div>
              <h3 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
                Tebak Emoji, Siluet & Audio
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Mode visual SVG tajam, teka-teki emoji, dan tebak melodi synth Web Audio 100% offline.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="text-left rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-2 hah-card-shadow-soft hover:border-[#FACC15] transition cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#FACC15] text-[#111827] border border-[#111827] inline-flex items-center justify-center">
                <Coins className="w-5 h-5" />
              </div>
              <h3 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
                Toko Koin & Kosmetik
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Non-pay-to-win! Tukar koin bermain untuk bingkai avatar, tema TV, tema profil & badge chat.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('squads')}
              className="text-left rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-2 hah-card-shadow-soft hover:border-emerald-500 transition cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white inline-flex items-center justify-center">
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
                Klan / Squad Keluarga
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Buat atau gabung tim pakai kode 6 karakter, ngobrol di chat squad, dan naikkan peringkat.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('creator')}
              className="text-left rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-2 hah-card-shadow-soft hover:border-[#FF5C8A] transition cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#FF5C8A] text-white inline-flex items-center justify-center">
                <PenLine className="w-5 h-5" />
              </div>
              <h3 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
                Kirim Soal Komunitas
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Kirim soal kreasimu (termasuk rumus opsional) untuk dimoderasi admin & raih badge Kontributor.
              </p>
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
