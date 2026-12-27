/**
 * Pure helpers for Mode Keluarga TV — YouTube Quiz (Bel + Lisan).
 */

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts an 11-character YouTube video ID from common URL formats:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/live/VIDEO_ID
 * - raw 11-character video ID
 */
export function extractYouTubeVideoId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (YOUTUBE_ID_RE.test(trimmed)) return trimmed;

  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProto);
    const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');

    if (host === 'youtu.be') {
      const seg = url.pathname.replace(/^\/+/, '').split('/')[0];
      return YOUTUBE_ID_RE.test(seg) ? seg : null;
    }

    if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'music.youtube.com') {
      const vParam = url.searchParams.get('v');
      if (vParam && YOUTUBE_ID_RE.test(vParam)) return vParam;

      const parts = url.pathname.split('/').filter(Boolean);
      const markerIdx = parts.findIndex((p) => ['shorts', 'embed', 'live', 'v'].includes(p));
      if (markerIdx !== -1 && parts[markerIdx + 1] && YOUTUBE_ID_RE.test(parts[markerIdx + 1])) {
        return parts[markerIdx + 1];
      }
    }
  } catch {
    return null;
  }

  // Fallback regex for messy pasted strings containing v= or youtu.be/
  const match = trimmed.match(/(?:v=|youtu\.be\/|\/shorts\/|\/embed\/|\/live\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

export function clampQuizPointSetting(raw: number, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  return Math.max(-500, Math.min(1000, Math.round(raw)));
}

export function formatPointDelta(pts: number): string {
  const rounded = Math.round(pts);
  if (rounded > 0) return `+${rounded}`;
  return String(rounded);
}

export function applySignedPlayerScore(
  currentScore: number,
  delta: number,
  allowNegative = true
): number {
  const next = Math.round((currentScore || 0) + delta);
  const minVal = allowNegative ? -100000 : 0;
  return Math.max(minVal, Math.min(100000, next));
}

/**
 * Builds an embed URL whose params stay frozen for the lifetime of a videoId.
 * Never pass reactive `playing` state here after mount — changing `iframe.src`
 * reloads the player, causing black screens on pause and restarting from 0:00.
 */
export function buildYouTubeEmbedUrl(
  videoId: string,
  options?: { initialAutoplay?: boolean; origin?: string }
): string {
  const cleanId = extractYouTubeVideoId(videoId);
  if (!cleanId) return '';
  const params = new URLSearchParams({
    enablejsapi: '1',
    rel: '0',
    playsinline: '1',
    controls: '1',
    fs: '1',
    iv_load_policy: '3',
    autoplay: options?.initialAutoplay ? '1' : '0',
  });
  if (options?.origin) {
    params.set('origin', options.origin);
  }
  return `https://www.youtube.com/embed/${encodeURIComponent(cleanId)}?${params.toString()}`;
}

export function formatPlaybackTime(seconds: number): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) {
    return '00:00';
  }
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function parseCustomPointDelta(raw: string): number | null {
  const cleaned = raw.trim().replace(/[−–]/g, '-').replace(/^\+/, '');
  if (!cleaned || !/^-?\d+$/.test(cleaned)) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return null;
  return Math.max(-500, Math.min(1000, Math.round(num)));
}

export function clampSeekSeconds(target: number, duration?: number): number {
  if (!Number.isFinite(target) || target < 0) return 0;
  if (typeof duration === 'number' && Number.isFinite(duration) && duration > 0) {
    return Math.min(Math.floor(duration), Math.max(0, Math.floor(target)));
  }
  return Math.max(0, Math.floor(target));
}


