export const OPENING_WIDTH = 1280;
export const OPENING_HEIGHT = 720;
export const OPENING_FPS = 30;
export const OPENING_DURATION_MS = 15000;
export const AUTOPLAY_INTRO_STORAGE_KEY = 'hah_autoplay_intro';
export const OPENING_CREDIT_IG = '@wazzz.dotcom';
export const OPENING_CREDIT_IG_URL = 'https://www.instagram.com/wazzz.dotcom/';
export const OPENING_CREDIT_ROLE = 'CREATED & DEVELOPED BY';
export const OPENING_CREDIT_SUB = 'UI/UX  ·  Game System  ·  Audio  ·  HAH?! Studio  ·  2026';

export type OpeningSceneId =
  | 'cold_open'
  | 'logo_reveal'
  | 'features'
  | 'update_notice'
  | 'finale';

export type OpeningImageKey = 'mascot' | 'solo' | 'daily' | 'trap';

export interface OpeningFeatureCard {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  bgHex: string;
  accentHex: string;
  badgeText: string;
  imageKey: OpeningImageKey;
  dynamicQuestionCount?: boolean;
}

export const OPENING_SCENE_BOUNDS = {
  coldOpenEnd: 2000,
  logoRevealEnd: 4200,
  featuresEnd: 9600,
  updateNoticeEnd: 11800,
  total: OPENING_DURATION_MS,
} as const;

export const OPENING_WORDS = [
  { text: 'MIKIR.', startMs: 0, endMs: 650, bg: '#2563EB', fg: '#FFFFFF' },
  { text: 'TEBAK.', startMs: 650, endMs: 1300, bg: '#FF5C8A', fg: '#FFFFFF' },
  { text: 'HAH?!', startMs: 1300, endMs: 2000, bg: '#FACC15', fg: '#111827' },
] as const;

export const OPENING_FEATURES: OpeningFeatureCard[] = [
  {
    id: 'questions',
    eyebrow: 'GAK BAKAL BOSEN',
    title: '14.600+ SOAL SERU',
    subtitle: 'Logika, sains, budaya +62, sampe Bahasa Inggris!',
    bgHex: '#2563EB',
    accentHex: '#FACC15',
    badgeText: 'OFFLINE & ONLINE',
    imageKey: 'solo',
    dynamicQuestionCount: true,
  },
  {
    id: 'world',
    eyebrow: 'WORLD CHALLENGE',
    title: '195 NEGARA DUNIA',
    subtitle: 'Adu wawasan bendera & ibu kota 6 benua bareng bestie!',
    bgHex: '#0284C7',
    accentHex: '#FACC15',
    badgeText: 'AUTO PINTER DIKIT',
    imageKey: 'daily',
  },
  {
    id: 'family',
    eyebrow: 'MODE KELUARGA TV',
    title: 'BEL, VOTING & NGETIK',
    subtitle: 'Soal di Smart TV tanpa ribet login, pencet langsung di HP!',
    bgHex: '#7C3AED',
    accentHex: '#FACC15',
    badgeText: 'FIX RAME BARENG',
    imageKey: 'trap',
  },
  {
    id: 'arcade',
    eyebrow: 'ARCADE & PLAYROOM',
    title: 'DUEL, PARTY & TV',
    subtitle: 'Catur, mini-game seru, hingga 8 pemain + HAH?! TV live!',
    bgHex: '#E11D74',
    accentHex: '#FACC15',
    badgeText: 'PLAY. COMPETE. HAVE FUN.',
    imageKey: 'mascot',
  },
];

export const OPENING_SCENE_MARKERS = [
  { label: 'Intro', sec: 0 },
  { label: 'Logo', sec: 2.0 },
  { label: '14K+ Soal', sec: 4.2 },
  { label: 'Arcade & TV', sec: 8.25 },
  { label: 'Update', sec: 9.6 },
  { label: 'Kredit', sec: 11.8 },
] as const;

