import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  Gift,
  MessageSquare,
  PackageOpen,
  ShieldCheck,
  Sparkles,
  Tv,
  Type,
  User,
  Wand2,
} from 'lucide-react';
import {
  buyCosmeticItem,
  buyCustomBadge,
  CosmeticItem,
  CosmeticSlot,
  CosmeticWallet,
  CUSTOM_BADGE_ANIMATIONS,
  CUSTOM_BADGE_ID,
  CUSTOM_BADGE_PRICE,
  CustomBadgeAnimation,
  equipCosmeticItem,
  getAllCosmetics,
  getCustomBadgeAnimClass,
  saveCosmeticWallet,
} from '../game/upgradeStore';
import { subscribeCustomCosmetics, syncPublicAppearanceToCloud, syncWalletToCloud } from '../lib/cosmeticsService';
import { AvatarBadge } from '../components/AvatarBadge';
import { MysteryBoxPanel } from '../components/MysteryBoxPanel';
import {
  ENTRANCE_EFFECTS,
  ExtraAppearancePrefs,
  loadExtraAppearance,
  NAME_STYLES,
  saveExtraAppearance,
} from '../game/featuresStore';

interface CosmeticShopPageProps {
  wallet: CosmeticWallet;
  displayName: string;
  avatarId: string;
  photoUrl?: string | null;
  userUid?: string;
  onWalletChange: (next: CosmeticWallet) => void;
  onBack: () => void;
  onShowToast?: (msg: string) => void;
  onOpenSpinWheel?: () => void;
  canSpinDaily?: boolean;
}

const SLOT_TABS: Array<{ id: CosmeticSlot; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'frame', label: 'Bingkai Avatar', Icon: User },
  { id: 'tv_theme', label: 'Tema TV', Icon: Tv },
  { id: 'profile_theme', label: 'Tema Profil', Icon: Sparkles },
  { id: 'chat_badge', label: 'Badge Chat', Icon: MessageSquare },
];

const BADGE_BG_PRESETS = ['#111827', '#2563EB', '#A855F7', '#FF5C8A', '#FACC15', '#10B981', '#EF4444', '#06B6D4'];
const BADGE_TEXT_PRESETS = ['#FFFFFF', '#FACC15', '#111827', '#67E8F9', '#FDE047'];

type AnimFilter = 'all' | 'animated' | 'static';

