import React from 'react';
import { Volume2 } from 'lucide-react';
import {
  FAMILY_SOUNDBOARD_ITEMS,
  FamilySoundEffect,
} from '../../game/familyAudio';

interface FamilySoundboardProps {
  onTrigger: (kind: FamilySoundEffect) => void;
  compact?: boolean;
}

export const FamilySoundboard: React.FC<FamilySoundboardProps> = ({
  onTrigger,
  compact = false,
}) => {
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${compact ? '' : 'rounded-2xl border border-white/10 bg-slate-900/60 p-2.5'}`}>
      {!compact && (
        <span className="mr-1 inline-flex items-center gap-1 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <Volume2 className="h-3.5 w-3.5 text-yellow-300" />
          FX
        </span>
      )}
      {FAMILY_SOUNDBOARD_ITEMS.map((item) => (
        <button
          key={item.kind}
          type="button"
          onClick={() => onTrigger(item.kind)}
          title={item.label}
          className={`rounded-xl bg-gradient-to-r ${item.color} px-2.5 py-1.5 text-[11px] font-extrabold text-white shadow transition hover:scale-105 active:scale-95`}
        >
          {item.short}
        </button>
      ))}
    </div>
  );
};
