import React, { useEffect, useRef, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  ArrowLeft,
  Camera,
  Eye,
  Loader2,
  Lock,
  Save,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import type { ExtendedUserProfile, SocialLinks } from '../types/social';
import {
  DEFAULT_GRANULAR_PRIVACY,
  sanitizeUsernameSlug,
  validateAvatarUploadMeta,
  type FieldPrivacyLevel,
  type GranularPrivacySettings,
} from '../game/ecosystemLogic';
import { validateBio, validateExternalUrl } from '../game/socialValidation';
import {
  CropParams,
  loadImageElement,
  renderCroppedCompressedImage,
} from '../lib/imageUtils';
import {
  fetchGranularPrivacySettings,
  fetchSyncedAvatarUrl,
  removeCustomAvatarFromStorage,
  saveGranularPrivacySettings,
  uploadCustomAvatarToStorage,
} from '../lib/avatarStorageService';
import { upsertExtendedProfile } from '../lib/socialService';
import { AvatarBadge } from '../components/AvatarBadge';
import type { PlayerProgress } from '../types';

interface ProfileSettingsPageProps {
  user: FirebaseUser | null;
  progress: PlayerProgress;
  extendedProfile: ExtendedUserProfile | null;
  onUpdatedProfile: (next: ExtendedUserProfile) => void;
  onUpdateBasicProfile: (displayName: string, avatarId: string) => void;
  onBack: () => void;
  onViewPublicProfile: (username: string) => void;
  onShowToast: (msg: string) => void;
}

const PRIVACY_OPTIONS: Array<{ value: FieldPrivacyLevel; label: string }> = [
  { value: 'public', label: 'Publik' },
  { value: 'friends', label: 'Hanya Teman' },
  { value: 'private', label: 'Privat' },
];

const PRIVACY_FIELDS: Array<{ key: keyof GranularPrivacySettings; label: string }> = [
  { key: 'avatar', label: 'Foto / Avatar Profil' },
  { key: 'bio', label: 'Bio Profil' },
  { key: 'socialLinks', label: 'Tautan Media Sosial' },
  { key: 'onlineStatus', label: 'Status Online' },
  { key: 'matchHistory', label: 'Riwayat Pertandingan' },
  { key: 'stats', label: 'Statistik Permainan' },
];

export const ProfileSettingsPage: React.FC<ProfileSettingsPageProps> = ({
  user,
  progress,
  extendedProfile,
  onUpdatedProfile,
  onUpdateBasicProfile,
  onBack,
  onViewPublicProfile,
  onShowToast,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [displayName, setDisplayName] = useState(progress.displayName);
  const [username, setUsername] = useState(extendedProfile?.username || '');
  const [bio, setBio] = useState(extendedProfile?.bio || '');
  const [socials, setSocials] = useState<SocialLinks>(extendedProfile?.socialLinks || {});
  const [privacy, setPrivacy] = useState<GranularPrivacySettings>(DEFAULT_GRANULAR_PRIVACY);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [crop, setCrop] = useState<CropParams>({ zoom: 1, offsetX: 0, offsetY: 0 });
  const [busyAvatar, setBusyAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!user) return;
    fetchSyncedAvatarUrl(user.uid, true).then(setAvatarUrl);
    fetchGranularPrivacySettings(user.uid).then((saved) => {
      if (saved) setPrivacy({ ...DEFAULT_GRANULAR_PRIVACY, ...saved });
    });
  }, [user]);

  useEffect(() => {
    if (extendedProfile) {
      setUsername(extendedProfile.username || '');
      setBio(extendedProfile.bio || '');
      setSocials(extendedProfile.socialLinks || {});
    }
  }, [extendedProfile]);

  useEffect(() => {
    if (!loadedImg || !canvasRef.current) return;
    try {
      const { dataUrl } = renderCroppedCompressedImage(loadedImg, crop, 256, 220_000);
      const preview = new Image();
      preview.onload = () => {
        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx || !canvasRef.current) return;
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        ctx.drawImage(preview, 0, 0, canvasRef.current.width, canvasRef.current.height);
      };
      preview.src = dataUrl;
    } catch {
      // ignore transient preview failure
    }
  }, [loadedImg, crop]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 p-8 text-center space-y-3">
        <Lock className="w-10 h-10 mx-auto text-slate-400" />
        <h1 className="font-display font-extrabold text-xl">Login Diperlukan</h1>
        <p className="text-xs text-slate-500">
          Masuk dengan akun Google untuk mengatur foto profil, bio, tautan sosial, dan privasi.
        </p>
        <button type="button" onClick={onBack} className="px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer">
          Kembali ke Profil
        </button>
      </div>
    );
  }

  const handleSelectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setNotice('');
    const metaCheck = validateAvatarUploadMeta(file);
    if (!metaCheck.valid) {
      setError(metaCheck.error || 'File tidak valid.');
      return;
    }
    try {
      const img = await loadImageElement(file);
      setLoadedImg(img);
      setCrop({ zoom: 1, offsetX: 0, offsetY: 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membaca gambar.');
    }
  };

  const handleUploadAvatar = async () => {
    if (!loadedImg) return;
    setBusyAvatar(true);
    setError('');
    setNotice('');
    try {
      const { dataUrl, mimeType, sizeBytes } = renderCroppedCompressedImage(loadedImg, crop, 240, 175_000);
      const meta = await uploadCustomAvatarToStorage(user.uid, dataUrl, mimeType, sizeBytes);
      setAvatarUrl(meta.downloadUrl);
      setLoadedImg(null);
      if (extendedProfile) {
        onUpdatedProfile({ ...extendedProfile, hasCustomPhoto: true });
      }
      setNotice(
        meta.storageMode === 'storage'
          ? 'Avatar berhasil diunggah ke cloud dan disinkronkan!'
          : `Avatar berhasil disimpan & disinkronkan (${Math.round(sizeBytes / 1024)} KB terkompres otomatis).`
      );
      onShowToast('Foto profil diperbarui.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah avatar.');
    } finally {
      setBusyAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setBusyAvatar(true);
    setError('');
    try {
      await removeCustomAvatarFromStorage(user.uid);
      setAvatarUrl(null);
      setNotice('Avatar dikembalikan ke avatar default.');
    } finally {
      setBusyAvatar(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    const cleanName = displayName.trim().slice(0, 32) || progress.displayName;
    const cleanUser = sanitizeUsernameSlug(username);
    if (cleanUser.length < 3) {
      setError('Username minimal 3 karakter (huruf, angka, titik, underscore).');
      return;
    }
    const bioCheck = validateBio(bio);
    if (!bioCheck.valid) {
      setError(bioCheck.error || 'Bio tidak valid.');
      return;
    }

    const sanitizedSocials: SocialLinks = {};
    for (const key of ['instagram', 'tiktok', 'youtube', 'discord', 'website'] as const) {
      const raw = (socials[key] || '').trim();
      if (!raw) continue;
      const check = validateExternalUrl(raw, key);
      if (check.valid && check.url) {
        sanitizedSocials[key] = check.url;
      }
    }

    setSaving(true);
    try {
      onUpdateBasicProfile(cleanName, progress.avatarId);
      const nextProfile: ExtendedUserProfile = {
        ...(extendedProfile || {
          uid: user.uid,
          username: cleanUser,
          displayName: cleanName,
          avatarId: progress.avatarId,
          hasCustomPhoto: Boolean(avatarUrl),
          bio: '',
          level: 1,
          xp: progress.xp,
          unlockedAchievements: progress.unlockedAchievements,
          gamesPlayed: progress.gamesPlayed,
          totalWins: 0,
          totalCorrect: progress.totalCorrect,
          totalAnswered: progress.totalAnswered,
          bestScore: progress.bestScore,
          bestCombo: progress.bestCombo,
          dailyStreak: progress.dailyStreak,
          favoriteCategory: 'logika',
          isOnline: true,
          socialLinks: {},
          profilePrivacy: 'public',
          messagePrivacy: 'everyone',
          allowIncomingCalls: true,
          friendsOnlyVoice: false,
          visibility: {
            photo: true,
            bio: true,
            socialLinks: true,
            stats: true,
            onlineStatus: true,
            matchHistory: true,
          },
          friendCode: progress.friendCode,
        }),
        username: cleanUser,
        displayName: cleanName,
        bio: bio.trim().slice(0, 160),
        socialLinks: sanitizedSocials,
        hasCustomPhoto: Boolean(avatarUrl),
      };

      await upsertExtendedProfile(nextProfile);
      await saveGranularPrivacySettings(user.uid, privacy);
      onUpdatedProfile(nextProfile);
      setNotice('Pengaturan profil & privasi berhasil disimpan.');
      onShowToast('Profil berhasil disimpan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan profil.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali
        </button>
        {username.trim().length >= 3 && (
          <button
            type="button"
            onClick={() => onViewPublicProfile(sanitizeUsernameSlug(username))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111827] text-[#FACC15] text-xs font-bold cursor-pointer"
          >
            <Eye className="w-4 h-4" /> Preview Profil Publik
          </button>
        )}
      </header>

      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-4">
        <h1 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white flex items-center gap-2">
          <Camera className="w-6 h-6 text-[#2563EB]" /> Pengaturan Profil & Avatar
        </h1>
        <p className="text-xs text-slate-500">
          Pilih foto langsung dari galeri (maks. 5 MB, JPG/PNG/WebP). Foto dipotong persegi & dikompres otomatis agar tampil di seluruh halaman.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 border border-slate-200 dark:border-slate-700">
          <AvatarBadge avatarId={progress.avatarId} photoUrl={avatarUrl} size="xl" online />
          <div className="flex-1 text-center sm:text-left space-y-2">
            <p className="font-display font-bold text-base text-slate-900 dark:text-white">
              {displayName || progress.displayName}
            </p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleSelectFile}
              />
              <button
                type="button"
                disabled={busyAvatar}
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" /> {avatarUrl ? 'Ganti Avatar' : 'Pilih dari Galeri'}
              </button>
              {avatarUrl && (
                <button
                  type="button"
                  disabled={busyAvatar}
                  onClick={handleRemoveAvatar}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Gunakan Default
                </button>
              )}
            </div>
          </div>
        </div>

        {loadedImg && (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <canvas
                ref={canvasRef}
                width={160}
                height={160}
                className="w-40 h-40 rounded-2xl border-2 border-slate-900 bg-slate-900 shrink-0"
              />
              <div className="flex-1 w-full space-y-2 text-xs">
                <label className="block space-y-1">
                  <span className="font-semibold flex items-center gap-1">
                    <ZoomIn className="w-3.5 h-3.5" /> Zoom ({crop.zoom.toFixed(1)}x)
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={crop.zoom}
                    onChange={(e) => setCrop((c) => ({ ...c, zoom: Number(e.target.value) }))}
                    className="w-full accent-[#2563EB]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold">Geser Kiri / Kanan</span>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={crop.offsetX}
                    onChange={(e) => setCrop((c) => ({ ...c, offsetX: Number(e.target.value) }))}
                    className="w-full accent-[#2563EB]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold">Geser Atas / Bawah</span>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={crop.offsetY}
                    onChange={(e) => setCrop((c) => ({ ...c, offsetY: Number(e.target.value) }))}
                    className="w-full accent-[#2563EB]"
                  />
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLoadedImg(null)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs font-bold cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Batal
              </button>
              <button
                type="button"
                disabled={busyAvatar}
                onClick={handleUploadAvatar}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {busyAvatar && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Simpan Avatar
              </button>
            </div>
          </div>
        )}
      </section>

      <form
        onSubmit={handleSaveSettings}
        className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6 space-y-5"
      >
        <div className="grid sm:grid-cols-2 gap-4 text-xs">
          <label className="block space-y-1">
            <span className="font-bold text-slate-700 dark:text-slate-200">Nama Tampilan</span>
            <input
              type="text"
              maxLength={32}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2.5"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-bold text-slate-700 dark:text-slate-200">Username Unik</span>
            <input
              type="text"
              maxLength={24}
              value={username}
              onChange={(e) => setUsername(sanitizeUsernameSlug(e.target.value))}
              placeholder="mis. venn_hah"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2.5 font-mono"
            />
          </label>
        </div>

        <label className="block space-y-1 text-xs">
          <span className="font-bold text-slate-700 dark:text-slate-200">
            Bio ({bio.length}/160)
          </span>
          <textarea
            maxLength={160}
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Ceritakan sedikit tentang gaya mainmu..."
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2.5"
          />
        </label>

        <div className="space-y-2">
          <h2 className="font-display font-bold text-sm text-slate-900 dark:text-white">
            Tautan Media Sosial (Opsional)
          </h2>
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            {(['instagram', 'tiktok', 'youtube', 'discord', 'website'] as const).map((k) => (
              <label key={k} className="block space-y-1">
                <span className="font-semibold capitalize text-slate-600 dark:text-slate-300">{k}</span>
                <input
                  type="text"
                  value={socials[k] || ''}
                  onChange={(e) => setSocials((s) => ({ ...s, [k]: e.target.value }))}
                  placeholder={k === 'discord' ? 'username#0000' : `https://...`}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <h2 className="font-display font-bold text-sm text-slate-900 dark:text-white">
            Kontrol Privasi per Bagian
          </h2>
          <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
            {PRIVACY_FIELDS.map(({ key, label }) => (
              <label
                key={key}
                className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2.5 border border-slate-200 dark:border-slate-700"
              >
                <span className="font-semibold text-slate-700 dark:text-slate-200">{label}</span>
                <select
                  value={privacy[key]}
                  onChange={(e) =>
                    setPrivacy((p) => ({ ...p, [key]: e.target.value as FieldPrivacyLevel }))
                  }
                  className="rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 px-2 py-1 text-xs font-bold"
                >
                  {PRIVACY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </div>

        {error && <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{error}</p>}
        {notice && <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{notice}</p>}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#2563EB] text-white text-sm font-bold border-2 border-slate-900 cursor-pointer disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Simpan Pengaturan Profil
        </button>
      </form>
    </div>
  );
};
