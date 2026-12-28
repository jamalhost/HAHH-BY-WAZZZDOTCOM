import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Coins, Gift, Sparkles, X } from 'lucide-react';
import {
  applyDailySpinResult,
  canSpinToday,
  DAILY_SPIN_SEGMENTS,
  DailySpinState,
  loadDailySpinState,
  pickSpinSegment,
  saveDailySpinState,
  SpinSegment,
} from '../game/featuresStore';
import { CosmeticWallet } from '../game/upgradeStore';
import { getTodayKey } from '../game/engine';
import { playPartySfx, playWheelTick } from '../game/partySoundboard';

interface DailySpinWheelModalProps {
  isOpen: boolean;
  onClose: () => void;
  wallet: CosmeticWallet;
  onReward: (nextWallet: CosmeticWallet, rewardCoins: number) => void;
  soundEnabled?: boolean;
}

function getNextMidnightCountdown(): string {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setHours(24, 0, 0, 0);
  const diff = Math.max(0, tomorrow.getTime() - now.getTime());
  const h = Math.floor(diff / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  const s = Math.floor((diff % 60_000) / 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function describeSlicePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const startRad = ((startDeg - 90) * Math.PI) / 180;
  const endRad = ((endDeg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(startRad);
  const y1 = cy + r * Math.sin(startRad);
  const x2 = cx + r * Math.cos(endRad);
  const y2 = cy + r * Math.sin(endRad);
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`;
}

export const DailySpinWheelModal: React.FC<DailySpinWheelModalProps> = ({
  isOpen,
  onClose,
  wallet,
  onReward,
  soundEnabled = true,
}) => {
  const [spinState, setSpinState] = useState<DailySpinState>(() => loadDailySpinState());
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [wonSegment, setWonSegment] = useState<SpinSegment | null>(null);
  const [countdown, setCountdown] = useState(getNextMidnightCountdown);
  const tickTimerRef = useRef<number | null>(null);

  const todayKey = getTodayKey();
  const available = canSpinToday(spinState, todayKey);
  const segAngle = 360 / DAILY_SPIN_SEGMENTS.length;

  useEffect(() => {
    if (!isOpen) return;
    setSpinState(loadDailySpinState());
    setWonSegment(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || available) return;
    const t = window.setInterval(() => setCountdown(getNextMidnightCountdown()), 1000);
    return () => window.clearInterval(t);
  }, [isOpen, available]);

  useEffect(() => {
    return () => {
      if (tickTimerRef.current !== null) window.clearTimeout(tickTimerRef.current);
    };
  }, []);

  const slices = useMemo(() => {
    return DAILY_SPIN_SEGMENTS.map((seg, i) => {
      const startDeg = i * segAngle;
      const endDeg = startDeg + segAngle;
      const midRad = (((startDeg + endDeg) / 2 - 90) * Math.PI) / 180;
      const tx = 140 + 92 * Math.cos(midRad);
      const ty = 140 + 92 * Math.sin(midRad);
      return {
        seg,
        path: describeSlicePath(140, 140, 128, startDeg, endDeg),
        tx,
        ty,
        textRotate: startDeg + segAngle / 2,
      };
    });
  }, [segAngle]);

  if (!isOpen) return null;

  const handleSpin = () => {
    if (spinning || !available) return;
    setSpinning(true);
    setWonSegment(null);

    const { index, segment } = pickSpinSegment();
    // Target center angle of chosen slice rotated to top (0 deg)
    const sliceCenter = index * segAngle + segAngle / 2;
    const fullSpins = 6 * 360;
    const jitter = (Math.random() - 0.5) * (segAngle * 0.45);
    const baseMod = rotation % 360;
    const targetRotation = rotation - baseMod + fullSpins + (360 - sliceCenter) + jitter;

    setRotation(targetRotation);

    // Audible ticks slowing down
    let step = 0;
    const scheduleTick = () => {
      step += 1;
      if (step > 18) return;
      playWheelTick(soundEnabled);
      const delay = 70 + step * step * 10;
      tickTimerRef.current = window.setTimeout(scheduleTick, delay);
    };
    scheduleTick();

    window.setTimeout(() => {
      const { nextState, nextWallet } = applyDailySpinResult(spinState, wallet, segment, todayKey);
      saveDailySpinState(nextState);
      setSpinState(nextState);
      setWonSegment(segment);
      setSpinning(false);
      onReward(nextWallet, segment.coins);
      playPartySfx(segment.isJackpot ? 'fanfare' : 'ding', soundEnabled);
    }, 4250);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-[#111827] text-white border-2 border-[#FACC15]/70 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-indigo-900/90 via-purple-900/80 to-slate-900 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FACC15] text-[#111827] flex items-center justify-center shadow">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold leading-tight">
                Roda Keberuntungan Harian
              </h2>
              <p className="text-[11px] text-amber-200 font-medium">
                1x putar gratis setiap hari — menangkan hingga 500 koin!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col items-center">
          {/* Stats strip */}
          <div className="w-full flex items-center justify-between gap-2 mb-4 px-3 py-2 rounded-2xl bg-white/5 border border-white/10 text-xs">
            <span className="flex items-center gap-1.5 font-bold text-[#FACC15]">
              <Coins className="w-4 h-4" />
              Saldo: {wallet.coins.toLocaleString('id-ID')}
            </span>
            <span className="text-slate-300 font-semibold">
              Total menang: {spinState.totalCoinsWon.toLocaleString('id-ID')} koin
            </span>
          </div>

          {/* Wheel SVG */}
          <div className="relative w-[280px] h-[280px] flex items-center justify-center">
            {/* Pointer arrow at top */}
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 drop-shadow-lg">
              <div className="w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[24px] border-t-[#FACC15]" />
            </div>

            <div
              className="w-[280px] h-[280px] rounded-full p-1 bg-gradient-to-br from-[#FACC15] via-amber-500 to-orange-600 shadow-[0_0_30px_rgba(250,204,21,0.35)]"
            >
              <svg
                viewBox="0 0 280 280"
                className="w-full h-full rounded-full"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: spinning ? 'transform 4.2s cubic-bezier(0.14, 0.85, 0.16, 1)' : 'none',
                }}
              >
                <circle cx="140" cy="140" r="134" fill="#0F172A" />
                {slices.map(({ seg, path, tx, ty, textRotate }) => (
                  <g key={seg.id}>
                    <path d={path} fill={seg.color} stroke="#0F172A" strokeWidth="2.5" />
                    <text
                      x={tx}
                      y={ty}
                      fill={seg.textColor}
                      fontSize={seg.isJackpot ? '15' : '14'}
                      fontWeight="900"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${textRotate}, ${tx}, ${ty})`}
                    >
                      {seg.label}
                    </text>
                  </g>
                ))}
                {/* Outer studs */}
                {DAILY_SPIN_SEGMENTS.map((seg, i) => {
                  const rad = ((i * segAngle - 90) * Math.PI) / 180;
                  return (
                    <circle
                      key={`stud_${seg.id}`}
                      cx={140 + 129 * Math.cos(rad)}
                      cy={140 + 129 * Math.sin(rad)}
                      r="4"
                      fill="#FEF08A"
                    />
                  );
                })}
              </svg>
            </div>

            {/* Center hub button */}
            <button
              type="button"
              onClick={handleSpin}
              disabled={!available || spinning}
              className="absolute z-10 w-16 h-16 rounded-full bg-[#111827] border-4 border-[#FACC15] text-[#FACC15] font-display font-black text-xs tracking-wide shadow-xl flex flex-col items-center justify-center cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed hover:scale-105 transition"
            >
              {spinning ? '...' : available ? 'PUTAR!' : 'DONE'}
            </button>
          </div>

          {/* Result banner */}
          {wonSegment && (
            <div className="mt-4 w-full px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-400/25 to-emerald-500/20 border border-[#FACC15]/70 text-center">
              <div className="flex items-center justify-center gap-1.5 text-[#FACC15] font-display font-black text-base">
                <Sparkles className="w-4 h-4" />
                {wonSegment.isJackpot ? 'JACKPOT LUAR BIASA!' : 'SELAMAT!'}
              </div>
              <p className="text-sm font-bold text-white mt-0.5">
                Kamu memenangkan <span className="text-[#FACC15]">+{wonSegment.coins} Koin</span> hari ini!
              </p>
            </div>
          )}

          {/* Action CTA */}
          <div className="mt-4 w-full">
            {available ? (
              <button
                type="button"
                onClick={handleSpin}
                disabled={spinning}
                className="w-full py-3 rounded-2xl bg-[#FACC15] hover:bg-yellow-300 text-[#111827] font-display font-black text-sm shadow-lg cursor-pointer disabled:opacity-60 transition"
              >
                {spinning ? 'Roda Sedang Berputar...' : 'Putar Sekarang (Gratis)'}
              </button>
            ) : (
              <div className="w-full py-3 px-4 rounded-2xl bg-white/10 border border-white/15 text-center">
                <p className="text-xs text-slate-300 font-semibold">
                  Sudah putar hari ini • Putar lagi dalam
                </p>
                <p className="font-mono text-lg font-black text-[#FACC15] tracking-wider">
                  {countdown}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
