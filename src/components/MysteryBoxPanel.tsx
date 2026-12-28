import React, { useState } from 'react';
import { Check, Coins, Gift, PackageOpen, Sparkles, X } from 'lucide-react';
import {
  CosmeticRarity,
  cosmeticSlotLabel,
  GachaOpenResult,
  MYSTERY_BOX_TIERS,
  MysteryBoxTierId,
  openMysteryBox,
} from '../game/featuresStore';
import { CosmeticItem, CosmeticWallet, equipCosmeticItem } from '../game/upgradeStore';
import { playPartySfx } from '../game/partySoundboard';

interface MysteryBoxPanelProps {
  wallet: CosmeticWallet;
  adminCosmetics?: CosmeticItem[];
  onWalletChange: (next: CosmeticWallet) => void;
  soundEnabled?: boolean;
}

const RARITY_STYLES: Record<CosmeticRarity, string> = {
  COMMON: 'bg-slate-200 text-slate-800 border-slate-300',
  RARE: 'bg-sky-100 text-sky-800 border-sky-300',
  EPIC: 'bg-purple-100 text-purple-800 border-purple-300',
  LEGENDARY: 'bg-amber-100 text-amber-900 border-amber-400',
};

export const MysteryBoxPanel: React.FC<MysteryBoxPanelProps> = ({
  wallet,
  adminCosmetics = [],
  onWalletChange,
  soundEnabled = true,
}) => {
  const [openingTier, setOpeningTier] = useState<MysteryBoxTierId | null>(null);
  const [result, setResult] = useState<GachaOpenResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleOpen = (tierId: MysteryBoxTierId) => {
    if (openingTier) return;
    setErrorMsg(null);
    const tier = MYSTERY_BOX_TIERS.find((t) => t.id === tierId);
    if (!tier) return;
    if (wallet.coins < tier.price) {
      setErrorMsg(`Koin kamu kurang untuk membuka ${tier.name} (butuh ${tier.price} koin).`);
      return;
    }

    setOpeningTier(tierId);
    playPartySfx('drumroll', soundEnabled);

    window.setTimeout(() => {
      const outcome = openMysteryBox(wallet, tierId, adminCosmetics);
      setOpeningTier(null);
      if (!outcome.ok) {
        setErrorMsg(outcome.reason || 'Gagal membuka peti.');
        return;
      }
      onWalletChange(outcome.wallet);
      setResult(outcome);
      playPartySfx(outcome.rarity === 'LEGENDARY' ? 'fanfare' : 'ding', soundEnabled);
    }, 950);
  };

  const handleEquipWon = () => {
    if (!result?.item) return;
    const next = equipCosmeticItem(result.wallet, result.item.id, adminCosmetics);
    onWalletChange(next);
    setResult(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-extrabold text-[#111827] flex items-center gap-2">
            <PackageOpen className="w-5 h-5 text-purple-600" />
            Mystery Box (Gacha Kosmetik)
          </h3>
          <p className="text-xs text-slate-600">
            Dapatkan bingkai, tema TV, tema profil, atau badge acak. Item duplikat otomatis jadi refund 45% koin!
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 font-bold text-xs">
          <Coins className="w-3.5 h-3.5" />
          {wallet.coins.toLocaleString('id-ID')} koin
        </span>
      </div>

      {errorMsg && (
        <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {MYSTERY_BOX_TIERS.map((tier) => {
          const isOpening = openingTier === tier.id;
          const canAfford = wallet.coins >= tier.price;
          return (
            <div
              key={tier.id}
              className={`relative rounded-2xl p-4 text-white bg-gradient-to-br ${tier.gradientClass} border border-white/25 shadow-lg flex flex-col justify-between min-h-[195px] overflow-hidden`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/25 text-[10px] font-black uppercase tracking-wider">
                    <Sparkles className="w-3 h-3" />
                    {tier.guaranteedAnimated ? 'Dijamin Animasi' : 'Gacha Kosmetik'}
                  </span>
                  <h4 className="font-display text-xl font-black mt-1.5">{tier.name}</h4>
                </div>
                <div
                  className={`w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center ${
                    isOpening ? 'animate-bounce' : ''
                  }`}
                >
                  <Gift className="w-7 h-7" />
                </div>
              </div>

              <p className="text-xs text-white/90 my-2 leading-relaxed">{tier.tagline}</p>

              <div className="flex flex-wrap gap-1 mb-3 text-[10px] font-bold">
                {tier.rarityWeights.COMMON > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-black/20">Common {tier.rarityWeights.COMMON}%</span>
                )}
                {tier.rarityWeights.RARE > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-black/20">Rare {tier.rarityWeights.RARE}%</span>
                )}
                <span className="px-1.5 py-0.5 rounded bg-black/20">Epic {tier.rarityWeights.EPIC}%</span>
                <span className="px-1.5 py-0.5 rounded bg-black/25">Leg. {tier.rarityWeights.LEGENDARY}%</span>
              </div>

              <button
                type="button"
                onClick={() => handleOpen(tier.id)}
                disabled={Boolean(openingTier) || !canAfford}
                className="w-full py-2.5 rounded-xl bg-white text-[#111827] hover:bg-amber-50 font-display font-black text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed shadow"
              >
                <Coins className="w-4 h-4 text-amber-500" />
                {isOpening ? 'Membuka Peti...' : `Buka (${tier.price} Koin)`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Reveal Modal */}
      {result && result.item && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setResult(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white border-2 border-[#FACC15] p-6 text-center shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setResult(null)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-4 h-4 text-slate-700" />
            </button>

            <span
              className={`inline-block px-3 py-1 rounded-full text-[11px] font-black tracking-wider border ${
                RARITY_STYLES[result.rarity || 'RARE']
              }`}
            >
              {result.rarity}
            </span>

            <h4 className="font-display text-2xl font-black text-[#111827] mt-3">
              {result.item.name}
            </h4>
            <p className="text-xs font-bold text-slate-500 mt-0.5">
              {cosmeticSlotLabel(result.item.slot)}
              {result.item.isAnimated ? ' • BERANIMASI' : ''}
            </p>

            <div className="my-5 flex items-center justify-center">
              {result.item.slot === 'frame' ? (
                <div className={`w-20 h-20 rounded-2xl bg-slate-200 flex items-center justify-center text-3xl ${result.item.previewClass}`}>
                  😎
                </div>
              ) : result.item.slot === 'chat_badge' ? (
                <span className={`px-4 py-2 rounded-xl text-sm font-black ${result.item.previewClass}`}>
                  {result.item.badgeText || result.item.name}
                </span>
              ) : (
                <div className={`w-48 h-24 rounded-2xl border border-slate-200 flex items-center justify-center text-xs font-black px-3 ${result.item.previewClass}`}>
                  {result.item.name}
                </div>
              )}
            </div>

            {result.isDuplicate ? (
              <div className="mb-4 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
                Sudah dimiliki — otomatis refund <span className="font-black">+{result.refundCoins} koin</span>!
              </div>
            ) : (
              <div className="mb-4 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1">
                <Check className="w-4 h-4" /> Item baru masuk koleksimu!
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleEquipWon}
                className="flex-1 py-2.5 rounded-xl bg-[#111827] hover:bg-slate-800 text-white font-display font-bold text-sm cursor-pointer"
              >
                Langsung Pakai
              </button>
              <button
                type="button"
                onClick={() => setResult(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
