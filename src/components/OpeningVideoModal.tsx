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
  OPENING_WIDTH,
} from '../game/openingTimeline';
import {
  OpeningImagesMap,
  preloadOpeningImages,
  renderOpeningFrame,
} from '../game/openingCanvas';

const OPENING_MP4_URL = '/hah-opening.mp4';
const MP4_TOTAL_SEC = 12;

interface OpeningVideoModalProps {
  open: boolean;
  totalQuestionCount: number;
  initialSoundEnabled?: boolean;
  onClose: () => void;
  onStartQuiz?: () => void;
}

const SCENE_MARKERS = [
  { label: 'Intro', sec: 0 },
  { label: 'Logo', sec: 1.9 },
  { label: '14K+ Soal', sec: 3.7 },
  { label: 'Party & TV', sec: 5.5 },
  { label: 'Update', sec: 7.3 },
  { label: 'Kredit', sec: 9.6 },
];

export const OpeningVideoModal: React.FC<OpeningVideoModalProps> = ({
  open,
  totalQuestionCount,
  initialSoundEnabled = true,
  onClose,
  onStartQuiz,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<OpeningImagesMap>({});
  const rafRef = useRef<number>(0);
  const fallbackStartRef = useRef<number>(0);

  const [useFallbackCanvas, setUseFallbackCanvas] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(MP4_TOTAL_SEC);
  const [soundOn, setSoundOn] = useState(initialSoundEnabled);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [finished, setFinished] = useState(false);

  // Reset state whenever modal opens
  useEffect(() => {
    if (!open) {
      window.cancelAnimationFrame(rafRef.current);
      if (videoRef.current) {
        videoRef.current.pause();
      }
      return;
    }
    setUseFallbackCanvas(false);
    setFinished(false);
    setCurrentSec(0);
    setDurationSec(MP4_TOTAL_SEC);
    setSoundOn(initialSoundEnabled);
    setIsPlaying(true);

    const v = videoRef.current;
    if (v) {
      v.currentTime = 0;
      v.muted = !initialSoundEnabled;
      const playPromise = v.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Autoplay with audio may be blocked by browser policy; retry muted so video plays smoothly
          v.muted = true;
          setSoundOn(false);
          v.play().catch(() => setIsPlaying(false));
        });
      }
    }
  }, [open, initialSoundEnabled]);

  // Fallback canvas renderer if MP4 fails to load
  const drawFallbackAt = useCallback(
    (ms: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      renderOpeningFrame(ctx, ms, { totalQuestionCount, images: imagesRef.current });
    },
    [totalQuestionCount]
  );

  useEffect(() => {
    if (!open || !useFallbackCanvas) return;
    preloadOpeningImages().then((loaded) => {
      imagesRef.current = loaded;
      drawFallbackAt(currentSec * 1000);
    });
  }, [open, useFallbackCanvas, drawFallbackAt]);

  useEffect(() => {
    if (!open || !useFallbackCanvas || !isPlaying) {
      window.cancelAnimationFrame(rafRef.current);
      return;
    }
    fallbackStartRef.current = performance.now() - currentSec * 1000;
    const tick = (now: number) => {
      const ms = Math.min(OPENING_DURATION_MS, now - fallbackStartRef.current);
      drawFallbackAt(ms);
      setCurrentSec(ms / 1000);
      if (ms >= OPENING_DURATION_MS) {
        setIsPlaying(false);
        setFinished(true);
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafRef.current);
  }, [open, useFallbackCanvas, isPlaying, drawFallbackAt]);

  // Escape key & fullscreen tracking
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, [open, onClose]);

  const handleTogglePlay = () => {
    if (finished || currentSec >= durationSec - 0.1) {
      handleReplay();
      return;
    }
    if (useFallbackCanvas) {
      setIsPlaying((p) => !p);
      return;
    }
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const handleReplay = () => {
    setFinished(false);
    setCurrentSec(0);
    if (useFallbackCanvas) {
      drawFallbackAt(0);
      setIsPlaying(true);
      return;
    }
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.play().then(() => setIsPlaying(true)).catch(() => {});
  };

  const handleSeek = (sec: number) => {
    const clamped = Math.max(0, Math.min(durationSec, sec));
    setCurrentSec(clamped);
    setFinished(clamped >= durationSec - 0.1);
    if (useFallbackCanvas) {
      drawFallbackAt(clamped * 1000);
      return;
    }
    const v = videoRef.current;
    if (v) v.currentTime = clamped;
  };

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    if (videoRef.current) {
      videoRef.current.muted = !next;
    }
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
      // ignore iframe restrictions
    }
  };

  if (!open) return null;

  const progressPct = durationSec > 0 ? Math.min(100, Math.round((currentSec / durationSec) * 100)) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Video Opening Website HAH?! (MP4)"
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
              Video Opening Resmi<span className="hidden sm:inline"> · MP4 1280×720 HD</span>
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
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Lewati
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 16:9 Real MP4 Video Stage (with Canvas fallback) */}
        <div className="relative w-full aspect-video bg-[#0B1120] select-none">
          {useFallbackCanvas ? (
            <canvas
              ref={canvasRef}
              width={OPENING_WIDTH}
              height={OPENING_HEIGHT}
              onClick={handleTogglePlay}
              className="w-full h-full block cursor-pointer"
            />
          ) : (
            <video
              ref={videoRef}
              src={OPENING_MP4_URL}
              playsInline
              preload="auto"
              onClick={handleTogglePlay}
              onLoadedMetadata={(e) => {
                const dur = e.currentTarget.duration;
                if (Number.isFinite(dur) && dur > 0) setDurationSec(dur);
              }}
              onTimeUpdate={(e) => setCurrentSec(e.currentTarget.currentTime)}
              onPlay={() => {
                setIsPlaying(true);
                setFinished(false);
              }}
              onPause={() => setIsPlaying(false)}
              onEnded={() => {
                setIsPlaying(false);
                setFinished(true);
              }}
              onError={() => {
                setUseFallbackCanvas(true);
                setDurationSec(OPENING_DURATION_MS / 1000);
              }}
              className="w-full h-full object-contain bg-[#0B1120] block cursor-pointer"
            />
          )}

          {finished && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-2.5 px-4">
              {onStartQuiz && (
                <button
                  type="button"
                  onClick={onStartQuiz}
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
          <div className="space-y-1.5">
            <input
              type="range"
              min={0}
              max={durationSec}
              step={0.1}
              value={currentSec}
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
                    onClick={() => handleSeek(m.sec)}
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
                {currentSec.toFixed(1)}s / {durationSec.toFixed(1)}s · {progressPct}%
              </span>
            </div>
          </div>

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

            <a
              href={OPENING_MP4_URL}
              download="HAH-Opening-Video.mp4"
              className="inline-flex items-center gap-2 rounded-xl bg-[#FACC15] hover:bg-yellow-300 text-[#111827] text-xs font-extrabold px-4 py-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Unduh Video (.mp4)
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