export const CosmeticShopPage: React.FC<CosmeticShopPageProps> = ({
  wallet,
  displayName,
  avatarId,
  photoUrl,
  userUid,
  onWalletChange,
  onBack,
  onShowToast,
  onOpenSpinWheel,
  canSpinDaily = false,
}) => {
  const [section, setSection] = useState<'catalog' | 'gacha' | 'effects'>('catalog');
  const [slot, setSlot] = useState<CosmeticSlot>('frame');
  const [animFilter, setAnimFilter] = useState<AnimFilter>('all');
  const [adminCosmetics, setAdminCosmetics] = useState<CosmeticItem[]>([]);
  const [extraPrefs, setExtraPrefs] = useState<ExtraAppearancePrefs>(() => loadExtraAppearance());
  const [titleDraft, setTitleDraft] = useState<string>(() => loadExtraAppearance().customTitle || '');

  // Custom badge creator state
  const [customText, setCustomText] = useState(wallet.customBadge?.text || '');
  const [customBgHex, setCustomBgHex] = useState(wallet.customBadge?.bgHex || '#111827');
  const [customTextHex, setCustomTextHex] = useState(wallet.customBadge?.textHex || '#FACC15');
  const [customAnim, setCustomAnim] = useState<CustomBadgeAnimation>(wallet.customBadge?.animation || 'shimmer');

  useEffect(() => {
    const unsub = subscribeCustomCosmetics((items) => setAdminCosmetics(items));
    return unsub;
  }, []);

  const allItems = useMemo(() => getAllCosmetics(adminCosmetics), [adminCosmetics]);
  const items = useMemo(
    () =>
      allItems.filter((c) => {
        if (c.slot !== slot) return false;
        if (animFilter === 'animated') return Boolean(c.isAnimated);
        if (animFilter === 'static') return !c.isAnimated;
        return true;
      }),
    [allItems, slot, animFilter]
  );
  const animatedCountInSlot = useMemo(
    () => allItems.filter((c) => c.slot === slot && Boolean(c.isAnimated)).length,
    [allItems, slot]
  );
  const staticCountInSlot = useMemo(
    () => allItems.filter((c) => c.slot === slot && !c.isAnimated).length,
    [allItems, slot]
  );

  const commitWallet = (next: CosmeticWallet) => {
    saveCosmeticWallet(next);
    onWalletChange(next);
    if (userUid) {
      void syncWalletToCloud(userUid, next);
    }
  };

  const handleBuy = (id: string, name: string) => {
    const res = buyCosmeticItem(wallet, id, adminCosmetics);
    if (!res.ok) {
      onShowToast?.(res.reason || 'Koin belum cukup.');
      return;
    }
    commitWallet(res.wallet);
    onShowToast?.(`${name} berhasil dibeli & langsung dipakai!`);
  };

  const handleEquip = (id: string, name: string) => {
    const next = equipCosmeticItem(wallet, id, adminCosmetics);
    commitWallet(next);
    onShowToast?.(`${name} sedang digunakan.`);
  };

  const handleBuyCustomBadge = (e: React.FormEvent) => {
    e.preventDefault();
    const res = buyCustomBadge(wallet, {
      text: customText,
      bgHex: customBgHex,
      textHex: customTextHex,
      animation: customAnim,
    });
    if (!res.ok) {
      onShowToast?.(res.reason || 'Gagal membuat badge custom.');
      return;
    }
    commitWallet(res.wallet);
    onShowToast?.(`Badge custom "${res.wallet.customBadge?.text}" aktif!`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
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
              Toko Koin &amp; Kosmetik
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              100% Non-Pay-to-Win · {allItems.length} koleksi bingkai, tema &amp; badge.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenSpinWheel && (
            <button
              type="button"
              onClick={onOpenSpinWheel}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-purple-700 to-fuchsia-600 text-white border-2 border-[#FACC15] px-4 py-2.5 text-xs font-black shadow-md cursor-pointer"
            >
              <Gift className="w-4 h-4 text-[#FACC15]" />
              Spin Wheel {canSpinDaily ? '(GRATIS!)' : 'Harian'}
            </button>
          )}
          <div className="inline-flex items-center gap-2 rounded-2xl bg-[#111827] text-[#FACC15] border-2 border-[#FACC15] px-5 py-2.5 shadow-md">
            <Coins className="w-5 h-5" />
            <span className="font-display font-extrabold text-xl tabular-nums">
              {wallet.coins.toLocaleString('id-ID')}
            </span>
            <span className="text-xs font-bold text-white/80">Koin</span>
          </div>
        </div>
      </div>

      {/* Primary Section Tabs: Catalog / Mystery Box / Effects & Title */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSection('catalog')}
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold border-2 cursor-pointer transition ${
            section === 'catalog'
              ? 'bg-[#111827] text-[#FACC15] border-[#FACC15]'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
          }`}
        >
          <Sparkles className="w-4 h-4" /> Katalog Kosmetik
        </button>
        <button
          type="button"
          onClick={() => setSection('gacha')}
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold border-2 cursor-pointer transition ${
            section === 'gacha'
              ? 'bg-gradient-to-r from-purple-700 to-fuchsia-600 text-white border-[#111827]'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
          }`}
        >
          <PackageOpen className="w-4 h-4" /> Mystery Box (Gacha)
        </button>
        <button
          type="button"
          onClick={() => setSection('effects')}
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold border-2 cursor-pointer transition ${
            section === 'effects'
              ? 'bg-[#2563EB] text-white border-[#111827]'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
          }`}
        >
          <Type className="w-4 h-4" /> Efek Nama, Masuk Room &amp; Gelar
        </button>
      </div>

      {section === 'gacha' && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-5 shadow-sm">
          <MysteryBoxPanel
            wallet={wallet}
            adminCosmetics={adminCosmetics}
            onWalletChange={(next) => {
              commitWallet(next);
            }}
          />
        </section>
      )}

      {section === 'effects' && (
        <div className="space-y-5">
          {/* Custom Title */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-5 space-y-3">
            <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
              Gelar / Title Kustom (Tampil Publik!)
            </h2>
            <p className="text-xs text-slate-500">
              Tampil tepat di sebelah namamu di room, profil, dan daftar teman (maks. 20 karakter).
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                maxLength={20}
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                placeholder="Contoh: Raja Tebak, Master Quiz"
                className="flex-1 min-w-[200px] rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm font-bold text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => {
                  const next: ExtraAppearancePrefs = {
                    ...extraPrefs,
                    customTitle: titleDraft.trim().slice(0, 20),
                  };
                  saveExtraAppearance(next);
                  setExtraPrefs(next);
                  if (userUid) void syncPublicAppearanceToCloud(userUid, wallet);
                  onShowToast?.('Gelar kustom berhasil disimpan & disinkronkan!');
                }}
                className="px-5 py-2 rounded-xl bg-[#111827] text-[#FACC15] font-display font-extrabold text-sm cursor-pointer"
              >
                Simpan Gelar
              </button>
            </div>
          </section>

          {/* Animated Name Styles */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-5 space-y-3">
            <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
              Efek Nama Beranimasi ({NAME_STYLES.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {NAME_STYLES.map((ns) => {
                const owned = ns.price === 0 || extraPrefs.ownedNameStyles.includes(ns.id);
                const active = extraPrefs.nameStyle === ns.id;
                return (
                  <div
                    key={ns.id}
                    className={`rounded-2xl border-2 p-4 space-y-3 ${
                      active ? 'border-[#FACC15] bg-amber-50/40 dark:bg-amber-950/20' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50'
                    }`}
                  >
                    <div className="h-12 rounded-xl bg-slate-900 flex items-center justify-center px-2">
                      <span className={`font-display font-black text-base truncate ${ns.className || 'text-white'}`}>
                        {displayName.slice(0, 14)}
                      </span>
                    </div>
                    <p className="font-display font-bold text-sm text-slate-900 dark:text-white">{ns.name}</p>
                    {owned ? (
                      <button
                        type="button"
                        disabled={active}
                        onClick={() => {
                          const next = { ...extraPrefs, nameStyle: ns.id };
                          saveExtraAppearance(next);
                          setExtraPrefs(next);
                          if (userUid) void syncPublicAppearanceToCloud(userUid, wallet);
                          onShowToast?.(`Efek nama "${ns.name}" aktif!`);
                        }}
                        className={`w-full py-2 rounded-xl text-xs font-black cursor-pointer ${
                          active ? 'bg-emerald-100 text-emerald-700 cursor-default' : 'bg-[#111827] text-white'
                        }`}
                      >
                        {active ? 'Dipakai' : 'Pakai'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={wallet.coins < ns.price}
                        onClick={() => {
                          if (wallet.coins < ns.price) return;
                          const nextWallet = { ...wallet, coins: wallet.coins - ns.price };
                          commitWallet(nextWallet);
                          const nextPrefs: ExtraAppearancePrefs = {
                            ...extraPrefs,
                            ownedNameStyles: Array.from(new Set([...extraPrefs.ownedNameStyles, ns.id])),
                            nameStyle: ns.id,
                          };
                          saveExtraAppearance(nextPrefs);
                          setExtraPrefs(nextPrefs);
                          if (userUid) void syncPublicAppearanceToCloud(userUid, nextWallet);
                          onShowToast?.(`Efek nama "${ns.name}" berhasil dibeli & dipakai!`);
                        }}
                        className="w-full py-2 rounded-xl bg-[#FACC15] text-[#111827] text-xs font-black disabled:opacity-45 cursor-pointer"
                      >
                        Beli · {ns.price} Koin
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Entrance Effects */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-5 space-y-3">
            <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
              Efek Masuk Room ({ENTRANCE_EFFECTS.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ENTRANCE_EFFECTS.map((ef) => {
                const owned = ef.price === 0 || extraPrefs.ownedEntranceEffects.includes(ef.id);
                const active = extraPrefs.entranceEffect === ef.id;
                return (
                  <div
                    key={ef.id}
                    className={`rounded-2xl border-2 p-4 space-y-3 ${
                      active ? 'border-[#FACC15]' : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className={`rounded-xl border px-3 py-2 text-xs font-black flex items-center gap-1.5 ${ef.bannerClass}`}>
                      <span className="text-base">{ef.emoji}</span>
                      <span className="truncate">{displayName.slice(0, 10)} {ef.label}</span>
                    </div>
                    <p className="font-display font-bold text-sm text-slate-900 dark:text-white">{ef.name}</p>
                    {owned ? (
                      <button
                        type="button"
                        disabled={active}
                        onClick={() => {
                          const next = { ...extraPrefs, entranceEffect: ef.id };
                          saveExtraAppearance(next);
                          setExtraPrefs(next);
                          if (userUid) void syncPublicAppearanceToCloud(userUid, wallet);
                          onShowToast?.(`Efek masuk "${ef.name}" aktif!`);
                        }}
                        className={`w-full py-2 rounded-xl text-xs font-black cursor-pointer ${
                          active ? 'bg-emerald-100 text-emerald-700 cursor-default' : 'bg-[#111827] text-white'
                        }`}
                      >
                        {active ? 'Dipakai' : 'Pakai'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={wallet.coins < ef.price}
                        onClick={() => {
                          if (wallet.coins < ef.price) return;
                          const nextWallet = { ...wallet, coins: wallet.coins - ef.price };
                          commitWallet(nextWallet);
                          const nextPrefs: ExtraAppearancePrefs = {
                            ...extraPrefs,
                            ownedEntranceEffects: Array.from(new Set([...extraPrefs.ownedEntranceEffects, ef.id])),
                            entranceEffect: ef.id,
                          };
                          saveExtraAppearance(nextPrefs);
                          setExtraPrefs(nextPrefs);
                          if (userUid) void syncPublicAppearanceToCloud(userUid, nextWallet);
                          onShowToast?.(`Efek masuk "${ef.name}" berhasil dibeli & dipakai!`);
                        }}
                        className="w-full py-2 rounded-xl bg-[#FACC15] text-[#111827] text-xs font-black disabled:opacity-45 cursor-pointer"
                      >
                        Beli · {ef.price} Koin
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {section === 'catalog' && (<>

      {/* Category Tabs + Animated Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {SLOT_TABS.map(({ id, label, Icon }) => {
            const active = slot === id;
            const count = allItems.filter((c) => c.slot === id).length;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSlot(id)}
                className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold border-2 transition cursor-pointer ${
                  active
                    ? 'bg-[#2563EB] border-[#111827] text-white hah-card-shadow-blue'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#2563EB]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
                <span className="text-[11px] opacity-80">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {([
            { id: 'all', label: `Semua (${animatedCountInSlot + staticCountInSlot})` },
            { id: 'static', label: `Non-Animasi (${staticCountInSlot})` },
            { id: 'animated', label: `Animasi (${animatedCountInSlot})` },
          ] as Array<{ id: AnimFilter; label: string }>).map((opt) => {
            const active = animFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAnimFilter(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-extrabold border-2 transition cursor-pointer ${
                  active
                    ? opt.id === 'animated'
                      ? 'bg-gradient-to-r from-[#A855F7] via-[#FF5C8A] to-[#FACC15] text-[#111827] border-[#111827]'
                      : 'bg-[#111827] dark:bg-white text-white dark:text-[#111827] border-[#111827] dark:border-white'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#A855F7]'
                }`}
              >
                {opt.id === 'animated' && <Sparkles className="w-3.5 h-3.5" />}
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Badge Builder (only on Chat Badge tab) */}
      {slot === 'chat_badge' && (
        <form
          onSubmit={handleBuyCustomBadge}
          className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-950 border-2 border-[#FACC15] p-5 text-white space-y-4 hah-card-shadow-soft"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#FACC15] text-[#111827] inline-flex items-center justify-center">
                <Wand2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-extrabold text-lg">Buat Badge Custom Sendiri</h2>
                <p className="text-xs text-slate-300">
                  Tulis teks, pilih warna &amp; efek animasi unikmu sendiri (2–14 huruf). Lebih eksklusif &amp; kelihatan di room!
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15]/20 border border-[#FACC15]/50 px-3 py-1.5 text-xs font-extrabold text-[#FACC15]">
              <Coins className="w-4 h-4" />
              {CUSTOM_BADGE_PRICE.toLocaleString('id-ID')} Koin
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-200">Teks Badge (2–14 karakter)</label>
              <input
                type="text"
                maxLength={14}
                value={customText}
                onChange={(e) => setCustomText(e.target.value.toUpperCase())}
                placeholder="Contoh: KING HAH"
                className="w-full rounded-xl bg-white/10 border border-white/20 px-3.5 py-2.5 text-sm font-extrabold uppercase tracking-wide text-white placeholder:text-white/40"
              />
            </div>

            <div className="space-y-2">
              <div>
                <span className="block text-[11px] font-bold text-slate-300 mb-1">Warna Latar</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {BADGE_BG_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setCustomBgHex(hex)}
                      aria-label={`Latar ${hex}`}
                      className={`w-6 h-6 rounded-lg border-2 cursor-pointer ${
                        customBgHex === hex ? 'border-white scale-110' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <span className="block text-[11px] font-bold text-slate-300 mb-1">Warna Teks</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {BADGE_TEXT_PRESETS.map((hex) => (
                    <button
                      key={`t_${hex}`}
                      type="button"
                      onClick={() => setCustomTextHex(hex)}
                      aria-label={`Teks ${hex}`}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                        customTextHex === hex ? 'border-[#FACC15] scale-110' : 'border-white/30'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="rounded-xl bg-white/10 px-3 py-2 flex items-center justify-center gap-2 text-sm min-h-[42px]">
                <span className="font-bold truncate">{displayName.slice(0, 12)}</span>
                <span
                  className={`px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold tracking-wide ${getCustomBadgeAnimClass(customAnim)}`}
                  style={{ backgroundColor: customBgHex, color: customTextHex }}
                >
                  {customText.trim() || 'CUSTOM'}
                </span>
              </div>
              <button
                type="submit"
                disabled={wallet.coins < CUSTOM_BADGE_PRICE || customText.trim().length < 2}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] py-2.5 text-sm font-extrabold disabled:opacity-45 cursor-pointer"
              >
                <Coins className="w-4 h-4" />
                {wallet.customBadge ? 'Ganti & Beli' : 'Beli Badge Custom'} · {CUSTOM_BADGE_PRICE}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-200">
              <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" /> Efek Animasi Badge Custom (Gratis termasuk paket!)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CUSTOM_BADGE_ANIMATIONS.map((anim) => {
                const selected = customAnim === anim.id;
                return (
                  <button
                    key={anim.id}
                    type="button"
                    onClick={() => setCustomAnim(anim.id)}
                    className={`rounded-xl px-3 py-1.5 text-[11px] font-extrabold border transition cursor-pointer ${
                      selected
                        ? 'bg-[#FACC15] text-[#111827] border-white scale-105'
                        : 'bg-white/10 text-slate-200 border-white/20 hover:bg-white/20'
                    }`}
                  >
                    {anim.label}
                  </button>
                );
              })}
            </div>
          </div>

          {wallet.customBadge && (
            <div className="pt-2 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-2 text-emerald-300 font-bold">
                Badge custom aktifmu:
                <span
                  className={`px-2 py-0.5 rounded-md font-extrabold ${getCustomBadgeAnimClass(wallet.customBadge.animation)}`}
                  style={{ backgroundColor: wallet.customBadge.bgHex, color: wallet.customBadge.textHex }}
                >
                  {wallet.customBadge.text}
                </span>
              </span>
              {wallet.equipped.chat_badge !== CUSTOM_BADGE_ID && (
                <button
                  type="button"
                  onClick={() => handleEquip(CUSTOM_BADGE_ID, `Badge ${wallet.customBadge?.text}`)}
                  className="rounded-lg bg-white text-[#111827] font-bold px-3 py-1 cursor-pointer"
                >
                  Pakai Kembali
                </button>
              )}
            </div>
          )}
        </form>
      )}

      {/* Catalog Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => {
          const owned = wallet.ownedIds.includes(item.id);
          const equipped = wallet.equipped[item.slot] === item.id;
          const canAfford = wallet.coins >= item.price;

          return (
            <div
              key={item.id}
              className={`rounded-3xl bg-white dark:bg-slate-900 border-2 p-5 flex flex-col gap-4 hah-card-shadow-soft transition ${
                equipped
                  ? 'border-[#FACC15]'
                  : 'border-slate-900/15 dark:border-slate-700'
              }`}
            >
              {/* Live Visual Preview */}
              <div className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-800/70 flex items-center justify-center p-4 overflow-hidden">
                {item.slot === 'frame' && (
                  <div className={`relative rounded-2xl ${item.isAnimated ? '' : 'p-1'} ${item.previewClass}`}>
                    <AvatarBadge avatarId={avatarId} photoUrl={photoUrl} size="lg" />
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="absolute inset-0 w-full h-full object-contain pointer-events-none rounded-2xl z-10"
                      />
                    )}
                  </div>
                )}
                {item.slot === 'tv_theme' && (
                  <div className={`w-full h-full rounded-xl p-3 flex flex-col justify-between border border-white/20 ${item.previewClass}`}>
                    <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">TV Scoreboard</span>
                    <div className="flex items-center justify-between font-display font-extrabold text-sm">
                      <span>{displayName.slice(0, 12)}</span>
                      <span className="text-[#FACC15]">1.250</span>
                    </div>
                  </div>
                )}
                {item.slot === 'profile_theme' && (
                  <div className={`w-full h-full rounded-xl border border-slate-300 dark:border-slate-600 p-3 flex items-center gap-3 ${item.previewClass}`}>
                    <AvatarBadge avatarId={avatarId} photoUrl={photoUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="font-display font-extrabold text-sm truncate">
                        {displayName}
                      </p>
                      <p className="text-[11px] opacity-75">Kartu Profil</p>
                    </div>
                  </div>
                )}
                {item.slot === 'chat_badge' && (
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <span>{displayName.slice(0, 14)}</span>
                    {item.badgeText ? (
                      <span className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${item.previewClass}`}>
                        {item.badgeText}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">(Polos)</span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display font-extrabold text-base text-slate-900 dark:text-white truncate">
                    {item.name}
                  </h2>
                  <div className="flex items-center gap-1 shrink-0">
                    {item.isAnimated && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-gradient-to-r from-[#A855F7] to-[#FF5C8A] text-white text-[9px] font-extrabold">
                        <Sparkles className="w-2.5 h-2.5" /> ANIMASI
                      </span>
                    )}
                    {item.isAdminUploaded && (
                      <span className="px-1.5 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950/70 text-[#A855F7] text-[9px] font-extrabold">
                        BARU
                      </span>
                    )}
                    {equipped && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold">
                        <Check className="w-3 h-3" /> Dipakai
                      </span>
                    )}
                  </div>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.description}</p>
              </div>

              {owned ? (
                <button
                  type="button"
                  disabled={equipped}
                  onClick={() => handleEquip(item.id, item.name)}
                  className={`w-full rounded-2xl py-2.5 text-sm font-bold transition cursor-pointer ${
                    equipped
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-default'
                      : 'bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] hover:opacity-90'
                  }`}
                >
                  {equipped ? 'Sedang Dipakai' : 'Pakai Sekarang'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handleBuy(item.id, item.name)}
                  className={`w-full inline-flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-sm font-extrabold border-2 transition cursor-pointer ${
                    canAfford
                      ? 'bg-[#FACC15] text-[#111827] border-[#111827] hah-card-shadow-yellow hah-btn-press'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Coins className="w-4 h-4" />
                  Beli · {item.price.toLocaleString('id-ID')} Koin
                </button>
              )}
            </div>
          );
        })}
      </section>
      </>)}
    </div>
  );
};
