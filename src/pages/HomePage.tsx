import React from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bookmark,
  Calendar,
  Film,
  Flame,
  Gamepad2,
  Gift,
  Globe,
  HelpCircle,
  ListPlus,
  Megaphone,
  Play,
  Sparkles,
  Trophy,
  Tv,
  Zap,
} from 'lucide-react';
import {
  AnnouncementItem,
  CategoryId,
  Difficulty,
  PageRoute,
  PlayerProgress,
  RemoteAppSettings,
  SoloPlayMode,
} from '../types';
import { computeLevelFromXp, getTodayKey } from '../game/engine';
import { AdminAbuseEvent, ExtendedUserProfile } from '../types/social';
import { AdminEventBanner } from '../components/AdminEventBanner';
import { OnlineFriendsStrip } from '../components/OnlineFriendsStrip';
import { sanitizeAnnouncementMediaUrl } from '../game/announcementMedia';

interface HomePageProps {
  progress: PlayerProgress;
  totalQuestionCount: number;
  announcements: AnnouncementItem[];
  remoteSettings?: RemoteAppSettings | null;
  activeEvent?: AdminAbuseEvent | null;
  onStartGame: (
    mode: SoloPlayMode,
    category?: CategoryId | 'semua',
    difficulty?: Difficulty | 'semua'
  ) => void;
  onNavigate: (route: PageRoute) => void;
  onOpenTutorial?: () => void;
  onOpenIntro?: () => void;
  challengeBannerScore?: number | null;
  user?: FirebaseUser | null;
  canSpinDaily?: boolean;
  onOpenSpinWheel?: () => void;
  onQuickInviteFriend?: (friend: ExtendedUserProfile) => void;
}

const HERO_MASCOT = '/src/assets/images/hero_mascot_hah_1797689769269.jpg';
const ART_SOLO = '/src/assets/images/mode_solo_art_1797689769543.jpg';
const ART_DAILY = '/src/assets/images/mode_daily_art_1797689769766.jpg';
const ART_TRAP = '/src/assets/images/mode_trap_art_1797689771142.jpg';

