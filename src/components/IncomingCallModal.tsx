import React from 'react';
import { Phone, PhoneOff, ShieldAlert } from 'lucide-react';
import { VoiceCallRequest } from '../types/social';
import { usePlayerAvatars } from '../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from './PlayerCosmeticUI';

interface IncomingCallModalProps {
  call: VoiceCallRequest | null;
  onAccept: (call: VoiceCallRequest) => void;
  onDecline: (call: VoiceCallRequest) => void;
  onBlock: (call: VoiceCallRequest) => void;
}

export const IncomingCallModal: React.FC<IncomingCallModalProps> = ({
  call,
  onAccept,
  onDecline,
  onBlock,
}) => {
  const callerUids = [call?.callerUid];
  const avatarMap = usePlayerAvatars(callerUids);
  const { appearanceMap, adminCosmetics } = usePublicAppearances(callerUids);

  if (!call) return null;

  const callerAppearance = resolvePlayerAppearance({
    uid: call.callerUid,
    appearanceMap,
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Panggilan suara masuk"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 text-center space-y-4 shadow-2xl">
        <div className="flex justify-center">
          <FramedAvatar
            avatarId={call.callerAvatar}
            photoUrl={avatarMap[call.callerUid]}
            size="xl"
            appearance={callerAppearance}
            adminCosmetics={adminCosmetics}
          />
        </div>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Panggilan Suara Masuk
          </p>
          <div className="flex items-center justify-center gap-1.5 flex-wrap mt-1">
            <h2 className="font-display font-extrabold text-xl text-slate-900 dark:text-white">
              {call.callerName}
            </h2>
            <PlayerChatBadge appearance={callerAppearance} adminCosmetics={adminCosmetics} />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Mikrofon hanya akan aktif jika kamu menerima panggilan ini. Tidak ada rekaman suara.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onDecline(call)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-rose-500 text-white font-extrabold text-sm cursor-pointer hover:opacity-90"
          >
            <PhoneOff className="w-4 h-4" /> Tolak
          </button>
          <button
            type="button"
            onClick={() => onAccept(call)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-emerald-500 text-white font-extrabold text-sm cursor-pointer hover:opacity-90"
          >
            <Phone className="w-4 h-4" /> Terima
          </button>
        </div>
        <button
          type="button"
          onClick={() => onBlock(call)}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-rose-500 cursor-pointer"
        >
          <ShieldAlert className="w-3.5 h-3.5" /> Blokir pengguna ini
        </button>
      </div>
    </div>
  );
};
