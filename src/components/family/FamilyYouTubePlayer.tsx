import React, { useEffect, useRef, useState } from 'react';
import { BellRing, Pause, Play, Tv } from 'lucide-react';

interface FamilyYouTubePlayerProps {
  videoId: string;
  playing: boolean;
  buzzedByName?: string;
  onManualPlayPause?: (playing: boolean) => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerHandle }) => void;
            onStateChange?: (e: { data: number }) => void;
          };
        }
      ) => YTPlayerHandle;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerHandle {
  playVideo: () => void;
  pauseVideo: () => void;
  loadVideoById: (id: string) => void;
  destroy: () => void;
}

function sendIframeCommand(iframe: HTMLIFrameElement | null, func: 'playVideo' | 'pauseVideo') {
  if (!iframe?.contentWindow) return;
  try {
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func, args: [] }),
      '*'
    );
  } catch {
    // ignore cross-origin restrictions
  }
}

export const FamilyYouTubePlayer: React.FC<FamilyYouTubePlayerProps> = ({
  videoId,
  playing,
  buzzedByName,
  onManualPlayPause,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [iframeLoaded, setIframeLoaded] = useState(false);

  // Sync play/pause via YouTube IFrame postMessage API (zero race conditions, works across reloads)
  useEffect(() => {
    if (!videoId || !iframeLoaded) return;
    const cmd = playing ? 'playVideo' : 'pauseVideo';
    sendIframeCommand(iframeRef.current, cmd);
    // Double-send slightly later for TV browsers that finish buffering slowly
    const timer = window.setTimeout(() => {
      sendIframeCommand(iframeRef.current, cmd);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [playing, videoId, iframeLoaded]);

  if (!videoId) {
    return (
      <div className="aspect-video w-full rounded-3xl bg-slate-950 border-2 border-white/15 flex flex-col items-center justify-center gap-3 text-center p-6">
        <Tv className="w-12 h-12 text-[#FACC15]" />
        <p className="font-display font-extrabold text-xl text-white">
          Belum Ada Video YouTube Diputar
        </p>
        <p className="text-sm text-slate-300 max-w-md">
          Tempel link video YouTube quiz di bawah ini (youtube.com/watch?v=... atau youtu.be/...) untuk langsung mulai bermain dengan bel!
        </p>
      </div>
    );
  }

  const originParam =
    typeof window !== 'undefined' && window.location.origin
      ? `&origin=${encodeURIComponent(window.location.origin)}`
      : '';
  const embedSrc = `https://www.youtube.com/embed/${encodeURIComponent(
    videoId
  )}?enablejsapi=1&rel=0&modestbranding=1&playsinline=1&autoplay=${playing ? 1 : 0}${originParam}`;

  return (
    <div className="space-y-2.5">
      <div className="relative aspect-video w-full rounded-3xl overflow-hidden bg-black border-4 border-[#111827] shadow-2xl">
        <iframe
          key={videoId}
          ref={iframeRef}
          src={embedSrc}
          title="YouTube Quiz Player"
          onLoad={() => {
            setIframeLoaded(true);
            sendIframeCommand(iframeRef.current, playing ? 'playVideo' : 'pauseVideo');
          }}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="w-full h-full border-0"
        />

        {buzzedByName && (
          <div className="pointer-events-none absolute top-4 left-4 right-4 flex justify-center">
            <div className="inline-flex items-center gap-2.5 rounded-2xl bg-[#FACC15] text-[#111827] border-4 border-[#111827] px-5 py-2.5 shadow-2xl animate-bounce">
              <BellRing className="w-6 h-6" />
              <span className="font-display font-extrabold text-lg sm:text-xl">
                {buzzedByName} TEKAN BEL! Video Di-Pause
              </span>
            </div>
          </div>
        )}
      </div>

      {onManualPlayPause && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-300">
            Status Video:{' '}
            <strong className={playing ? 'text-emerald-400' : 'text-[#FACC15]'}>
              {playing ? 'Sedang Diputar' : 'Dijeda (Pause)'}
            </strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onManualPlayPause(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-2 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" /> Putar
            </button>
            <button
              type="button"
              onClick={() => onManualPlayPause(false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#111827] font-bold px-3.5 py-2 cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5 fill-current" /> Pause
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
