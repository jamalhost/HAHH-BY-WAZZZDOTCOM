import React, { useState } from 'react';
import { ArrowLeft, Check, Coins, ShieldCheck, Sparkles, Tv, User, MessageSquare } from 'lucide-react';
import {
  buyCosmeticItem,
  COSMETIC_CATALOG,
  CosmeticSlot,
  CosmeticWallet,
  equipCosmeticItem,
  saveCosmeticWallet,
} from '../game/upgradeStore';
import { AvatarBadge } from '../components/AvatarBadge';

interface CosmeticShopPageProps {
  wallet: CosmeticWallet;
  displayName: string;
  avatarId: string;
  photoUrl?: string | null;
  onWalletChange: (next: CosmeticWallet) => void;
  onBack: () => void;
  onShowToast?: (msg: string) => void;
}

const SLOT_TABS: Array<{ id: CosmeticSlot; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'frame', label: 'Bingkai Avatar', Icon: User },
  { id: 'tv_theme', label: 'Tema TV', Icon: Tv },
  { id: 'profile_theme', label: 'Tema Profil', Icon: Sparkles },
  { id: 'chat_badge', label: 'Badge Chat', Icon: MessageSquare },
];

export const CosmeticShopPage: React.FC<CosmeticShopPageProps> = ({
  wallet,
  displayName,
  avatarId,
  photoUrl,
  onWalletChange,
  onBack,
  onShowToast,
}) => {
  const [slot, setSlot] = useState<CosmeticSlot>('frame');
  const items = COSMETIC_CATALOG.filter((c) => c.slot === slot);

  const handleBuy = (id: string, name: string) => {
    const res = buyCosmeticItem(wallet, id);
    if (!res.ok) {
      onShowToast?.(res.reason || 'Koin belum cukup.');
      return;
    }
    saveCosmeticWallet(res.wallet);
    onWalletChange(res.wallet);
    onShowToast?.(`${name} berhasil dibeli & langsung dipakai!`);
  };

  const handleEquip = (id: string, name: string) => {
    const next = equipCosmeticItem(wallet, id);
    saveCosmeticWallet(next);
    onWalletChange(next);
    onShowToast?.(`${name} sedang digunakan.`);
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
              Toko Koin & Kosmetik
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              100% Non-Pay-to-Win · Semua koin didapat murni dari bermain kuis.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-2xl bg-[#111827] text-[#FACC15] border-2 border-[#FACC15] px-5 py-2.5 shadow-md">
          <Coins className="w-5 h-5" />
          <span className="font-display font-extrabold text-xl tabular-nums">
            {wallet.coins.toLocaleString('id-ID')}
          </span>
          <span className="text-xs font-bold text-white/80">Koin</span>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {SLOT_TABS.map(({ id, label, Icon }) => {
          const active = slot === id;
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
            </button>
          );
        })}
      </div>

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
                  <div className={`rounded-2xl p-1 ${item.previewClass}`}>
                    <AvatarBadge avatarId={avatarId} photoUrl={photoUrl} size="lg" />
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
                      <p className="font-display font-extrabold text-sm truncate text-slate-900 dark:text-white">
                        {displayName}
                      </p>
                      <p className="text-[11px] text-slate-500">Kartu Profil</p>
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
                  <h2 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
                    {item.name}
                  </h2>
                  {equipped && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold">
                      <Check className="w-3 h-3" /> Dipakai
                    </span>
                  )}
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
                  Beli · {item.price} Koin
                </button>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
};
