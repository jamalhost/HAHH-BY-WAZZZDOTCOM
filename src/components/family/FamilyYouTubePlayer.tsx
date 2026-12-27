import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BellRing, ExternalLink, Pause, Play, Tv } from 'lucide-react';
import { buildYouTubeEmbedUrl, formatPlaybackTime } from '../../game/youtubeHelper';

interface FamilyYouTubePlayerProps {
  videoId: string;
  playing: boolean;
  buzzedByName?: string;
  onManualPlayPause?: (playing: boolean) => void;
}

const WIDGET_ID = 'hah_yt_player';

// YouTube IFrame API player states
const YT_UNSTARTED = -1;
const YT_ENDED = 0;
const YT_PLAYING = 1;
const YT_PAUSED = 2;
const YT_BUFFERING = 3;
const YT_CUED = 5;

function sendIframeCommand(
  iframe: HTMLIFrameElement | null,
  func: 'playVideo' | 'pauseVideo'
) {
  if (!iframe?.contentWindow) return;
  try {
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func, args: [], id: WIDGET_ID, channel: 'widget' }),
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
      JSON.stringify({ event: 'listening', id: WIDGET_ID, channel: 'widget' }),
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
  const readyRef = useRef(false);
  const playingRef = useRef(playing);
  const actualStateRef = useRef<number>(YT_UNSTARTED);
  const frozenVideoRef = useRef<{ id: string; initialAutoplay: boolean }>({
    id: videoId,
    initialAutoplay: playing,
  });

  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(0);

  // Always keep latest desired playing state for async event callbacks
  playingRef.current = playing;

  // Freeze initialAutoplay per videoId so toggling `playing` NEVER changes iframe.src.
  // Changing iframe.src reloads the player (black screen on pause & restart from 0:00 on resume).
  if (frozenVideoRef.current.id !== videoId) {
    frozenVideoRef.current = {
      id: videoId,
      initialAutoplay: playing,
    };
  }
  const initialAutoplayForVideo = frozenVideoRef.current.initialAutoplay;

  const embedSrc = useMemo(() => {
    if (!videoId) return '';
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : undefined;
    return buildYouTubeEmbedUrl(videoId, {
      initialAutoplay: initialAutoplayForVideo,
      origin,
    });
  }, [videoId, initialAutoplayForVideo]);

  // Reset runtime player tracking when the video itself changes
  useEffect(() => {
    readyRef.current = false;
    actualStateRef.current = YT_UNSTARTED;
    setIframeLoaded(false);
    setCurrentTimeSec(0);
  }, [videoId]);

  // Listen to YouTube IFrame postMessage events to track readiness, state, and timestamp
  useEffect(() => {
    if (!videoId) return;
    const onMessage = (ev: MessageEvent) => {
      if (typeof ev.origin === 'string' && !ev.origin.includes('youtube')) return;
      if (ev.source !== iframeRef.current?.contentWindow) return;

      let data: {
        event?: string;
        info?: number | { playerState?: number; currentTime?: number };
      } | null = null;

      try {
        data = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
      } catch {
        return;
      }
      if (!data) return;

      if (data.event === 'onReady' || data.event === 'initialDelivery') {
        readyRef.current = true;
        if (typeof data.info === 'object' && data.info !== null) {
          if (typeof data.info.playerState === 'number') {
            actualStateRef.current = data.info.playerState;
          }
          if (typeof data.info.currentTime === 'number' && Number.isFinite(data.info.currentTime)) {
            setCurrentTimeSec(data.info.currentTime);
          }
        }
        const desiredPlay = playingRef.current;
        const st = actualStateRef.current;
        if (desiredPlay && st !== YT_PLAYING && st !== YT_BUFFERING) {
          sendIframeCommand(iframeRef.current, 'playVideo');
        } else if (!desiredPlay && (st === YT_PLAYING || st === YT_BUFFERING)) {
          sendIframeCommand(iframeRef.current, 'pauseVideo');
        }
        return;
      }

      if (data.event === 'onStateChange' && typeof data.info === 'number') {
        actualStateRef.current = data.info;
        return;
      }

      if (data.event === 'infoDelivery' && typeof data.info === 'object' && data.info !== null) {
        readyRef.current = true;
        if (typeof data.info.playerState === 'number') {
          actualStateRef.current = data.info.playerState;
        }
        if (typeof data.info.currentTime === 'number' && Number.isFinite(data.info.currentTime)) {
          const t = data.info.currentTime;
          setCurrentTimeSec((prev) => (Math.floor(prev) === Math.floor(t) ? prev : t));
        }
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [videoId]);

  // Periodically send listening handshake until YouTube confirms it is ready
  useEffect(() => {
    if (!videoId || !iframeLoaded) return;
    sendListeningHandshake(iframeRef.current);
    const timers = [150, 450, 900, 1800].map((delay) =>
      window.setTimeout(() => {
        if (!readyRef.current) {
          sendListeningHandshake(iframeRef.current);
        }
      }, delay)
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [videoId, iframeLoaded]);

  // Pause or resume via postMessage ONLY (never reloads iframe or restarts video)
  useEffect(() => {
    if (!videoId || !iframeLoaded) return;
    const cmd = playing ? 'playVideo' : 'pauseVideo';

    const dispatchIfNeeded = () => {
      const st = actualStateRef.current;
      if (playing) {
        // Already playing or buffering — do not resend
        if (st === YT_PLAYING || st === YT_BUFFERING) return;
      } else {
        // Already paused, ended, or cued — do not resend
        if (st === YT_PAUSED || st === YT_ENDED || st === YT_CUED) return;
        // Never force pause on an unstarted video before it starts playing
        if (st === YT_UNSTARTED && !readyRef.current) return;
      }
      sendIframeCommand(iframeRef.current, cmd);
    };

    dispatchIfNeeded();
    const timers = [180, 500, 1000].map((delay) => window.setTimeout(dispatchIfNeeded, delay));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [playing, videoId, iframeLoaded]);

  const handleManualControl = (playNow: boolean) => {
    // Fire immediately inside the click gesture so TV/mobile browsers allow resume playback
    sendListeningHandshake(iframeRef.current);
    sendIframeCommand(iframeRef.current, playNow ? 'playVideo' : 'pauseVideo');
    onManualPlayPause?.(playNow);
  };

  if (!videoId || !embedSrc) {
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

  return (
    <div className="space-y-2.5">
      <div className="relative aspect-video w-full rounded-3xl overflow-hidden bg-black border-4 border-[#111827] shadow-2xl">
        <iframe
          key={videoId}
          ref={iframeRef}
          src={embedSrc}
          title="YouTube Quiz Player"
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => {
            setIframeLoaded(true);
            sendListeningHandshake(iframeRef.current);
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
            {currentTimeSec > 0 && (
              <span className="ml-2 font-mono text-slate-200">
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
        {onManualPlayPause && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleManualControl(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-2 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" /> Putar
            </button>
            <button
              type="button"
              onClick={() => handleManualControl(false)}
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
