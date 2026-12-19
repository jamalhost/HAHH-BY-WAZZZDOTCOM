import React, { useState } from 'react';
import { Calendar, Heart, Play, Shuffle, Skull, Swords, Users, Wifi, Zap } from 'lucide-react';
import { CategoryId, Difficulty, MultiplayerMode, PlayerProgress } from '../types';
import { CATEGORY_META } from '../game/engine';

interface ModesPageProps {
  progress: PlayerProgress;
  isOnline: boolean;
  onStartGame: (
    mode: 'solo' | 'daily' | 'survival' | 'trap',
    category: CategoryId | 'semua',
    difficulty: Difficulty | 'semua'
  ) => void;
  onOpenMultiplayer: (mode: MultiplayerMode) => void;
}

const CATEGORIES: Array<{ id: CategoryId | 'semua'; label: string }> = [
  { id: 'semua', label: 'Semua Kategori' },
  ...(Object.values(CATEGORY_META).map((c) => ({ id: c.id, label: c.name }))),
];

const DIFFICULTIES: Array<{ id: Difficulty | 'semua'; label: string }> = [
  { id: 'semua', label: 'Campur (Bertahap)' },
  { id: 'mudah', label: 'Mudah' },
  { id: 'sedang', label: 'Sedang' },
  { id: 'sulit', label: 'Sulit' },
];

export const ModesPage: React.FC<ModesPageProps> = ({
  progress,
  isOnline,
  onStartGame,
  onOpenMultiplayer,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'semua'>('semua');
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty | 'semua'>('semua');

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display font-extrabold text-2xl md:text-3xl text-slate-900 dark:text-white">
          Mode Permainan
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Main sendiri offline maupun online, atau tanding bareng teman secara real-time di Duel 1 VS 1 dan Room Party.
        </p>
      </div>

      {/* Solo Mode Featured Configurator */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 md:p-7 hah-card-shadow-soft">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#2563EB] text-white border-2 border-slate-900 flex items-center justify-center shrink-0">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                Tersedia Offline & Online · Skor Terbaik: {progress.bestByMode.solo.toLocaleString('id-ID')}
              </p>
              <h2 className="font-display font-extrabold text-xl text-slate-900 dark:text-white">
                Solo Mode
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                10 soal acak tanpa pengulangan. Atur kategori dan tingkat kesulitan sesuai mood kamu.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onStartGame('solo', selectedCategory, selectedDifficulty)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-6 py-3.5 hah-card-shadow-yellow hah-btn-press cursor-pointer shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            Mulai Solo Mode
          </button>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="solo-category" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Filter Kategori
            </label>
            <select
              id="solo-category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as CategoryId | 'semua')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-white"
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
              Tingkat Kesulitan
            </label>
            <select
              id="solo-difficulty"
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value as Difficulty | 'semua')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-white"
            >
              {DIFFICULTIES.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Other Playable Single-Player Modes */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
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
            Satu set soal harian yang seragam untuk semua pemain. Main tiap hari buat nambah streak dan bonus +50 XP.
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
            Kumpulan soal plot twist dan logika tipuan. Hati-hati, jawaban yang paling kelihatan bener belum tentu benar!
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
            Tahan selama mungkin dengan 3 nyawa. Salah atau kehabisan waktu mengurangi 1 nyawa sampai habis!
          </p>
          <button
            type="button"
            onClick={() => onStartGame('survival', 'semua', 'semua')}
            className="mt-5 w-full rounded-2xl bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] font-bold text-sm py-3 border-b-4 border-slate-950 dark:border-[#CA8A04] hah-btn-press cursor-pointer"
          >
            Mulai Survival
          </button>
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
              Cari lawan cepat secara publik atau kirim kode duel privat ke teman. Skor & status jawab tersinkron real-time!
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
              Mabar ramai-ramai dengan kode ruangan atau link undangan untuk satu tongkrongan lengkap dengan podium langsung.
            </p>
            <button
              type="button"
              onClick={() => onOpenMultiplayer('party')}
              className="mt-5 w-full rounded-2xl bg-[#A855F7] hover:bg-purple-600 text-white font-display font-extrabold text-sm py-3 hah-card-shadow-purple hah-btn-press cursor-pointer"
            >
              Buat / Gabung Party
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