export interface OpeningState {
  elapsedMs: number;
  progress: number;
  scene: OpeningSceneId;
  sceneProgress: number;
  wordIndex: number;
  wordProgress: number;
  featureIndex: number;
  featureProgress: number;
  shake: number;
  flashAlpha: number;
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutQuad(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

export function easeOutBack(t: number, overshoot = 1.70158): number {
  const x = clamp01(t);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
}

export function formatQuestionCountLabel(count: number): string {
  const safe = Number.isFinite(count) && count > 0 ? Math.floor(count) : 14632;
  return `${safe.toLocaleString('id-ID')}+ SOAL SERU`;
}

export function getOpeningState(elapsedMsRaw: number): OpeningState {
  const elapsedMs = Math.max(0, Math.min(OPENING_DURATION_MS, elapsedMsRaw));
  const progress = clamp01(elapsedMs / OPENING_DURATION_MS);

  let scene: OpeningSceneId = 'cold_open';
  let sceneProgress = 0;

  if (elapsedMs < OPENING_SCENE_BOUNDS.coldOpenEnd) {
    scene = 'cold_open';
    sceneProgress = clamp01(elapsedMs / OPENING_SCENE_BOUNDS.coldOpenEnd);
  } else if (elapsedMs < OPENING_SCENE_BOUNDS.logoRevealEnd) {
    scene = 'logo_reveal';
    sceneProgress = clamp01(
      (elapsedMs - OPENING_SCENE_BOUNDS.coldOpenEnd) /
        (OPENING_SCENE_BOUNDS.logoRevealEnd - OPENING_SCENE_BOUNDS.coldOpenEnd)
    );
  } else if (elapsedMs < OPENING_SCENE_BOUNDS.featuresEnd) {
    scene = 'features';
    sceneProgress = clamp01(
      (elapsedMs - OPENING_SCENE_BOUNDS.logoRevealEnd) /
        (OPENING_SCENE_BOUNDS.featuresEnd - OPENING_SCENE_BOUNDS.logoRevealEnd)
    );
  } else if (elapsedMs < OPENING_SCENE_BOUNDS.updateNoticeEnd) {
    scene = 'update_notice';
    sceneProgress = clamp01(
      (elapsedMs - OPENING_SCENE_BOUNDS.featuresEnd) /
        (OPENING_SCENE_BOUNDS.updateNoticeEnd - OPENING_SCENE_BOUNDS.featuresEnd)
    );
  } else {
    scene = 'finale';
    sceneProgress = clamp01(
      (elapsedMs - OPENING_SCENE_BOUNDS.updateNoticeEnd) /
        (OPENING_SCENE_BOUNDS.total - OPENING_SCENE_BOUNDS.updateNoticeEnd)
    );
  }

  let wordIndex = 0;
  let wordProgress = 0;
  for (let i = 0; i < OPENING_WORDS.length; i += 1) {
    const w = OPENING_WORDS[i];
    if (elapsedMs >= w.startMs && (elapsedMs < w.endMs || i === OPENING_WORDS.length - 1)) {
      wordIndex = i;
      wordProgress = clamp01((elapsedMs - w.startMs) / (w.endMs - w.startMs));
      break;
    }
  }

  const featuresDuration = OPENING_SCENE_BOUNDS.featuresEnd - OPENING_SCENE_BOUNDS.logoRevealEnd;
  const perCard = featuresDuration / OPENING_FEATURES.length;
  const featRel = Math.max(
    0,
    Math.min(featuresDuration - 0.001, elapsedMs - OPENING_SCENE_BOUNDS.logoRevealEnd)
  );
  const featureIndex = Math.min(OPENING_FEATURES.length - 1, Math.floor(featRel / perCard));
  const featureProgress = clamp01((featRel - featureIndex * perCard) / perCard);

  // Impact camera shake & subtle beat flash synced to soundtrack hits (ms)
  const hitTimes = [0, 650, 1300, 2000, 4200, 5550, 6900, 8250, 9600, 11800];
  let shake = 0;
  let flashAlpha = 0;
  for (const hit of hitTimes) {
    const dt = elapsedMs - hit;
    if (dt >= 0 && dt < 240) {
      const decay = 1 - dt / 240;
      const isMajor = hit === 2000 || hit === 11800;
      const strength = isMajor ? 1.0 : hit === 9600 ? 0.5 : 0.65;
      shake = Math.max(shake, decay * decay * 14 * strength);
      flashAlpha = Math.max(
        flashAlpha,
        decay * decay * (isMajor ? 0.52 : hit === 9600 ? 0.2 : 0.24)
      );
    }
  }

  return {
    elapsedMs,
    progress,
    scene,
    sceneProgress,
    wordIndex,
    wordProgress,
    featureIndex,
    featureProgress,
    shake,
    flashAlpha,
  };
}

export function getAutoplayIntroPreference(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(AUTOPLAY_INTRO_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAutoplayIntroPreference(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTOPLAY_INTRO_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage quota / privacy mode errors
  }
}
