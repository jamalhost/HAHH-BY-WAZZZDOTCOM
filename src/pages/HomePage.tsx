import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Calendar, Flame, Megaphone, Play, Sparkles, Trophy, Zap } from 'lucide-react';
import { AnnouncementItem, CategoryId, Difficulty, PageRoute, PlayerProgress } from '../types';
import { computeLevelFromXp, getTodayKey } from '../game/engine';

interface HomePageProps {
  progress: PlayerProgress;
  totalQuestionCount: number;
  announcements: AnnouncementItem[];
  onStartGame: (mode: 'solo' | 'daily' | 'survival' | 'trap', category?: CategoryId | 'semua', difficulty?: Difficulty | 'semua') => void;
  onNavigate: (route: PageRoute) => void;
  challengeBannerScore?: number | null;
}

const HERO_MASCOT = '/src/assets/images/hero_mascot_hah_1797689769269.jpg';
const ART_SOLO = '/src/assets/images/mode_solo_art_1797689769543.jpg';
const ART_DAILY = '/src/assets/images/mode_daily_art_1797689769766.jpg';
const ART_TRAP = '/src/assets/images/mode_trap_art_1797689771142.jpg';

export const HomePage: React.FC<HomePageProps> = ({
  progress,
  totalQuestionCount,
  announcements,
  onStartGame,
  onNavigate,
  challengeBannerScore,
}) => {
  const levelInfo = computeLevelFromXp(progress.xp);
  const todayKey = getTodayKey();
  const dailyDoneToday = progress.lastDailyKey === todayKey;

  return (
    <div className="space-y-8 md:space-y-10">
      {/* Optional Friend Challenge Banner */}
      {typeof challengeBannerScore === 'number' && challengeBannerScore > 0 && (
        <div className="rounded-2xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hah-card-shadow-dark">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 shrink-0" />
            <div>
              <p className="font-display font-extrabold text-sm md:text-base">
                Ada tantangan masuk: {challengeBannerScore.toLocaleString('id-ID')} poin!
              </p>
              <p className="text-xs font-medium text-slate-900/80">
                Main Solo Mode sekarang dan buktiin kamu bisa ngalahin skor temanmu.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onStartGame('solo')}
            className="px-4 py-2 rounded-xl bg-[#111827] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Terima Tantangan
          </button>
        </div>
      )}

      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center rounded-3xl bg-[#111827] text-white border-2 border-[#111827] p-6 sm:p-8 lg:p-10 relative overflow-hidden hah-card-shadow-dark">
          <div
            aria-hidden="true"
            className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#2563EB]/30 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-20 -left-16 w-56 h-56 rounded-full bg-[#A855F7]/25 pointer-events-none"
          />

          <div className="relative z-10">
            <p className="text-xs font-bold tracking-[0.18em] text-[#FACC15]">
              THINK. GUESS. WHAT?!
            </p>
            <h1 className="mt-3 font-display font-extrabold text-3xl sm:text-5xl leading-[1.08] tracking-tight text-balance">
              Kuis receh, absurd, dan penuh plot twist.
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-lg leading-relaxed">
              Uji otak, refleks, dan recehmu dengan {totalQuestionCount}+ soal orisinal khas Gen Z Indonesia. Siap bikin kamu spontan bilang HAH?!
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <motion.button
                type="button"
                data-start="true"
                whileTap={{ scale: 0.97 }}
                onClick={() => onStartGame('solo')}
                className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-base px-7 py-3.5 border-2 border-[#111827] hah-card-shadow-yellow hah-btn-press cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                Main Solo
              </motion.button>
              <button
                type="button"
                onClick={() => onStartGame('daily')}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm px-5 py-3.5 border border-white/20 transition-colors cursor-pointer"
              >
                <Calendar className="w-4 h-4 text-[#FF5C8A]" />
                {dailyDoneToday ? 'Main Ulang Daily' : 'Daily HAH?!'}
              </button>
            </div>

            <p className="mt-5 text-xs text-slate-400">
              Mode Solo jalan offline tanpa login · Progres tersimpan otomatis di perangkat
            </p>
          </div>
        </div>

        {/* Mascot Visual Panel */}
        <div className="lg:col-span-5 rounded-3xl bg-[#111827] border-2 border-[#111827] overflow-hidden relative min-h-[260px] lg:min-h-[340px] hah-card-shadow-dark flex items-center justify-center">
          <img
            src={HERO_MASCOT}
            alt="Maskot karakter HAH?! berekspresi kaget dan tertawa"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
          <div className="sr-only">Maskot HAH?!</div>
          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs font-semibold text-white/95 bg-[#111827]/85 px-4 py-2.5 rounded-2xl border border-white/15">
            <span>Level {levelInfo.level} · {levelInfo.title}</span>
            <span className="tabular-nums text-[#FACC15]">{progress.xp.toLocaleString('id-ID')} XP</span>
          </div>
        </div>
      </section>

      {/* Player Quick Stats Strip */}
      <section aria-label="Statistik singkat pemain" className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-900/10 dark:border-slate-800 p-4 hah-card-shadow-soft">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Skor Terbaik</p>
          <p className="mt-1 font-display font-extrabold text-2xl text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
            {progress.bestScore.toLocaleString('id-ID')}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-900/10 dark:border-slate-800 p-4 hah-card-shadow-soft">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Max Combo</p>
          <p className="mt-1 font-display font-extrabold text-2xl text-[#FF5C8A] tabular-nums flex items-center gap-1.5">
            <Flame className="w-5 h-5" />
            {progress.bestCombo}x
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-900/10 dark:border-slate-800 p-4 hah-card-shadow-soft">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Daily Streak</p>
          <p className="mt-1 font-display font-extrabold text-2xl text-[#A855F7] tabular-nums">
            {progress.dailyStreak} hari
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-900/10 dark:border-slate-800 p-4 hah-card-shadow-soft">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Bank Soal</p>
          <p className="mt-1 font-display font-extrabold text-2xl text-slate-900 dark:text-white tabular-nums">
            {totalQuestionCount}+
          </p>
        </div>
      </section>

      {/* Active Announcements from Firestore (if any) */}
      {announcements.length > 0 && (
        <section className="space-y-3" aria-label="Pengumuman terbaru">
          {announcements.slice(0, 2).map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-4 flex items-start gap-3"
            >
              <Megaphone className="w-5 h-5 text-[#2563EB] dark:text-[#60A5FA] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  {item.title}
                </h2>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">{item.body}</p>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Featured Modes Preview */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display font-extrabold text-xl md:text-2xl text-slate-900 dark:text-white">
              Pilih Cara Mainmu
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Mulai dari 10 soal cepat sampai uji mental di Mode Jebakan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('modes')}
            className="inline-flex items-center gap-1 text-sm font-bold text-[#2563EB] dark:text-[#FACC15] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Semua Mode
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
          {/* Solo Mode Card */}
          <button
            type="button"
            onClick={() => onStartGame('solo')}
            className="group text-left rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 overflow-hidden hah-card-shadow-soft hover:-translate-y-0.5 transition-transform cursor-pointer flex flex-col"
          >
            <div className="aspect-[4/3] w-full bg-[#3A3FC4] overflow-hidden relative flex items-center justify-center">
              <img
                src={ART_SOLO}
                alt="Ilustrasi Mode Solo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                10 Soal · Offline & Online
              </p>
              <h3 className="mt-1 font-display font-extrabold text-lg text-slate-900 dark:text-white">
                Solo Mode
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 flex-1">
                Campuran 8 kategori dengan tingkat kesulitan bertahap dan bonus kecepatan.
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#2563EB] dark:text-[#FACC15]">
                <Zap className="w-4 h-4" />
                Gas Main
              </span>
            </div>
          </button>

          {/* Daily HAH?! Card */}
          <button
            type="button"
            onClick={() => onStartGame('daily')}
            className="group text-left rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 overflow-hidden hah-card-shadow-soft hover:-translate-y-0.5 transition-transform cursor-pointer flex flex-col"
          >
            <div className="aspect-[4/3] w-full bg-[#240066] overflow-hidden relative flex items-center justify-center">
              <img
                src={ART_DAILY}
                alt="Ilustrasi Daily HAH?!"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <p className="text-xs font-semibold text-[#A855F7] dark:text-purple-300">
                7 Soal Harian · {dailyDoneToday ? 'Sudah Selesai' : '+50 Bonus XP'}
              </p>
              <h3 className="mt-1 font-display font-extrabold text-lg text-slate-900 dark:text-white">
                Daily HAH?!
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 flex-1">
                Set soal yang sama untuk semua pemain hari ini. Jaga streak harianmu!
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#A855F7] dark:text-purple-300">
                <Calendar className="w-4 h-4" />
                {dailyDoneToday ? 'Ulang Tantangan' : 'Main Hari Ini'}
              </span>
            </div>
          </button>

          {/* Mode Jebakan Card */}
          <button
            type="button"
            onClick={() => onStartGame('trap')}
            className="group text-left rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 overflow-hidden hah-card-shadow-soft hover:-translate-y-0.5 transition-transform cursor-pointer flex flex-col"
          >
            <div className="aspect-[4/3] w-full bg-[#1C1226] overflow-hidden relative flex items-center justify-center">
              <img
                src={ART_TRAP}
                alt="Ilustrasi Mode Jebakan"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <p className="text-xs font-semibold text-[#FF5C8A]">
                10 Soal · Rawan Kena Prank
              </p>
              <h3 className="mt-1 font-display font-extrabold text-lg text-slate-900 dark:text-white">
                Mode Jebakan
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 flex-1">
                Khusus pertanyaan menjebak dan absurd. Jangan buru-buru klik sebelum mikir dua kali!
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#FF5C8A]">
                <Sparkles className="w-4 h-4" />
                Uji Fokus
              </span>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
};
