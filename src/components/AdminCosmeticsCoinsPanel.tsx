import React, { useEffect, useMemo, useState } from 'react';
import {
  Coins,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import { PublicProfile } from '../types';
import { CosmeticSlot } from '../game/upgradeStore';
import {
  adjustUserCoinsAdmin,
  CustomCosmeticDoc,
  deleteCustomCosmeticAdmin,
  saveCustomCosmeticAdmin,
  subscribeCustomCosmetics,
  uploadCosmeticFrameImage,
} from '../lib/cosmeticsService';
import { AvatarBadge } from './AvatarBadge';

interface AdminCosmeticsCoinsPanelProps {
  adminUid: string;
  adminName: string;
  topPlayers: PublicProfile[];
  onNotice: (msg: string) => void;
}

const FRAME_STYLE_PRESETS = [
  { label: 'Emas Bersinar', cls: 'ring-4 ring-[#FACC15] shadow-[0_0_20px_rgba(250,204,21,0.7)]', hex: '#FACC15' },
  { label: 'Biru Neon', cls: 'ring-4 ring-[#2563EB] shadow-[0_0_20px_rgba(37,99,235,0.7)]', hex: '#2563EB' },
  { label: 'Ungu Kosmik', cls: 'ring-4 ring-[#A855F7] shadow-[0_0_20px_rgba(168,85,247,0.7)]', hex: '#A855F7' },
  { label: 'Pink Retro', cls: 'ring-4 ring-[#FF5C8A] shadow-[0_0_20px_rgba(255,92,138,0.7)]', hex: '#FF5C8A' },
  { label: 'Pelangi Gradient', cls: 'bg-gradient-to-tr from-pink-500 via-yellow-400 to-cyan-400 p-[5px] shadow-[0_0_22px_rgba(236,72,153,0.6)]', hex: '#EC4899' },
  { label: 'Api Inferno', cls: 'bg-gradient-to-tr from-red-600 via-orange-500 to-yellow-400 p-[5px] shadow-[0_0_22px_rgba(249,115,22,0.7)]', hex: '#F97316' },
];

const TV_THEME_PRESETS = [
  { label: 'Studio Midnight', cls: 'bg-gradient-to-br from-slate-950 via-blue-950 to-purple-950 text-yellow-200', hex: '#2563EB' },
  { label: 'Merah Turnamen', cls: 'bg-gradient-to-br from-red-950 via-rose-950 to-slate-950 text-amber-100', hex: '#EF4444' },
  { label: 'Zamrud Esports', cls: 'bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950 text-emerald-100', hex: '#10B981' },
  { label: 'Emas Mewah', cls: 'bg-gradient-to-br from-neutral-950 via-yellow-950 to-stone-950 text-yellow-300', hex: '#FACC15' },
];

const PROFILE_THEME_PRESETS = [
  { label: 'Biru Lembut', cls: 'bg-gradient-to-r from-blue-50 via-white to-indigo-50 dark:from-blue-950/60 dark:via-slate-900 dark:to-indigo-950/50', hex: '#2563EB' },
  { label: 'Ungu Pink', cls: 'bg-gradient-to-r from-purple-50 via-white to-pink-50 dark:from-purple-950/60 dark:via-slate-900 dark:to-pink-950/50', hex: '#A855F7' },
  { label: 'Emas Hangat', cls: 'bg-gradient-to-r from-amber-50 via-white to-yellow-50 dark:from-amber-950/50 dark:via-slate-900 dark:to-yellow-950/40', hex: '#F59E0B' },
  { label: 'Gelap Neon', cls: 'bg-gradient-to-r from-slate-900 via-indigo-950 to-purple-950 text-white', hex: '#6366F1' },
];

const BADGE_PRESETS = [
  { label: 'Emas Hitam', cls: 'bg-[#FACC15] text-[#111827]', hex: '#FACC15' },
  { label: 'Biru Kuning', cls: 'bg-[#2563EB] text-[#FACC15]', hex: '#2563EB' },
  { label: 'Ungu Putih', cls: 'bg-[#A855F7] text-white', hex: '#A855F7' },
  { label: 'Pink Neon', cls: 'bg-[#FF5C8A] text-white', hex: '#FF5C8A' },
  { label: 'Hijau Zamrud', cls: 'bg-emerald-600 text-white', hex: '#10B981' },
];

export const AdminCosmeticsCoinsPanel: React.FC<AdminCosmeticsCoinsPanelProps> = ({
  adminUid,
  adminName,
  topPlayers,
  onNotice,
}) => {
  const [items, setItems] = useState<CustomCosmeticDoc[]>([]);
  const [slot, setSlot] = useState<CosmeticSlot>('frame');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState(300);
  const [badgeText, setBadgeText] = useState('');
  const [accentHex, setAccentHex] = useState('#FACC15');
  const [previewClass, setPreviewClass] = useState(FRAME_STYLE_PRESETS[0].cls);
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Coin Manager
  const [searchQuery, setSearchQuery] = useState('');
  const [manualUid, setManualUid] = useState('');
  const [coinAmount, setCoinAmount] = useState(500);
  const [grantBusy, setGrantBusy] = useState(false);

  useEffect(() => {
    const unsub = subscribeCustomCosmetics(setItems);
    return unsub;
  }, []);

  useEffect(() => {
    if (slot === 'frame') {
      setPreviewClass(FRAME_STYLE_PRESETS[0].cls);
      setAccentHex(FRAME_STYLE_PRESETS[0].hex);
    } else if (slot === 'tv_theme') {
      setPreviewClass(TV_THEME_PRESETS[0].cls);
      setAccentHex(TV_THEME_PRESETS[0].hex);
    } else if (slot === 'profile_theme') {
      setPreviewClass(PROFILE_THEME_PRESETS[0].cls);
      setAccentHex(PROFILE_THEME_PRESETS[0].hex);
    } else {
      setPreviewClass(BADGE_PRESETS[0].cls);
      setAccentHex(BADGE_PRESETS[0].hex);
    }
  }, [slot]);

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const tempId = `frame_${Date.now().toString(36)}`;
      const url = await uploadCosmeticFrameImage(file, tempId);
      setImageUrl(url);
      onNotice('Gambar bingkai berhasil diunggah!');
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal mengunggah gambar bingkai.');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateCosmetic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      onNotice('Isi nama kosmetik terlebih dahulu.');
      return;
    }
    if (slot === 'chat_badge' && !badgeText.trim()) {
      onNotice('Isi teks badge chat (misal: VIP, PRO, BOSS).');
      return;
    }
    setSaving(true);
    try {
      await saveCustomCosmeticAdmin({
        slot,
        name: name.trim(),
        description: description.trim() || `Koleksi resmi dibuat oleh ${adminName}.`,
        price,
        previewClass,
        accentHex,
        badgeText: slot === 'chat_badge' ? badgeText.trim() : '',
        imageUrl: slot === 'frame' ? imageUrl : '',
        createdByUid: adminUid,
      });
      setName('');
      setDescription('');
      setBadgeText('');
      setImageUrl('');
      onNotice('Kosmetik baru berhasil diterbitkan ke Toko Koin!');
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal menyimpan kosmetik.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCosmetic = async (id: string, title: string) => {
    try {
      await deleteCustomCosmeticAdmin(id);
      onNotice(`Kosmetik "${title}" dihapus dari toko.`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal menghapus kosmetik.');
    }
  };

  const handleAdjustCoins = async (targetUid: string, targetLabel: string, delta: number) => {
    if (!targetUid.trim()) {
      onNotice('Masukkan UID pengguna terlebih dahulu.');
      return;
    }
    setGrantBusy(true);
    try {
      const nextCoins = await adjustUserCoinsAdmin({ targetUid: targetUid.trim(), delta });
      onNotice(
        `Koin ${targetLabel} berhasil diubah (${delta >= 0 ? '+' : ''}${delta.toLocaleString('id-ID')}) → Saldo baru: ${nextCoins.toLocaleString('id-ID')} koin!`
      );
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Gagal mengubah saldo koin pengguna.');
    } finally {
      setGrantBusy(false);
    }
  };

  const filteredPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = topPlayers.slice(0, 60);
    if (!q) return base.slice(0, 12);
    return base.filter(
      (p) =>
        (p.displayName || '').toLowerCase().includes(q) ||
        (p.uid || '').toLowerCase().includes(q)
    );
  }, [topPlayers, searchQuery]);

  const activePresets =
    slot === 'frame'
      ? FRAME_STYLE_PRESETS
      : slot === 'tv_theme'
        ? TV_THEME_PRESETS
        : slot === 'profile_theme'
          ? PROFILE_THEME_PRESETS
          : BADGE_PRESETS;

  return (
    <div className="space-y-6">
      {/* 1. KELOLA KOIN PENGGUNA (TERMASUK DIRI SENDIRI) */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-5 hah-card-shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] inline-flex items-center justify-center">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
                Kelola Koin Pengguna (Termasuk Diri Sendiri)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tambah atau kurangi koin akun mana pun secara instan &amp; tersinkron real-time ke Toko Koin.
              </p>
            </div>
          </div>
        </div>

        {/* Quick Self Grant */}
        <div className="rounded-2xl bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-950/40 dark:to-yellow-950/30 border border-amber-300 dark:border-amber-700 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                Akun Saya ({adminName})
              </p>
              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate max-w-[240px]">
                UID: {adminUid}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[100, 500, 1000, 5000].map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={grantBusy}
                onClick={() => handleAdjustCoins(adminUid, 'Anda', amt)}
                className="rounded-xl bg-[#111827] text-[#FACC15] text-xs font-extrabold px-3 py-2 cursor-pointer hover:opacity-90 disabled:opacity-45"
              >
                +{amt.toLocaleString('id-ID')}
              </button>
            ))}
          </div>
        </div>

        {/* Manual UID Grant */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div className="md:col-span-2 space-y-1">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              UID Pengguna Manual
            </label>
            <input
              type="text"
              value={manualUid}
              onChange={(e) => setManualUid(e.target.value)}
              placeholder="Tempel UID pengguna..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Jumlah (+/-)
            </label>
            <input
              type="number"
              value={coinAmount}
              onChange={(e) => setCoinAmount(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm font-bold text-slate-900 dark:text-white"
            />
          </div>
          <button
            type="button"
            disabled={grantBusy || !manualUid.trim() || !coinAmount}
            onClick={() => handleAdjustCoins(manualUid, manualUid.slice(0, 8), coinAmount)}
            className="rounded-xl bg-[#2563EB] text-white text-sm font-extrabold py-2.5 px-4 cursor-pointer disabled:opacity-45"
          >
            Terapkan Koin
          </button>
        </div>

        {/* Players List */}
        <div className="space-y-3">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama atau UID pemain..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden">
            {filteredPlayers.length === 0 ? (
              <p className="p-4 text-xs text-slate-500">Belum ada data pemain termuat.</p>
            ) : (
              filteredPlayers.map((p) => (
                <div
                  key={p.uid}
                  className="p-3 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AvatarBadge avatarId={p.avatarId} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {p.displayName} {p.uid === adminUid ? '(Anda)' : ''}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 truncate">{p.uid}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={grantBusy}
                      onClick={() => handleAdjustCoins(p.uid, p.displayName, -200)}
                      className="rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 text-xs font-bold px-2.5 py-1.5 cursor-pointer"
                    >
                      -200
                    </button>
                    <button
                      type="button"
                      disabled={grantBusy}
                      onClick={() => handleAdjustCoins(p.uid, p.displayName, 200)}
                      className="rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold px-2.5 py-1.5 cursor-pointer"
                    >
                      +200
                    </button>
                    <button
                      type="button"
                      disabled={grantBusy}
                      onClick={() => handleAdjustCoins(p.uid, p.displayName, 1000)}
                      className="rounded-lg bg-[#FACC15] text-[#111827] text-xs font-extrabold px-2.5 py-1.5 cursor-pointer"
                    >
                      +1.000
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 2. UPLOAD / TAMBAH KOSMETIK BARU */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 space-y-5 hah-card-shadow-soft">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#A855F7] text-white inline-flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
              Upload Bingkai, Tema &amp; Badge Baru
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Upload gambar PNG/WebP bingkai avatar transparan atau tambahkan tema/badge baru langsung ke Toko Koin.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateCosmetic} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Kategori</label>
              <select
                value={slot}
                onChange={(e) => setSlot(e.target.value as CosmeticSlot)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-bold text-slate-900 dark:text-white"
              >
                <option value="frame">Bingkai Avatar</option>
                <option value="tv_theme">Tema TV</option>
                <option value="profile_theme">Tema Profil</option>
                <option value="chat_badge">Badge Chat</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Nama Item</label>
              <input
                type="text"
                maxLength={48}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Bingkai Naga Emas"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Harga (Koin)</label>
              <input
                type="number"
                min={0}
                max={100000}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-bold text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Deskripsi Singkat</label>
              <input
                type="text"
                maxLength={140}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Penjelasan tampilan item di toko..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            {slot === 'chat_badge' ? (
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Teks Badge</label>
                <input
                  type="text"
                  maxLength={16}
                  value={badgeText}
                  onChange={(e) => setBadgeText(e.target.value.toUpperCase())}
                  placeholder="Contoh: JUARA 2026"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-extrabold uppercase text-slate-900 dark:text-white"
                />
              </div>
            ) : slot === 'frame' ? (
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Upload Gambar Bingkai (PNG/WebP transparan, opsional)
                </label>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-[#FACC15] text-white dark:text-[#111827] text-xs font-bold px-3.5 py-2.5 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    {uploading ? 'Mengunggah...' : 'Pilih Gambar'}
                    <input
                      type="file"
                      accept="image/png,image/webp,image/jpeg"
                      disabled={uploading}
                      onChange={handleImageFile}
                      className="hidden"
                    />
                  </label>
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="text-xs font-bold text-rose-600 cursor-pointer"
                    >
                      Hapus Gambar
                    </button>
                  )}
                </div>
              </div>
            ) : null}
          </div>

          {/* Style Presets */}
          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">Pilih Gaya Visual</span>
            <div className="flex flex-wrap gap-2">
              {activePresets.map((pr) => (
                <button
                  key={pr.label}
                  type="button"
                  onClick={() => {
                    setPreviewClass(pr.cls);
                    setAccentHex(pr.hex);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold border-2 cursor-pointer ${
                    previewClass === pr.cls
                      ? 'border-[#2563EB] bg-blue-50 dark:bg-blue-950/50 text-[#2563EB]'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {pr.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Preview */}
          <div className="rounded-2xl bg-slate-100 dark:bg-slate-800/70 p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {slot === 'frame' && (
                <div className={`relative rounded-2xl p-1 ${previewClass}`}>
                  <AvatarBadge avatarId="petir" size="lg" />
                  {imageUrl && (
                    <img
                      src={imageUrl}
                      alt="Preview bingkai"
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none rounded-2xl"
                    />
                  )}
                </div>
              )}
              {slot === 'tv_theme' && (
                <div className={`w-48 h-16 rounded-xl p-2.5 flex flex-col justify-between ${previewClass}`}>
                  <span className="text-[10px] font-bold uppercase opacity-75">Preview TV</span>
                  <span className="font-display font-extrabold text-sm">1.250 Poin</span>
                </div>
              )}
              {slot === 'profile_theme' && (
                <div className={`w-48 h-16 rounded-xl p-2.5 flex items-center gap-2 border border-slate-300 dark:border-slate-600 ${previewClass}`}>
                  <AvatarBadge avatarId="petir" size="sm" />
                  <span className="text-xs font-bold truncate">{name || 'Profil'}</span>
                </div>
              )}
              {slot === 'chat_badge' && (
                <span className={`px-3 py-1 rounded-lg text-xs font-extrabold ${previewClass}`}>
                  {badgeText || 'BADGE'}
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#A855F7] text-white text-sm font-extrabold px-5 py-2.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Terbitkan ke Toko'}
            </button>
          </div>
        </form>

        {/* Published Admin Items List */}
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Kosmetik Buatan Admin ({items.length})
          </h3>
          {items.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada kosmetik unggahan admin.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-700 p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{item.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {item.slot} · {item.price.toLocaleString('id-ID')} koin
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCosmetic(item.id, item.name)}
                    aria-label={`Hapus ${item.name}`}
                    className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