export const HomePage: React.FC<HomePageProps> = ({
  progress,
  totalQuestionCount,
  announcements,
  remoteSettings,
  activeEvent,
  onStartGame,
  onNavigate,
  onOpenTutorial,
  onOpenIntro,
  challengeBannerScore,
  user = null,
  canSpinDaily = false,
  onOpenSpinWheel,
  onQuickInviteFriend,
}) => {
  const levelInfo = computeLevelFromXp(progress.xp);
  const todayKey = getTodayKey();
  const dailyDoneToday = progress.lastDailyKey === todayKey;

  const heroHeadline =
    remoteSettings?.bannerHeadline?.trim() || 'Kuis receh, absurd, dan penuh plot twist.';
  const heroSubtitle =
    remoteSettings?.bannerSubtitle?.trim() ||
    `Uji otak, refleks, dan wawasanmu dengan ${totalQuestionCount.toLocaleString('id-ID')}+ soal orisinal plus 195 negara dunia. Siap bikin kamu spontan bilang HAH?!`;

  return (
    <div className="space-y-8 md:space-y-10">
      <AdminEventBanner event={activeEvent || null} onPlayNow={() => onStartGame('mix')} />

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
                Main Solo Quiz sekarang dan buktiin kamu bisa ngalahin skor temanmu.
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
              {remoteSettings?.tagline?.trim() || 'THINK. GUESS. WHAT?!'}
            </p>
            <h1 className="mt-3 font-display font-extrabold text-3xl sm:text-5xl leading-[1.08] tracking-tight text-balance">
              {heroHeadline}
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-lg leading-relaxed">
              {heroSubtitle}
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
                onClick={() => onNavigate('world')}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2563EB] hover:bg-blue-600 text-white font-bold text-sm px-5 py-3.5 border border-white/20 transition-colors cursor-pointer"
              >
                <Globe className="w-4 h-4 text-[#FACC15]" />
                World Challenge
              </button>
              <button
                type="button"
                onClick={() => onStartGame('daily')}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm px-5 py-3.5 border border-white/20 transition-colors cursor-pointer"
              >
                <Calendar className="w-4 h-4 text-[#FF5C8A]" />
                {dailyDoneToday ? 'Daily Selesai' : 'Daily HAH?!'}
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
              <span>Mode Solo & World jalan offline tanpa login</span>
              {onOpenTutorial && (
                <button
                  type="button"
                  onClick={onOpenTutorial}
                  className="inline-flex items-center gap-1 text-[#FACC15] font-semibold hover:underline cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  Cara Main
                </button>
              )}
              {onOpenIntro && (
                <button
                  type="button"
                  onClick={onOpenIntro}
                  className="inline-flex items-center gap-1 text-[#FF5C8A] font-semibold hover:underline cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5" />
                  Video Opening
                </button>
              )}
            </div>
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
            <span>
              Level {levelInfo.level} · {levelInfo.title}
            </span>
            <span className="tabular-nums text-[#FACC15]">
              {progress.xp.toLocaleString('id-ID')} XP
            </span>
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
            {totalQuestionCount.toLocaleString('id-ID')}+
          </p>
        </div>
      </section>

      {/* Daily Spin Wheel + Quick Upgrades Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {onOpenSpinWheel && (
          <button
            type="button"
            onClick={onOpenSpinWheel}
            className="text-left rounded-2xl bg-gradient-to-r from-indigo-900 via-purple-900 to-fuchsia-900 text-white border-2 border-[#FACC15] p-4 flex items-center gap-3 hover:-translate-y-0.5 transition cursor-pointer shadow-md"
          >
            <div className={`w-11 h-11 rounded-2xl bg-[#FACC15] text-[#111827] flex items-center justify-center shrink-0 ${canSpinDaily ? 'animate-bounce' : ''}`}>
              <Gift className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="font-display font-extrabold text-sm">Spin Wheel Harian</p>
                {canSpinDaily && (
                  <span className="px-1.5 py-0.5 rounded bg-[#FACC15] text-[#111827] text-[9px] font-black">
                    GRATIS
                  </span>
                )}
              </div>
              <p className="text-[11px] text-purple-100 truncate">
                {canSpinDaily ? 'Putar sekarang & menangkan hingga 500 koin!' : 'Sudah diputar hari ini • cek hitung mundur'}
              </p>
            </div>
          </button>
        )}

        <button
          type="button"
          onClick={() => onNavigate('smart_review')}
          className="text-left rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-4 flex items-center gap-3 hover:border-[#2563EB] hover:-translate-y-0.5 transition cursor-pointer"
        >
          <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display font-extrabold text-sm text-slate-900 dark:text-white">
              Latihan Kilat &amp; Statistik
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Grafik akurasi 7 hari &amp; fokus kategori lemah
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('creator')}
          className="text-left rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-4 flex items-center gap-3 hover:border-[#A855F7] hover:-translate-y-0.5 transition cursor-pointer"
        >
          <div className="w-11 h-11 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
            <ListPlus className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display font-extrabold text-sm text-slate-900 dark:text-white">
              Playlist Soal Kustom
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Buat paket kuis &amp; bagikan lewat kode 6 karakter
            </p>
          </div>
        </button>
      </section>

      {/* Online Friends & Activity Status Showcase */}
      {user && (
        <OnlineFriendsStrip
          user={user}
          onOpenFriends={() => onNavigate('friends')}
          onQuickInvite={onQuickInviteFriend}
        />
      )}

      {/* Active Announcements from Firestore (if any) */}
      {announcements.length > 0 && (
        <section className="space-y-3" aria-label="Pengumuman terbaru">
          {announcements.slice(0, 3).map((item) => {
            const safeMedia = sanitizeAnnouncementMediaUrl(item.mediaUrl, item.mediaType);
            const accentClass =
              item.type === 'warning'
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800'
                : item.type === 'event'
                  ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800'
                  : 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800';
            const iconColorClass =
              item.type === 'warning'
                ? 'text-amber-600 dark:text-amber-400'
                : item.type === 'event'
                  ? 'text-[#A855F7]'
                  : 'text-[#2563EB] dark:text-[#60A5FA]';
            return (
              <article
                key={item.id}
                className={`rounded-2xl border p-4 space-y-3 ${accentClass}`}
              >
                <div className="flex items-start gap-3">
                  <Megaphone className={`w-5 h-5 shrink-0 mt-0.5 ${iconColorClass}`} />
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                      {item.title}
                    </h2>
                    <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line">
                      {item.body}
                    </p>
                  </div>
                </div>
                {safeMedia.valid && safeMedia.url && safeMedia.mediaType === 'image' && (
                  <div className="overflow-hidden rounded-xl border border-black/10 dark:border-white/10 bg-slate-900/5">
                    <img
                      src={safeMedia.url}
                      alt={item.title}
                      loading="lazy"
                      className="w-full max-h-72 object-cover"
                    />
                  </div>
                )}
                {safeMedia.valid && safeMedia.url && safeMedia.mediaType === 'video' && (
                  <div className="overflow-hidden rounded-xl border border-black/10 dark:border-white/10 bg-black">
                    <video
                      src={safeMedia.url}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full max-h-80 bg-black"
                    />
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* HAH?! ARCADE & TV Launch Banner */}
      <section className="rounded-3xl bg-[#111827] text-white border-2 border-[#111827] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden hah-card-shadow-dark">
        <div
          aria-hidden="true"
          className="absolute -right-12 -top-12 w-40 h-40 rounded-full bg-[#A855F7]/30 pointer-events-none"
        />
        <div className="relative z-10 flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FACC15] text-[#111827] border-2 border-white flex items-center justify-center shrink-0">
            <Gamepad2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold tracking-[0.18em] text-[#FACC15]">
              BARU · PLAY. COMPETE. HAVE FUN.
            </p>
            <h2 className="font-display font-extrabold text-lg sm:text-xl leading-tight">
              HAH?! ARCADE — 14 Mini-Game & HAH?! TV
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              Main Catur AI Expert, Duel XO, Connect, Checkers, Sudoku, 2048, dan tonton live di layar Smart TV.
            </p>
          </div>
        </div>
        <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('arcade')}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm px-5 py-2.5 border-2 border-[#111827] cursor-pointer"
          >
            <Gamepad2 className="w-4 h-4" />
            Buka Arcade
          </button>
          <button
            type="button"
            onClick={() => onNavigate('tv')}
            className="inline-flex items-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm px-4 py-2.5 border border-white/20 cursor-pointer"
          >
            <Tv className="w-4 h-4 text-[#FACC15]" />
            HAH?! TV
          </button>
        </div>
      </section>

      {/* Featured Modes Preview */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display font-extrabold text-xl md:text-2xl text-slate-900 dark:text-white">
              Pilih Cara Mainmu
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Mulai dari 13 kategori kuis sampai tebak bendera seluruh dunia.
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
                5–30 Soal · Timer Opsional
              </p>
              <h3 className="mt-1 font-display font-extrabold text-lg text-slate-900 dark:text-white">
                Solo Quiz
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 flex-1">
                Campuran 13 kategori dengan tingkat kesulitan bertahap dan bonus kecepatan.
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

      {/* Quick Explore Strip: World Challenge & Bank Soal */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('world')}
          className="text-left rounded-3xl bg-cyan-50 dark:bg-cyan-950/35 border-2 border-cyan-600/40 dark:border-cyan-700 p-5 flex items-center gap-4 hover:-translate-y-0.5 transition-transform cursor-pointer"
        >
          <div className="w-12 h-12 rounded-2xl bg-cyan-600 text-white border-2 border-slate-900 flex items-center justify-center shrink-0">
            <Globe className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
              World Challenge · 195 Negara
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              Tebak bendera, ibu kota, dan jelajahi atlas interaktif 6 benua offline.
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-cyan-700 dark:text-cyan-300 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('bookmarks')}
          className="text-left rounded-3xl bg-amber-50 dark:bg-amber-950/35 border-2 border-amber-500/40 dark:border-amber-700 p-5 flex items-center gap-4 hover:-translate-y-0.5 transition-transform cursor-pointer"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#FACC15] text-[#111827] border-2 border-slate-900 flex items-center justify-center shrink-0">
            <Bookmark className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
              Bank Soal & Favorit ({progress.bookmarkedIds.length})
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              Cari, filter, baca pembahasan, dan latihan ulang soal yang kamu simpan.
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0" />
        </button>
      </section>
    </div>
  );
};
