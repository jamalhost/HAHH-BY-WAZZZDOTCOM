import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BellRing,
  ExternalLink,
  FastForward,
  Hand,
  Pause,
  Play,
  Rewind,
  Tv,
  Zap,
} from 'lucide-react';
import {
  buildYouTubeEmbedUrl,
  clampSeekSeconds,
  formatPlaybackTime,
} from '../../game/youtubeHelper';

interface FamilyYouTubePlayerProps {
  videoId: string;
  playing: boolean;
  buzzedByName?: string;
  manualMode: boolean;
  onToggleManualMode?: () => void;
  onManualPlayPause?: (playing: boolean) => void;
  canControl?: boolean;
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const YT_PLAYING = 1;
const YT_PAUSED = 2;
const YT_BUFFERING = 3;

let ytApiPromise: Promise<YTGlobal | null> | null = null;

function loadYouTubeIframeApi(): Promise<YTGlobal | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTGlobal | null>((resolve) => {
    let settled = false;
    const finish = (yt: YTGlobal | null) => {
      if (settled) return;
      settled = true;
      resolve(yt);
    };

    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevCallback === 'function') prevCallback();
      finish(window.YT?.Player ? window.YT : null);
    };

    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => finish(null);
      document.head.appendChild(script);
    }

    // Timeout fallback so TV/adblock browsers still show clean embed iframe
    window.setTimeout(() => finish(window.YT?.Player ? window.YT : null), 4500);
  });

  return ytApiPromise;
}

