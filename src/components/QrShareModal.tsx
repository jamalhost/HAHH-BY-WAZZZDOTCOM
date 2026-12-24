import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { createOrRotateQrToken } from '../lib/qrService';
import type { QrTokenKind, QrTokenPayload } from '../game/ecosystemLogic';

interface QrShareModalProps {
  open: boolean;
  kind: QrTokenKind;
  targetId: string;
  displayLabel: string;
  subtitle?: string;
  onClose: () => void;
}

const KIND_TITLE: Record<QrTokenKind, string> = {
  player: 'QR Profil Pemain',
  room: 'QR Undangan Room',
  match: 'QR Tantangan Match',
  tv_controller: 'QR Controller Smart TV',
};

export const QrShareModal: React.FC<QrShareModalProps> = ({
  open,
  kind,
  targetId,
  displayLabel,
  subtitle,
  onClose,
}) => {
  const [token, setToken] = useState<QrTokenPayload | null>(null);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const generate = async (prevId?: string) => {
    setBusy(true);
    try {
      const res = await createOrRotateQrToken({
        kind,
        targetId,
        displayLabel,
        previousTokenId: prevId,
      });
      setToken(res.token);
      setUrl(res.url);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!open || !targetId) return;
    generate();
  }, [open, kind, targetId]);

  if (!open) return null;

  const handleCopy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={KIND_TITLE[kind]}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-4 shadow-2xl text-center">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
            {KIND_TITLE[kind]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup QR Code"
            className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          {subtitle || displayLabel}
        </p>

        <div className="inline-flex p-4 rounded-2xl bg-white border-2 border-slate-900">
          {url ? (
            <QRCodeSVG value={url} size={196} level="M" includeMargin />
          ) : (
            <div className="w-[196px] h-[196px] flex items-center justify-center text-xs text-slate-400">
              Menyiapkan QR...
            </div>
          )}
        </div>

        {token?.expiresAtMs ? (
          <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
            Berlaku sampai: {new Date(token.expiresAtMs).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
          </p>
        ) : (
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" /> Tanpa data pribadi sensitif di dalam QR
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer hover:opacity-90"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Tersalin' : 'Salin Link'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => generate(token?.tokenId)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            Buat Ulang
          </button>
        </div>
      </div>
    </div>
  );
};
