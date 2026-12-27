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