export const FamilyYouTubePlayer: React.FC<FamilyYouTubePlayerProps> = ({
  videoId,
  playing,
  buzzedByName,
  manualMode,
  onToggleManualMode,
  onManualPlayPause,
  canControl = true,
}) => {
  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const readyRef = useRef(false);
  const playingRef = useRef(playing);
  const manualModeRef = useRef(manualMode);

  const [apiFallback, setApiFallback] = useState(false);
  const [localPlayingLabel, setLocalPlayingLabel] = useState<'playing' | 'paused' | 'idle'>('idle');
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [embedErrorCode, setEmbedErrorCode] = useState<number | null>(null);

  playingRef.current = playing;
  manualModeRef.current = manualMode;

  // Fallback immutable URL — NEVER includes reactive `playing` so iframe never reloads!
  const fallbackSrc = useMemo(() => {
    if (!videoId) return '';
    return buildYouTubeEmbedUrl(videoId, { initialAutoplay: false });
  }, [videoId]);

  // Mount official YouTube IFrame Player API once per videoId
  useEffect(() => {
    if (!videoId) return;
    let cancelled = false;
    readyRef.current = false;
    setApiFallback(false);
    setEmbedErrorCode(null);
    setCurrentTimeSec(0);
    setLocalPlayingLabel('idle');

    // Destroy previous player instance before mounting a new video
    if (ytPlayerRef.current) {
      try {
        ytPlayerRef.current.destroy();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
    }

    loadYouTubeIframeApi().then((YT) => {
      if (cancelled || !playerHostRef.current) return;
      if (!YT?.Player) {
        setApiFallback(true);
        return;
      }

      // Create fresh child node so YT.Player replaces cleanly without breaking React DOM
      playerHostRef.current.innerHTML = '';
      const mountNode = document.createElement('div');
      mountNode.style.width = '100%';
      mountNode.style.height = '100%';
      playerHostRef.current.appendChild(mountNode);

      try {
        const instance = new YT.Player(mountNode, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            enablejsapi: 1,
            rel: 0,
            playsinline: 1,
            controls: 1,
            fs: 1,
            iv_load_policy: 3,
            autoplay: 0,
          },
          events: {
            onReady: (ev) => {
              if (cancelled) return;
              ytPlayerRef.current = ev.target;
              readyRef.current = true;
              if (!manualModeRef.current && playingRef.current) {
                try {
                  ev.target.playVideo();
                } catch {
                  // autoplay may require user gesture
                }
              }
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              if (ev.data === YT_PLAYING || ev.data === YT_BUFFERING) {
                setLocalPlayingLabel('playing');
              } else if (ev.data === YT_PAUSED) {
                setLocalPlayingLabel('paused');
              }
              try {
                const t = ev.target.getCurrentTime();
                if (Number.isFinite(t) && t >= 0) setCurrentTimeSec(t);
              } catch {
                // ignore
              }
            },
            onError: (ev) => {
              if (cancelled) return;
              setEmbedErrorCode(ev.data);
            },
          },
        });
        ytPlayerRef.current = instance;
      } catch {
        setApiFallback(true);
      }
    });

    return () => {
      cancelled = true;
      readyRef.current = false;
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore
        }
        ytPlayerRef.current = null;
      }
    };
  }, [videoId]);

  // Poll timestamp cleanly from local YT.Player memory (zero Firestore writes)
  useEffect(() => {
    if (!videoId || apiFallback) return;
    const timer = window.setInterval(() => {
      const p = ytPlayerRef.current;
      if (!p || !readyRef.current) return;
      try {
        const t = p.getCurrentTime();
        if (Number.isFinite(t) && t >= 0) {
          setCurrentTimeSec((prev) => (Math.floor(prev) === Math.floor(t) ? prev : t));
        }
      } catch {
        // ignore
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [videoId, apiFallback]);

  // Auto-mode sync: ONLY sends pauseVideo/playVideo when manualMode is OFF
  useEffect(() => {
    if (manualMode) return;
    const p = ytPlayerRef.current;
    if (!p || !readyRef.current) return;
    try {
      const st = p.getPlayerState();
      if (playing) {
        if (st !== YT_PLAYING && st !== YT_BUFFERING) {
          p.playVideo();
        }
      } else if (st === YT_PLAYING || st === YT_BUFFERING) {
        p.pauseVideo();
      }
    } catch {
      // ignore if browser blocks programmatic call
    }
  }, [playing, manualMode, videoId]);

  const handleManualPlay = () => {
    const p = ytPlayerRef.current;
    if (p && readyRef.current) {
      try {
        p.playVideo();
        setLocalPlayingLabel('playing');
      } catch {
        // ignore
      }
    }
    onManualPlayPause?.(true);
  };

  const handleManualPause = () => {
    const p = ytPlayerRef.current;
    if (p && readyRef.current) {
      try {
        p.pauseVideo();
        setLocalPlayingLabel('paused');
        const t = p.getCurrentTime();
        if (Number.isFinite(t) && t >= 0) setCurrentTimeSec(t);
      } catch {
        // ignore
      }
    }
    onManualPlayPause?.(false);
  };

  const handleSeekBy = (deltaSec: number) => {
    const p = ytPlayerRef.current;
    if (!p || !readyRef.current) return;
    try {
      const curr = p.getCurrentTime() || 0;
      const dur = p.getDuration() || 0;
      const target = clampSeekSeconds(curr + deltaSec, dur > 0 ? dur : undefined);
      p.seekTo(target, true);
      setCurrentTimeSec(target);
    } catch {
      // ignore
    }
  };

  if (!videoId) {
    return (
      <div className="aspect-video w-full rounded-3xl bg-slate-950 border-2 border-white/15 flex flex-col items-center justify-center gap-3 text-center p-6">
        <Tv className="w-12 h-12 text-[#FACC15]" />
        <p className="font-display font-extrabold text-xl text-white">
          Room Siap! Belum Ada Video Diputar
        </p>
        <p className="text-sm text-slate-300 max-w-md">
          Link YouTube boleh diisi sekarang — tempel link di kolom bawah (youtube.com/watch?v=... atau youtu.be/...) lalu tekan <strong className="text-white">Putar Video</strong>.
        </p>
      </div>
    );
  }

  const effectiveStatus =
    localPlayingLabel === 'playing'
      ? 'Sedang Diputar'
      : localPlayingLabel === 'paused'
        ? 'Dijeda (Pause)'
        : playing
          ? 'Siap / Putar'
          : 'Dijeda (Pause)';

  const isStatusPlaying = localPlayingLabel === 'playing' || (localPlayingLabel === 'idle' && playing);

  return (
    <div className="space-y-3">
      <div className="relative aspect-video w-full rounded-3xl overflow-hidden bg-black border-4 border-[#111827] shadow-2xl">
        {apiFallback ? (
          <iframe
            key={videoId}
            src={fallbackSrc}
            title="YouTube Quiz Player"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="w-full h-full border-0"
          />
        ) : (
          <div ref={playerHostRef} className="w-full h-full" />
        )}

        {buzzedByName && (
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex justify-center">
            <div className="inline-flex items-center gap-2 rounded-2xl bg-[#FACC15] text-[#111827] border-4 border-[#111827] px-4 py-2 shadow-2xl animate-bounce">
              <BellRing className="w-5 h-5" />
              <span className="font-display font-extrabold text-base sm:text-lg">
                {buzzedByName} TEKAN BEL!{manualMode ? ' (Pause Manual)' : ' Video Di-Pause'}
              </span>
            </div>
          </div>
        )}
      </div>

      {embedErrorCode !== null && (
        <div className="rounded-2xl border border-amber-400/50 bg-amber-950/40 px-4 py-2.5 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            Video ini membatasi pemutaran embed di browser (Kode {embedErrorCode}). Buka video di tab YouTube lalu tetap gunakan panel skor manual di bawah!
          </span>
          <a
            href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-amber-400 text-slate-950 font-extrabold px-3 py-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Buka YouTube
          </a>
        </div>
      )}

      {/* Manual Video Controls Bar */}
      <div className="rounded-2xl bg-slate-950/75 border border-white/15 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="font-bold text-slate-300">
              Status:{' '}
              <strong className={isStatusPlaying ? 'text-emerald-400' : 'text-[#FACC15]'}>
                {effectiveStatus}
              </strong>
              {currentTimeSec > 0 && (
                <span className="ml-1.5 font-mono text-white">
                  · {formatPlaybackTime(currentTimeSec)}
                </span>
              )}
            </span>
            <a
              href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-sky-300 hover:underline"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Buka di YouTube
            </a>
          </div>

          {canControl && onToggleManualMode && (
            <button
              type="button"
              onClick={onToggleManualMode}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-extrabold cursor-pointer border ${
                manualMode
                  ? 'bg-[#FACC15] text-[#111827] border-[#FACC15]'
                  : 'bg-white/10 text-slate-100 border-white/20 hover:bg-white/20'
              }`}
            >
              {manualMode ? <Hand className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
              {manualMode ? 'Mode Manual Penuh (ON)' : 'Mode Otomatis Bel'}
            </button>
          )}
        </div>

        {canControl && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleManualPlay}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-display font-extrabold text-xs px-4 py-2.5 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" /> Putar Manual
            </button>
            <button
              type="button"
              onClick={handleManualPause}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#111827] font-display font-extrabold text-xs px-4 py-2.5 cursor-pointer"
            >
              <Pause className="w-4 h-4 fill-current" /> Pause Manual
            </button>
            {!apiFallback && (
              <>
                <button
                  type="button"
                  onClick={() => handleSeekBy(-10)}
                  className="inline-flex items-center gap-1 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-3 py-2.5 cursor-pointer"
                  title="Mundur 10 detik"
                >
                  <Rewind className="w-3.5 h-3.5" /> −10d
                </button>
                <button
                  type="button"
                  onClick={() => handleSeekBy(10)}
                  className="inline-flex items-center gap-1 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-3 py-2.5 cursor-pointer"
                  title="Maju 10 detik"
                >
                  <FastForward className="w-3.5 h-3.5" /> +10d
                </button>
              </>
            )}
          </div>
        )}

        <p className="text-[11px] text-slate-400 leading-relaxed">
          Tips: Kalau video tidak merespons otomatis di browser/Smart TV, aktifkan{' '}
          <strong className="text-slate-200">Mode Manual Penuh</strong> lalu tekan{' '}
          <strong className="text-slate-200">Pause/Play langsung di layar video YouTube</strong>{' '}
          (atau tombol <strong className="text-slate-200">Spasi</strong>). Panel Betul/Salah &amp; +/- di bawah tetap jalan 100%!
        </p>
      </div>
    </div>
  );
};
