import React from 'react';
import { Sparkles } from 'lucide-react';
import { WHEEL_SEGMENTS } from '../../game/familyExtras';
import type { FamilyWheelState } from '../../types/family';

interface FamilyWheelOfLuckProps {
  wheelState?: FamilyWheelState | null;
  spinning?: boolean;
  canSpin?: boolean;
  onSpin?: () => void;
  compact?: boolean;
}

export const FamilyWheelOfLuck: React.FC<FamilyWheelOfLuckProps> = ({
  wheelState,
  spinning = false,
  canSpin = false,
  onSpin,
  compact = false,
}) => {
  const count = WHEEL_SEGMENTS.length;
  const sliceAngle = 360 / count;
  const size = compact ? 180 : 280;
  const r = size / 2 - 8;
  const cx = size / 2;
  const cy = size / 2;
  const rotation = wheelState?.rotationDeg ?? 0;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        {/* Top pointer */}
        <div
          className="absolute left-1/2 -top-2 z-20 -translate-x-1/2 drop-shadow-lg"
          aria-hidden="true"
        >
          <div className="h-0 w-0 border-x-[10px] border-t-[18px] border-x-transparent border-t-yellow-400" />
        </div>

        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="rounded-full border-4 border-white/25 bg-slate-900 shadow-2xl"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: 'transform 3.4s cubic-bezier(0.15, 0.85, 0.18, 1)',
          }}
        >
          {WHEEL_SEGMENTS.map((seg, i) => {
            const startDeg = i * sliceAngle - 90;
            const endDeg = startDeg + sliceAngle;
            const sRad = (startDeg * Math.PI) / 180;
            const eRad = (endDeg * Math.PI) / 180;
            const x1 = cx + r * Math.cos(sRad);
            const y1 = cy + r * Math.sin(sRad);
            const x2 = cx + r * Math.cos(eRad);
            const y2 = cy + r * Math.sin(eRad);
            const midRad = ((startDeg + sliceAngle / 2) * Math.PI) / 180;
            const lx = cx + r * 0.64 * Math.cos(midRad);
            const ly = cy + r * 0.64 * Math.sin(midRad);
            const textAngle = startDeg + sliceAngle / 2 + 90;

            return (
              <g key={seg.id}>
                <path
                  d={`M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`}
                  fill={seg.color}
                  stroke="#0F172A"
                  strokeWidth={2}
                />
                <text
                  x={lx}
                  y={ly}
                  fill={seg.textColor}
                  fontSize={compact ? 9 : 11}
                  fontWeight={800}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${textAngle} ${lx} ${ly})`}
                >
                  {seg.shortLabel}
                </text>
              </g>
            );
          })}
          <circle cx={cx} cy={cy} r={compact ? 18 : 26} fill="#111827" stroke="#FACC15" strokeWidth={4} />
          <text
            x={cx}
            y={cy + 1}
            fill="#FACC15"
            fontSize={compact ? 8 : 10}
            fontWeight={900}
            textAnchor="middle"
            dominantBaseline="middle"
          >
            HAH?!
          </text>
        </svg>
      </div>

      {wheelState && (
        <div className="w-full max-w-sm rounded-2xl border border-yellow-400/40 bg-yellow-400/10 px-4 py-2.5 text-center">
          <p className="text-xs font-extrabold uppercase tracking-wider text-yellow-300">
            Hasil Roda: {wheelState.label}
          </p>
          <p className="mt-0.5 text-xs text-slate-200">{wheelState.description}</p>
          {wheelState.affectedName && (
            <p className="mt-1 text-xs font-bold text-white">
              Target: <span className="text-yellow-300">{wheelState.affectedName}</span>
            </p>
          )}
        </div>
      )}

      {canSpin && onSpin && (
        <button
          type="button"
          onClick={onSpin}
          disabled={spinning}
          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-yellow-400 via-amber-400 to-pink-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg transition hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" />
          {spinning ? 'Memutar Roda...' : 'Putar Roda Keberuntungan!'}
        </button>
      )}
    </div>
  );
};
