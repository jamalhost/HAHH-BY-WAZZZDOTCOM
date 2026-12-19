import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 left-4 right-4 md:right-auto z-40 inline-flex items-center gap-2 rounded-xl bg-[#111827] text-[#FACC15] border-2 border-[#FACC15] px-3.5 py-2 text-xs font-semibold shadow-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Mode Offline aktif. Mode Solo tetap bisa dimainkan dengan bank soal lokal.</span>
    </div>
  );
};
