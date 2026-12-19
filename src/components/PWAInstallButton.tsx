import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return compact ? null : (
      <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
        Aplikasi sudah terpasang di perangkat ini.
      </p>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer hover:bg-blue-700 transition-colors ${
          compact ? 'px-3 py-2 text-xs' : 'px-5 py-3 text-sm border-2 border-slate-900 hah-card-shadow-dark hah-btn-press'
        }`}
      >
        <Download className="w-4 h-4" />
        Pasang HAH?!
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'px-3 py-2 text-xs' : 'px-5 py-3 text-sm'
          }`}
        >
          <Smartphone className="w-4 h-4" />
          Pasang di iOS
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 hah-card-shadow-soft">
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                  Pasang HAH?! di iPhone / iPad
                </h3>
                <button
                  type="button"
                  aria-label="Tutup panduan"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300 list-decimal list-inside">
                <li>Ketuk tombol <strong>Bagikan (Share)</strong> di Safari.</li>
                <li>Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama</strong>.</li>
                <li>Ketuk <strong>Tambah</strong> untuk main Mode Solo offline kapan saja.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-slate-900 dark:bg-[#FACC15] py-2.5 text-sm font-bold text-white dark:text-slate-900 cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return compact ? null : (
    <p className="text-xs text-slate-500 dark:text-slate-400">
      Buka di Chrome/Edge atau menu bagikan browser untuk memasang HAH?! ke layar utama.
    </p>
  );
};
