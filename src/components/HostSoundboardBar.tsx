import React from 'react';
import { Volume2 } from 'lucide-react';
import { PARTY_SOUNDBOARD, PartySfxId, playPartySfx } from '../game/partySoundboard';

interface HostSoundboardBarProps {
  onTrigger?: (sfxId: PartySfxId) => void;
  soundEnabled?: boolean;
  compact?: boolean;
}

export const HostSoundboardBar: React.FC<HostSoundboardBarProps> = ({
  onTrigger,
  soundEnabled = true,
  compact = false,
}) => {
  return (
    <div className={`rounded-2xl bg-slate-900/90 border border-white/15 ${compact ? 'p-2' : 'p-3'}`}>
      <div className="flex items-center justify-between gap-2 mb-2 px-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-300">
          <Volume2 className="w-3.5 h-3.5" />
          Soundboard Host
        </span>
        <span className="text-[10px] text-slate-400 font-semibold">Efek suara live</span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {PARTY_SOUNDBOARD.map((sfx) => (
          <button
            key={sfx.id}
            type="button"
            onClick={() => {
              playPartySfx(sfx.id, soundEnabled);
              onTrigger?.(sfx.id);
            }}
            className={`px-2 py-2 rounded-xl font-bold text-[11px] flex flex-col items-center justify-center gap-0.5 shadow cursor-pointer active:scale-95 transition ${sfx.colorClass}`}
            title={sfx.label}
          >
            <span className="text-base leading-none">{sfx.emoji}</span>
            <span className="leading-none truncate max-w-full">{sfx.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export interface FloatingEmojiItem {
  id: string;
  emoji: string;
  leftPct: number;
  sender?: string;
}

export const FloatingEmojiLayer: React.FC<{ items: FloatingEmojiItem[] }> = ({ items }) => {
  if (items.length === 0) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-30">
      {items.map((it) => (
        <div
          key={it.id}
          className="hah-float-emoji absolute bottom-4 flex flex-col items-center"
          style={{ left: `${Math.min(90, Math.max(8, it.leftPct))}%` }}
        >
          <span className="text-4xl drop-shadow-lg">{it.emoji}</span>
          {it.sender && (
            <span className="mt-0.5 px-1.5 py-0.5 rounded-full bg-black/70 text-white text-[10px] font-bold whitespace-nowrap">
              {it.sender}
            </span>
          )}
        </div>
      ))}
    </div>
  );
};
