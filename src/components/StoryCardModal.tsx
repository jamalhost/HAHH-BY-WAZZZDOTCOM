import React, { useEffect, useRef } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { GameSessionSummary } from '../types';
import { renderStoryCardCanvas } from '../game/upgradeStore';

interface StoryCardModalProps {
  open: boolean;
  onClose: () => void;
  summary: GameSessionSummary;
  playerName: string;
  level: number;
  titleLabel?: string;
}

export const StoryCardModal: React.FC<StoryCardModalProps> = ({
  open,
  onClose,
  summary,
  playerName,
  level,
  titleLabel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    renderStoryCardCanvas(canvasRef.current, {
      summary,
      playerName,
      level,
      titleLabel,
    });
  }, [open, summary, playerName, level, titleLabel]);

  if (!open) return null;

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `hah-story-9x16-${summary.score}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kartu Story 9:16"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-[#FF5C8A]" />
            <h2 className="font-display font-extrabold text-base text-slate-900 dark:text-white">
              Story Card 9:16 (PNG)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-8 h-8 rounded-xl inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl overflow-hidden border-2 border-slate-900 bg-[#0F172A] mx-auto max-w-[260px]">
          <canvas
            ref={canvasRef}
            data-testid="story-card-canvas"
            className="w-full h-auto block"
          />
        </div>

        <button
          type="button"
          onClick={handleDownload}
          className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FF5C8A] text-white font-display font-extrabold text-sm py-3 border-2 border-[#111827] hah-card-shadow-pink hah-btn-press cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Unduh Story PNG (1080×1920)
        </button>
      </div>
    </div>
  );
};
