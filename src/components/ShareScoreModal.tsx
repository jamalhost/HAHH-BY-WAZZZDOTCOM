import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import { GameSessionSummary } from '../types';
import { renderShareScoreCanvas } from '../game/shareCard';

interface ShareScoreModalProps {
  open: boolean;
  onClose: () => void;
  summary: GameSessionSummary;
  playerName: string;
  level: number;
}

export const ShareScoreModal: React.FC<ShareScoreModalProps> = ({
  open,
  onClose,
  summary,
  playerName,
  level,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    renderShareScoreCanvas(canvasRef.current, summary, playerName, level);
  }, [open, summary, playerName, level]);

  if (!open) return null;

  const challengeText = `Aku baru cetak skor ${summary.score.toLocaleString('id-ID')} (${summary.correctCount}/${summary.totalQuestions} benar) di HAH?! — berani ngalahin?`;

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `hah-skor-${summary.score}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  const handleNativeShare = async () => {
    if (!canvasRef.current || !navigator.share) {
      handleDownload();
      return;
    }
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvasRef.current?.toBlob((b) => resolve(b), 'image/png')
      );
      if (blob && navigator.canShare) {
        const file = new File([blob], `hah-skor-${summary.score}.png`, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'Skor HAH?!',
            text: challengeText,
            files: [file],
          });
          return;
        }
      }
      await navigator.share({
        title: 'Skor HAH?!',
        text: challengeText,
      });
    } catch {
      // User cancelled share sheet
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(challengeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bagikan gambar skor"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 hah-card-shadow-soft max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
            Kartu Skor HAH?!
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau skor"
            className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl overflow-hidden border-2 border-slate-900 bg-[#111827]">
          <canvas
            ref={canvasRef}
            data-testid="share-score-canvas"
            className="w-full h-auto block"
          />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2563EB] text-white font-bold text-sm py-3 px-4 border-2 border-slate-900 hah-card-shadow-dark hah-btn-press cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Unduh PNG
          </button>
          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] font-bold text-sm py-3 px-4 border-2 border-slate-900 hah-card-shadow-dark hah-btn-press cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            Bagikan
          </button>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold text-sm py-2.5 px-4 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Teks Tantangan Disalin!' : 'Salin Teks Tantangan'}
        </button>
      </div>
    </div>
  );
};
