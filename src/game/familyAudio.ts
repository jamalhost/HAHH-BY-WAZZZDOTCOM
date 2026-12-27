// Web Audio API synthesizer + Web Speech API TTS helper for Mode Keluarga TV.
// Zero external MP3 dependencies so effects work offline and never 404.

export type FamilySoundEffect =
  | 'applause'
  | 'wrong'
  | 'correct'
  | 'drumroll'
  | 'fanfare'
  | 'bomb_tick'
  | 'boom'
  | 'wheel_tick';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtor) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new AudioCtor();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {
      // Autoplay restriction before first user gesture — ignore silently.
    });
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.16,
  endFreq?: number
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (typeof endFreq === 'number') {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playNoiseBurst(
  ctx: AudioContext,
  startOffset: number,
  duration: number,
  filterFreq: number,
  filterType: BiquadFilterType,
  gainPeak: number
) {
  const now = ctx.currentTime + startOffset;
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(filterFreq, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + duration + 0.02);
}

export function playFamilySound(kind: FamilySoundEffect, enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    switch (kind) {
      case 'correct':
        playTone(ctx, 523.25, 0, 0.14, 'triangle', 0.18);
        playTone(ctx, 659.25, 0.09, 0.14, 'triangle', 0.18);
        playTone(ctx, 783.99, 0.18, 0.28, 'triangle', 0.2);
        break;
      case 'wrong':
        playTone(ctx, 220, 0, 0.22, 'sawtooth', 0.12, 165);
        playTone(ctx, 165, 0.18, 0.34, 'sawtooth', 0.12, 120);
        break;
      case 'fanfare':
        playTone(ctx, 523.25, 0, 0.12, 'triangle', 0.18);
        playTone(ctx, 659.25, 0.11, 0.12, 'triangle', 0.18);
        playTone(ctx, 783.99, 0.22, 0.12, 'triangle', 0.18);
        playTone(ctx, 1046.5, 0.35, 0.5, 'triangle', 0.22);
        playTone(ctx, 523.25, 0.35, 0.5, 'sine', 0.12);
        break;
      case 'drumroll':
        for (let i = 0; i < 12; i++) {
          playNoiseBurst(
            ctx,
            i * 0.065,
            0.05,
            300 + i * 25,
            'bandpass',
            0.05 + i * 0.008
          );
        }
        playTone(ctx, 196, 0.8, 0.35, 'triangle', 0.16);
        break;
      case 'applause':
        for (let i = 0; i < 14; i++) {
          const offset = i * 0.075 + Math.random() * 0.03;
          playNoiseBurst(
            ctx,
            offset,
            0.06 + Math.random() * 0.04,
            1100 + Math.random() * 900,
            'bandpass',
            0.08 * (1 - i / 20)
          );
        }
        break;
      case 'bomb_tick':
        playTone(ctx, 980, 0, 0.05, 'square', 0.08, 720);
        break;
      case 'boom':
        playTone(ctx, 110, 0, 0.55, 'sawtooth', 0.22, 32);
        playNoiseBurst(ctx, 0, 0.65, 420, 'lowpass', 0.28);
        break;
      case 'wheel_tick':
        playTone(ctx, 740, 0, 0.04, 'triangle', 0.1, 460);
        break;
    }
  } catch {
    // Ignore synth errors on restricted devices.
  }
}

export function stopFamilySpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore.
  }
}

export function speakFamilyText(text: string, enabled = true): void {
  if (!enabled) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return;

  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(cleaned);
    utter.lang = 'id-ID';
    utter.rate = 1.02;
    utter.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const idVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('id')) ||
      voices.find((v) => v.lang.toLowerCase().includes('ms')) ||
      null;
    if (idVoice) utter.voice = idVoice;

    window.speechSynthesis.speak(utter);
  } catch {
    // Safe no-op if speechSynthesis is blocked.
  }
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export const FAMILY_SOUNDBOARD_ITEMS: Array<{
  kind: FamilySoundEffect;
  label: string;
  short: string;
  color: string;
}> = [
  { kind: 'applause', label: 'Tepuk Tangan', short: 'Tepuk', color: 'from-emerald-500 to-teal-500' },
  { kind: 'correct', label: 'Benar!', short: 'Benar', color: 'from-blue-500 to-cyan-500' },
  { kind: 'wrong', label: 'Salah!', short: 'Salah', color: 'from-rose-500 to-red-500' },
  { kind: 'drumroll', label: 'Drumroll', short: 'Drum', color: 'from-amber-500 to-orange-500' },
  { kind: 'fanfare', label: 'Fanfare', short: 'Juara', color: 'from-purple-500 to-pink-500' },
  { kind: 'boom', label: 'Bom!', short: 'BOOM', color: 'from-slate-700 to-rose-700' },
];
