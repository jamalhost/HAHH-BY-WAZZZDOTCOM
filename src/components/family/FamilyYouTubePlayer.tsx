import React, { useEffect, useRef, useState } from 'react';
import { BellRing, ExternalLink, Pause, Play, Tv } from 'lucide-react';

interface FamilyYouTubePlayerProps {
  videoId: string;
  playing: boolean;
  buzzedByName?: string;
  onManualPlayPause?: (playing: boolean) => void;
}

function sendIframeCommand(
  iframe: HTMLIFrameElement | null,
  func: 'playVideo' | 'pauseVideo'
) {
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

function sendListeningHandshake(iframe: HTMLIFrameElement | null) {
  if (!iframe?.contentWindow) return;
  try {
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: 'listening', id: 'hah_yt_player', channel: 'widget' }),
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

  // Reset loaded flag whenever video changes so commands wait for the new iframe
  useEffect(() => {
    setIframeLoaded(false);
  }, [videoId]);

  // Sync play/pause via YouTube IFrame postMessage API with staggered retries for TV browsers
  useEffect(() => {
    if (!videoId || !iframeLoaded) return;
    const cmd = playing ? 'playVideo' : 'pauseVideo';
    sendListeningHandshake(iframeRef.current);
    sendIframeCommand(iframeRef.current, cmd);
    const t1 = window.setTimeout(() => sendIframeCommand(iframeRef.current, cmd), 180);
    const t2 = window.setTimeout(() => sendIframeCommand(iframeRef.current, cmd), 550);
    const t3 = window.setTimeout(() => sendIframeCommand(iframeRef.current, cmd), 1100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [playing, videoId, iframeLoaded]);

  // Also re-apply pause/play right when YouTube iframe broadcasts its ready event
  useEffect(() => {
    if (!videoId) return;
    const onMessage = (ev: MessageEvent) => {
      if (typeof ev.origin === 'string' && !ev.origin.includes('youtube')) return;
      if (ev.source !== iframeRef.current?.contentWindow) return;
      try {
        const data = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
        if (data?.event === 'onReady' || data?.event === 'initialDelivery') {
          sendIframeCommand(iframeRef.current, playing ? 'playVideo' : 'pauseVideo');
        }
      } catch {
        // ignore non-JSON messages
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [videoId, playing]);

  if (!videoId) {
    return (
      <div className="aspect-video w-full rounded-3xl bg-slate-950 border-2 border-white/15 flex flex-col items-center justify-center gap-3 text-center p-6">
        <Tv className="w-12 h-12 text-[#FACC15]" />
        <p className="font-display font-extrabold text-xl text-white">
          Belum Ada Video YouTube Diputar
        </p>
        <p className="text-sm text-slate-300 max-w-md">
          Tempel link video YouTube quiz di bawah ini (youtube.com/watch?v=... atau youtu.be/...) lalu tekan Putar Video.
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
            sendListeningHandshake(iframeRef.current);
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

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold text-slate-300">
            Status Video:{' '}
            <strong className={playing ? 'text-emerald-400' : 'text-[#FACC15]'}>
              {playing ? 'Sedang Diputar' : 'Dijeda (Pause)'}
            </strong>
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
        {onManualPlayPause && (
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
        )}
      </div>
    </div>
  );
};
