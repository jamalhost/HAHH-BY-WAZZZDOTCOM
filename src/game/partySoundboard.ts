// Synthesized Web Audio soundboard & notification chimes (works 100% offline)

let sharedCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!sharedCtx) sharedCtx = new AC();
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export type PartySfxId = 'applause' | 'ding' | 'buzz' | 'drumroll' | 'bruh' | 'fanfare';

export const PARTY_SOUNDBOARD: Array<{ id: PartySfxId; label: string; emoji: string; colorClass: string }> = [
  { id: 'applause', label: 'Tepuk Tangan', emoji: '👏', colorClass: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
  { id: 'ding', label: 'Teng-Nong!', emoji: '🔔', colorClass: 'bg-sky-600 hover:bg-sky-700 text-white' },
  { id: 'buzz', label: 'Tet-Tot!', emoji: '❌', colorClass: 'bg-rose-600 hover:bg-rose-700 text-white' },
  { id: 'drumroll', label: 'Drumroll', emoji: '🥁', colorClass: 'bg-amber-500 hover:bg-amber-600 text-slate-950' },
  { id: 'bruh', label: 'Waduh!', emoji: '😱', colorClass: 'bg-purple-600 hover:bg-purple-700 text-white' },
  { id: 'fanfare', label: 'Fanfare!', emoji: '🎉', colorClass: 'bg-[#FACC15] hover:bg-yellow-300 text-[#111827]' },
];

function tone(
  ctx: AudioContext,
  freq: number,
  start: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.14,
  endFreq?: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
  }
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.linearRampToValueAtTime(gainPeak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function noiseBurst(ctx: AudioContext, start: number, duration: number, gainPeak = 0.06) {
  const sampleCount = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1400;
  filter.Q.value = 0.7;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(start);
}

export function playPartySfx(id: PartySfxId, enabled = true): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;

  switch (id) {
    case 'applause':
      for (let i = 0; i < 8; i++) {
        noiseBurst(ctx, t + i * 0.09 + Math.random() * 0.03, 0.14, 0.08);
      }
      break;
    case 'ding':
      tone(ctx, 880, t, 0.25, 'triangle', 0.18);
      tone(ctx, 1318.5, t + 0.11, 0.45, 'triangle', 0.16);
      break;
    case 'buzz':
      tone(ctx, 180, t, 0.22, 'sawtooth', 0.12, 130);
      tone(ctx, 145, t + 0.18, 0.32, 'sawtooth', 0.12, 95);
      break;
    case 'drumroll':
      for (let i = 0; i < 14; i++) {
        noiseBurst(ctx, t + i * 0.065, 0.055, 0.05 + i * 0.006);
      }
      tone(ctx, 220, t + 0.94, 0.3, 'triangle', 0.15, 330);
      break;
    case 'bruh':
      tone(ctx, 320, t, 0.25, 'sawtooth', 0.11, 140);
      tone(ctx, 210, t + 0.16, 0.38, 'triangle', 0.14, 75);
      break;
    case 'fanfare':
      tone(ctx, 523.25, t, 0.14, 'triangle', 0.16);
      tone(ctx, 659.25, t + 0.12, 0.14, 'triangle', 0.16);
      tone(ctx, 783.99, t + 0.24, 0.14, 'triangle', 0.16);
      tone(ctx, 1046.5, t + 0.36, 0.55, 'triangle', 0.2);
      break;
  }
}

export function playWheelTick(enabled = true): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 720, ctx.currentTime, 0.045, 'triangle', 0.07, 420);
}

export function playNotifyChime(enabled = true): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(ctx, 698.46, t, 0.12, 'sine', 0.1);
  tone(ctx, 1046.5, t + 0.09, 0.2, 'sine', 0.11);
}
