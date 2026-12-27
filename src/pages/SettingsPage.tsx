import React, { useState } from 'react';
import {
  Bell,
  Eye,
  Film,
  Globe,
  HelpCircle,
  LayoutGrid,
  Moon,
  Music,
  RefreshCw,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  Tv,
  Type,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PageRoute, PlayerProgress } from '../types';
import { AppSettings } from '../game/storage';
import {
  BACKGROUND_MUSIC_TRACKS,
  invalidateCustomMusicUrl,
  playCorrectSound,
} from '../game/sound';
import {
  deleteCustomMusicFile,
  saveCustomMusicFile,
} from '../game/customMusicStore';
import {
  getAutoplayIntroPreference,
  setAutoplayIntroPreference,
} from '../game/openingTimeline';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface SettingsPageProps {
  settings: AppSettings;
  progress: PlayerProgress;
  isOnline: boolean;
  isSignedIn: boolean;
  syncing: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSyncNow: () => void;
  onResetProgress: () => void;
  onNavigate: (route: PageRoute) => void;
  onOpenTutorial?: () => void;
  onOpenIntro?: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  progress,
  isOnline,
  isSignedIn,
  syncing,
  onUpdateSettings,
  onSyncNow,
  onResetProgress,
  onNavigate,
  onOpenTutorial,
  onOpenIntro,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [autoplayIntro, setAutoplayIntro] = useState(() => getAutoplayIntroPreference());
  const [musicStatus, setMusicStatus] = useState('');

  const handleUploadCustomMusic = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const saved = await saveCustomMusicFile(file);
      invalidateCustomMusicUrl();
      onUpdateSettings({
        musicEnabled: true,
        musicTrack: 'custom',
        customMusicName: saved.name,
      });
      setMusicStatus(`Musik "${saved.name}" tersimpan & diputar!`);
    } catch (err) {
      setMusicStatus(err instanceof Error ? err.message : 'Gagal menyimpan file audio.');
    }
  };

  const handleRemoveCustomMusic = async () => {
    await deleteCustomMusicFile();
    invalidateCustomMusicUrl();
    onUpdateSettings({
      customMusicName: '',
      musicTrack: settings.musicTrack === 'custom' ? 'chill' : settings.musicTrack,
    });
    setMusicStatus('File musik custom dihapus.');
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl md:text-3xl text-slate-900 dark:text-white">
          Pengaturan
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Atur tema, suara, musik latar, animasi, bahasa, dan sinkronisasi progres.
        </p>
      </div>

      {/* Appearance & Audio */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800 hah-card-shadow-soft">
        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {settings.theme === 'dark' ? (
              <Moon className="w-5 h-5 text-[#FACC15]" />
            ) : (
              <Sun className="w-5 h-5 text-[#2563EB]" />
            )}
            <div>
              <p className="font-bold text-sm text-slate-900 dark:text-white">Tema Tampilan</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Saat ini: {settings.theme === 'dark' ? 'Mode Gelap' : 'Mode Terang'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
            }
            className="rounded-xl bg-slate-900 dark:bg-[#FACC15] text-white dark:text-[#111827] text-xs font-bold px-4 py-2.5 cursor-pointer whitespace-nowrap"
          >
            {settings.theme === 'dark' ? 'Pakai Terang' : 'Pakai Gelap'}
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {settings.soundEnabled ? (
              <Volume2 className="w-5 h-5 text-emerald-600" />
            ) : (
              <VolumeX className="w-5 h-5 text-slate-400" />
            )}
            <div>
              <p className="font-bold text-sm text-slate-900 dark:text-white">Efek Suara</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bunyi benar, salah, combo, dan hitung mundur.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {settings.soundEnabled && (
              <button
                type="button"
                onClick={() => playCorrectSound(true, 3)}
                className="rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold px-3 py-2 cursor-pointer"
              >
                Tes
              </button>
            )}
            <button
              type="button"
              onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
              className={`rounded-xl text-xs font-bold px-4 py-2.5 cursor-pointer whitespace-nowrap ${
                settings.soundEnabled
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {settings.soundEnabled ? 'Aktif' : 'Bisu'}
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Music className="w-5 h-5 text-[#A855F7]" />
              <div>
                <p className="font-bold text-sm text-slate-900 dark:text-white">Musik Latar</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pilih 5 musik bawaan atau upload lagu MP3/WAV/OGG sendiri (tersimpan lokal di browser).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ musicEnabled: !settings.musicEnabled })}
              className={`rounded-xl text-xs font-bold px-4 py-2.5 cursor-pointer whitespace-nowrap ${
                settings.musicEnabled
                  ? 'bg-[#A855F7] text-white'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {settings.musicEnabled ? 'Aktif' : 'Mati'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {BACKGROUND_MUSIC_TRACKS.map((t) => {
              const selected = (settings.musicTrack ?? 'chill') === t.id;
              const disabledCustom = t.id === 'custom' && !settings.customMusicName;
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={disabledCustom}
                  onClick={() => onUpdateSettings({ musicTrack: t.id, musicEnabled: true })}
                  className={`text-left rounded-xl border p-2.5 transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    selected
                      ? 'bg-purple-50 dark:bg-purple-950/50 border-[#A855F7] text-slate-900 dark:text-white'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <p className="text-xs font-extrabold truncate">{t.label}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {t.id === 'custom' && settings.customMusicName ? settings.customMusicName : t.desc}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 min-w-[180px] flex-1">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                Volume {settings.musicVolume ?? 65}%
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={settings.musicVolume ?? 65}
                onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) })}
                aria-label="Volume musik latar"
                className="w-full accent-[#A855F7]"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-[#FACC15] text-white dark:text-[#111827] text-xs font-bold px-3.5 py-2 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload Musik
                <input
                  type="file"
                  accept="audio/*,.mp3,.wav,.ogg,.m4a"
                  onChange={handleUploadCustomMusic}
                  className="hidden"
                />
              </label>
              {settings.customMusicName && (
                <button
                  type="button"
                  onClick={handleRemoveCustomMusic}
                  aria-label="Hapus musik custom"
                  className="rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 p-2 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {musicStatus && (
            <p className="text-xs font-semibold text-[#A855F7] dark:text-purple-300">{musicStatus}</p>
          )}
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-[#FACC15]" />
            <div>
              <p className="font-bold text-sm text-slate-900 dark:text-white">Efek Animasi</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Matikan jika perangkat terasa berat atau ingin hemat baterai.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSettings({ animationsEnabled: !settings.animationsEnabled })}
            className={`rounded-xl text-xs font-bold px-4 py-2.5 cursor-pointer whitespace-nowrap ${
              settings.animationsEnabled
                ? 'bg-[#2563EB] text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {settings.animationsEnabled ? 'Aktif' : 'Ringan'}
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-cyan-600" />
            <div>
              <p className="font-bold text-sm text-slate-900 dark:text-white">Bahasa Antarmuka</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bahasa utama soal adalah Indonesia. Label UI bisa disesuaikan.
              </p>
            </div>
          </div>
          <select
            value={settings.language}
            onChange={(e) => onUpdateSettings({ language: e.target.value as 'id' | 'en' })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
          >
            <option value="id">Indonesia (ID)</option>
            <option value="en">English Labels (EN)</option>
          </select>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-[#FF5C8A]" />
            <div>
              <p className="font-bold text-sm text-slate-900 dark:text-white">Pengingat Daily HAH?!</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Preferensi pengingat lokal untuk menjaga streak harianmu.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSettings({ dailyReminder: !settings.dailyReminder })}
            className={`rounded-xl text-xs font-bold px-4 py-2.5 cursor-pointer whitespace-nowrap ${
              settings.dailyReminder
                ? 'bg-[#FF5C8A] text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {settings.dailyReminder ? 'Aktif' : 'Nonaktif'}
          </button>
        </div>
      </section>

      {/* Tampilan Klasik vs Modern, Mode TV Rapi & Aksesibilitas */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800 hah-card-shadow-soft">
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <LayoutGrid className="w-5 h-5 text-[#2563EB]" />
            <div>
              <p className="font-bold text-sm text-slate-900 dark:text-white">Gaya Tampilan UI</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pilih <strong>Klasik</strong> (bawaan seperti sekarang) atau <strong>Modern</strong> (lembut & glassmorphic).
              </p>
            </div>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 shrink-0">
            <button
              type="button"
              data-testid="ui-style-classic"
              onClick={() => onUpdateSettings({ uiStyle: 'classic' })}
              className={`rounded-lg px-3.5 py-2 text-xs font-extrabold cursor-pointer transition ${
                (settings.uiStyle ?? 'classic') === 'classic'
                  ? 'bg-[#111827] text-[#FACC15] shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Klasik
            </button>
            <button
              type="button"
              data-testid="ui-style-modern"
              onClick={() => onUpdateSettings({ uiStyle: 'modern' })}
              className={`rounded-lg px-3.5 py-2 text-xs font-extrabold cursor-pointer transition ${
                settings.uiStyle === 'modern'
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Modern
            </button>
          </div>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Tv className="w-5 h-5 text-[#FACC15]" />
            <div>
              <p className="font-bold text-sm text-slate-900 dark:text-white">Tampilan Mode TV Rapi</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Layar lebar 16:9 bebas gangguan, sembunyikan footer, dan fokus remote kuning jelas.
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="tv-layout-toggle"
            onClick={() => onUpdateSettings({ tvLayout: !settings.tvLayout })}
            className={`rounded-xl text-xs font-bold px-4 py-2.5 cursor-pointer whitespace-nowrap ${
              settings.tvLayout
                ? 'bg-[#FACC15] text-[#111827] border-2 border-[#111827]'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {settings.tvLayout ? 'Aktif' : 'Nonaktif'}
          </button>
        </div>

        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Type className="w-5 h-5 text-[#A855F7]" />
            <div>
              <p className="font-bold text-sm text-slate-900 dark:text-white">Ukuran Teks</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sesuaikan kenyamanan baca di HP, laptop, atau Smart TV.
              </p>
            </div>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 shrink-0">
            {([
              { id: 'normal', label: 'Normal' },
              { id: 'large', label: 'Besar' },
              { id: 'tv', label: 'TV' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ textScale: opt.id })}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  (settings.textScale ?? 'normal') === opt.id
                    ? 'bg-[#A855F7] text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Eye className="w-5 h-5 text-emerald-600" />
            <div>
              <p className="font-bold text-sm text-slate-900 dark:text-white">Kontras Tinggi & Ramah Mata</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mempertegas batas tombol dan keterbacaan teks.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSettings({ highContrast: !settings.highContrast })}
            className={`rounded-xl text-xs font-bold px-4 py-2.5 cursor-pointer whitespace-nowrap ${
              settings.highContrast
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {settings.highContrast ? 'Aktif' : 'Normal'}
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-[#FF5C8A]" />
            <div>
              <p className="font-bold text-sm text-slate-900 dark:text-white">Kurangi Animasi (Reduced Motion)</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hentikan transisi berlebih untuk kenyamanan mata.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSettings({ reducedMotion: !settings.reducedMotion })}
            className={`rounded-xl text-xs font-bold px-4 py-2.5 cursor-pointer whitespace-nowrap ${
              settings.reducedMotion
                ? 'bg-[#FF5C8A] text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {settings.reducedMotion ? 'Aktif' : 'Normal'}
          </button>
        </div>
      </section>

      {/* PWA Install & Offline Sync */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-4 hah-card-shadow-soft">
        <div>
          <h2 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
            Aplikasi Offline (PWA)
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Pasang HAH?! di layar utama agar bisa main Solo, World Challenge, dan Bank Soal tanpa internet. Multiplayer online tidak berjalan saat offline.
          </p>
          <div className="mt-3">
            <PWAInstallButton />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-bold text-sm text-slate-900 dark:text-white">
              Sinkronisasi Skor Tertunda
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {progress.pendingSyncEntries.length} entri menunggu sinkronisasi ·{' '}
              {isOnline ? 'Terhubung internet' : 'Offline'}
            </p>
          </div>
          <button
            type="button"
            disabled={!isOnline || !isSignedIn || syncing || progress.pendingSyncEntries.length === 0}
            onClick={onSyncNow}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold px-4 py-2.5 disabled:opacity-50 cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}
          </button>
        </div>
      </section>

      {/* Help, Admin & Danger Zone */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
        {onOpenIntro && (
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Film className="w-5 h-5 text-[#FF5C8A]" />
              <div>
                <p className="font-bold text-sm text-slate-900 dark:text-white">Video Opening Website</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Putar atau unduh video intro HAH?! (1280×720 .webm) dengan musik.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const next = !autoplayIntro;
                  setAutoplayIntro(next);
                  setAutoplayIntroPreference(next);
                }}
                className={`rounded-xl text-xs font-bold px-3 py-2.5 cursor-pointer whitespace-nowrap ${
                  autoplayIntro
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                {autoplayIntro ? 'Auto: Aktif' : 'Auto: Mati'}
              </button>
              <button
                type="button"
                onClick={onOpenIntro}
                className="rounded-xl bg-[#FF5C8A] text-white text-xs font-bold px-4 py-2.5 cursor-pointer whitespace-nowrap"
              >
                Putar Video
              </button>
            </div>
          </div>
        )}

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <HelpCircle className="w-5 h-5 text-[#2563EB]" />
            <div>
              <p className="font-bold text-sm text-slate-900 dark:text-white">Bantuan, FAQ & Feedback</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Panduan cara main, aturan skor, dan kirim masukan langsung.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onOpenTutorial && (
              <button
                type="button"
                onClick={onOpenTutorial}
                className="rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold px-3.5 py-2.5 cursor-pointer"
              >
                Tutorial
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('help')}
              className="rounded-xl bg-[#2563EB] text-white text-xs font-bold px-4 py-2.5 cursor-pointer"
            >
              Buka
            </button>
          </div>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-[#A855F7]" />
            <div>
              <p className="font-bold text-sm text-slate-900 dark:text-white">Dashboard Admin</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kelola soal, database negara, Daily HAH?!, laporan, dan pengumuman.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold px-4 py-2.5 cursor-pointer"
          >
            Buka
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Trash2 className="w-5 h-5 text-rose-600" />
            <div>
              <p className="font-bold text-sm text-slate-900 dark:text-white">Reset Data Lokal</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hapus skor terbaik, XP, bookmark, dan riwayat di perangkat ini.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold px-4 py-2.5 cursor-pointer"
          >
            Reset
          </button>
        </div>
      </section>

      {confirmReset && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi reset data lokal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft">
            <h3 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
              Yakin Reset Data Lokal?
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Skor lokal, combo terbaik, XP, bookmark, dan pencapaian di browser ini akan dikembalikan ke nol.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-bold py-2.5 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="rounded-xl bg-rose-600 text-white text-sm font-bold py-2.5 cursor-pointer"
              >
                Ya, Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
