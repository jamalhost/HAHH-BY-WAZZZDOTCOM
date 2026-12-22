import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  OPENING_CREDIT_IG,
  OPENING_CREDIT_IG_URL,
  OPENING_DURATION_MS,
  OPENING_HEIGHT,
  OPENING_SCENE_BOUNDS,
  OPENING_WIDTH,
} from '../game/openingTimeline';
import {
  OpeningImagesMap,
  preloadOpeningImages,
  recordOpeningWebm,
  renderOpeningFrame,
} from '../game/openingCanvas';
import { playOpeningJingle } from '../game/sound';

interface OpeningVideoModalProps {
  open: boolean;
  totalQuestionCount: number;
  initialSoundEnabled?: boolean;
  onClose: () => void;
  onStartQuiz?: () => void;
}

const SCENE_MARKERS = [
  { label: 'Intro', ms: 0 },
  { label: 'Logo', ms: OPENING_SCENE_BOUNDS.coldOpenEnd },
  { label: 'Fitur', ms: OPENING_SCENE_BOUNDS.logoRevealEnd },
  { label: 'Update', ms: OPENING_SCENE_BOUNDS.featuresEnd },
  { label: 'Kredit', ms: OPENING_SCENE_BOUNDS.updateNoticeEnd },
];

export const OpeningVideoModal: React.FC<OpeningVideoModalProps> = ({
  open,
  totalQuestionCount,
  initialSoundEnabled = true,
  onClose,
  onStartQuiz,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<OpeningImagesMap>({});
  const rafRef = useRef<number>(0);
  const lastFrameTsRef = useRef<number>(0);
  const elapsedRef = useRef<number>(0);
  const stopAudioRef = useRef<(() => void) | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [soundOn, setSoundOn] = useState(initialSoundEnabled);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordPct, setRecordPct] = useState(0);
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  const stopAudio = useCallback(() => {
    if (stopAudioRef.current) {
      stopAudioRef.current();
      stopAudioRef.current = null;
    }
  }, []);

  const drawAt = useCallback(
    (ms: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      renderOpeningFrame(ctx, ms, {
        totalQuestionCount,
        images: imagesRef.current,
      });
    },
    [totalQuestionCount]
  );

  // Sync sound pref whenever modal opens
  useEffect(() => {
    if (open) {
      setSoundOn(initialSoundEnabled);
      setExportMsg(null);
      setFinished(false);
      elapsedRef.current = 0;
      setElapsedMs(0);
      setIsPlaying(true);

      preloadOpeningImages().then((loaded) => {
        imagesRef.current = loaded;
        drawAt(elapsedRef.current);
      });
    } else {
      stopAudio();
      window.cancelAnimationFrame(rafRef.current);
    }
  }, [open, initialSoundEnabled, drawAt, stopAudio]);

  // Playback animation loop
  useEffect(() => {
    if (!open || !isPlaying) {
      window.cancelAnimationFrame(rafRef.current);
      return;
    }

    lastFrameTsRef.current = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(100, now - lastFrameTsRef.current);
      lastFrameTsRef.current = now;
      const next = Math.min(OPENING_DURATION_MS, elapsedRef.current + dt);
      elapsedRef.current = next;
      drawAt(next);
      setElapsedMs(next);

      if (next >= OPENING_DURATION_MS) {
        setIsPlaying(false);
        setFinished(true);
        stopAudio();
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);

    return () => window.cancelAnimationFrame(rafRef.current);
  }, [open, isPlaying, drawAt, stopAudio]);

  // Try starting audio when playing from beginning with sound enabled
  useEffect(() => {
    if (!open) return;
    if (!isPlaying || !soundOn || elapsedRef.current > 250) {
      if (!isPlaying || !soundOn) stopAudio();
      return;
    }
    stopAudio();
    stopAudioRef.current = playOpeningJingle(true);
    return () => {
      stopAudio();
    };
  }, [open, isPlaying, soundOn, stopAudio]);

  // Close with Escape
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopAudio();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, stopAudio]);

  // Track fullscreen changes
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const handleReplay = () => {
    stopAudio();
    elapsedRef.current = 0;
    setElapsedMs(0);
    setFinished(false);
    drawAt(0);
    setIsPlaying(true);
    if (soundOn) {
      stopAudioRef.current = playOpeningJingle(true);
    }
  };

  const handleTogglePlay = () => {
    if (finished || elapsedRef.current >= OPENING_DURATION_MS) {
      handleReplay();
      return;
    }
    setIsPlaying((prev) => {
      const next = !prev;
      if (!next) stopAudio();
      return next;
    });
  };

  const handleSeek = (nextMs: number) => {
    stopAudio();
    const clamped = Math.max(0, Math.min(OPENING_DURATION_MS, nextMs));
    elapsedRef.current = clamped;
    setElapsedMs(clamped);
    setFinished(clamped >= OPENING_DURATION_MS);
    drawAt(clamped);
  };

  const handleToggleSound = () => {
    setSoundOn((prev) => {
      const next = !prev;
      if (!next) {
        stopAudio();
      } else if (isPlaying && elapsedRef.current < 400) {
        stopAudioRef.current = playOpeningJingle(true);
      }
      return next;
    });
  };

  const handleToggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      // ignore fullscreen restrictions in embedded iframes
    }
  };

  const handleDownloadVideo = async () => {
    if (recording) return;
    setRecording(true);
    setRecordPct(0);
    setExportMsg('Menyiapkan rekaman video 720p...');
    stopAudio();
    try {
      const result = await recordOpeningWebm({
        totalQuestionCount,
        images: imagesRef.current,
        includeAudio: soundOn,
        onProgress: (pct) => setRecordPct(pct),
      });
      const url = URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `HAH-Opening-Video.${result.ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setExportMsg(
        result.hasAudio
          ? `Berhasil diunduh: HAH-Opening-Video.${result.ext} (dengan audio)`
          : `Berhasil diunduh: HAH-Opening-Video.${result.ext}`
      );
    } catch (err) {
      setExportMsg(
        err instanceof Error
          ? err.message
          : 'Browser tidak mendukung ekspor video otomatis.'
      );
    } finally {
      setRecording(false);
    }
  };

  if (!open) return null;

  const progressPct = Math.round((elapsedMs / OPENING_DURATION_MS) * 100);
  const currentSec = (elapsedMs / 1000).toFixed(1);
  const totalSec = (OPENING_DURATION_MS / 1000).toFixed(1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Video Opening Website HAH?!"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-3 sm:p-6"
    >
      <div
        ref={containerRef}
        className="w-full max-w-5xl rounded-3xl bg-[#0B1120] border-2 border-[#FACC15]/40 shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-display font-extrabold text-base sm:text-lg text-[#FACC15] tracking-tight">
              HAH?!
            </span>
            <span className="text-xs sm:text-sm font-semibold text-slate-300 truncate">
              Video Opening<span className="hidden sm:inline"> Resmi · 1280×720</span>
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                stopAudio();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Lewati
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 16:9 Canvas Video Stage */}
        <div className="relative w-full aspect-video bg-[#0B1120] select-none">
          <canvas
            ref={canvasRef}
            width={OPENING_WIDTH}
            height={OPENING_HEIGHT}
            onClick={handleTogglePlay}
            className="w-full h-full block cursor-pointer"
          />

          {/* Subtle overlay action buttons when video finishes */}
          {finished && !recording && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-2.5 px-4">
              {onStartQuiz && (
                <button
                  type="button"
                  onClick={() => {
                    stopAudio();
                    onStartQuiz();
                  }}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] font-display font-extrabold text-sm px-5 py-2.5 shadow-xl cursor-pointer hover:brightness-105"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Main Sekarang!
                </button>
              )}
              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#111827]/90 text-white border border-white/25 font-bold text-sm px-4 py-2.5 shadow-xl cursor-pointer hover:bg-[#1E293B]"
              >
                <RotateCcw className="w-4 h-4" />
                Putar Ulang
              </button>
            </div>
          )}
        </div>

        {/* Timeline Scrubber & Controls */}
        <div className="px-4 py-3.5 sm:px-5 bg-[#111827] space-y-3 border-t border-white/10">
          {/* Timeline bar */}
          <div className="space-y-1.5">
            <input
              type="range"
              min={0}
              max={OPENING_DURATION_MS}
              step={50}
              value={Math.round(elapsedMs)}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Geser durasi video opening"
              className="w-full accent-[#FACC15] h-1.5 cursor-pointer"
            />
            <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-400">
              <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                {SCENE_MARKERS.map((m) => (
                  <button
                    key={m.label}
                    type="button"
                    onClick={() => handleSeek(m.ms)}
                    className="hover:text-[#FACC15] transition-colors cursor-pointer"
                  >
                    {m.label}
                  </button>
                ))}
                <a
                  href={OPENING_CREDIT_IG_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-pink-300 hover:text-[#FACC15] font-semibold transition-colors"
                >
                  IG {OPENING_CREDIT_IG}
                </a>
              </div>
              <span className="tabular-nums shrink-0">
                {currentSec}s / {totalSec}s · {progressPct}%
              </span>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-xs font-bold px-3.5 py-2 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                {isPlaying ? 'Jeda' : finished ? 'Ulang' : 'Putar'}
              </button>
              <button
                type="button"
                onClick={handleReplay}
                aria-label="Putar ulang video"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleSound}
                aria-label={soundOn ? 'Matikan suara' : 'Aktifkan suara'}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold cursor-pointer ${
                  soundOn
                    ? 'bg-emerald-600/90 hover:bg-emerald-600 text-white'
                    : 'bg-white/10 hover:bg-white/20 text-slate-300'
                }`}
              >
                {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span className="hidden sm:inline">{soundOn ? 'Suara Aktif' : 'Bisu'}</span>
              </button>
            </div>

            <button
              type="button"
              disabled={recording}
              onClick={handleDownloadVideo}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FACC15] hover:bg-yellow-300 text-[#111827] text-xs font-extrabold px-4 py-2 disabled:opacity-60 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {recording ? `Merekam... ${recordPct}%` : 'Unduh Video (.webm)'}
            </button>
          </div>

          {exportMsg && (
            <p className="text-xs font-medium text-emerald-300" role="status">
              {exportMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
