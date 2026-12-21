let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return null;
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0,
  endFreq?: number
) {
  const ctx = getContext();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
  }
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playClickSound(enabled: boolean) {
  if (!enabled) return;
  playTone(520, 0.06, 'triangle', 0.045, 0, 640);
}

export function playCorrectSound(enabled: boolean, combo: number) {
  if (!enabled) return;
  const boost = Math.min(combo, 6) * 28;
  playTone(523 + boost, 0.11, 'triangle', 0.09, 0);
  playTone(659 + boost, 0.14, 'triangle', 0.09, 0.07);
  if (combo >= 3) {
    playTone(784 + boost, 0.2, 'sine', 0.08, 0.14);
  }
}

export function playWrongSound(enabled: boolean) {
  if (!enabled) return;
  playTone(230, 0.14, 'sawtooth', 0.055, 0, 175);
  playTone(170, 0.22, 'sawtooth', 0.05, 0.1, 130);
}

export function playTickSound(enabled: boolean) {
  if (!enabled) return;
  playTone(880, 0.04, 'sine', 0.025, 0);
}

export function playFinishSound(enabled: boolean, isHighScore: boolean) {
  if (!enabled) return;
  const notes = isHighScore ? [523, 659, 784, 1046] : [440, 554, 659];
  notes.forEach((n, idx) => {
    playTone(n, 0.2, 'triangle', 0.08, idx * 0.09);
  });
}

export function playBellSound(enabled: boolean) {
  if (!enabled) return;
  // Bright game-show bell ring (fundamental + metallic harmonic overtone)
  playTone(1046.5, 0.55, 'sine', 0.14, 0);
  playTone(2093.0, 0.35, 'triangle', 0.07, 0);
  playTone(3136.0, 0.22, 'sine', 0.04, 0.01);
}

let musicTimer: number | null = null;
let musicStep = 0;
const CHORDS = [
  [261.63, 329.63, 392.0],
  [220.0, 261.63, 329.63],
  [174.61, 220.0, 261.63],
  [196.0, 246.94, 293.66],
];

export function setBackgroundMusic(enabled: boolean) {
  if (typeof window === 'undefined') return;
  if (!enabled) {
    if (musicTimer !== null) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
    return;
  }
  if (musicTimer !== null) return;
  const playChord = () => {
    const chord = CHORDS[musicStep % CHORDS.length];
    musicStep += 1;
    chord.forEach((freq) => playTone(freq, 1.9, 'sine', 0.012, 0));
  };
  playChord();
  musicTimer = window.setInterval(playChord, 2400);
}
