import { loadCustomMusicRecord } from './customMusicStore';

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

export type BackgroundMusicTrack = 'chill' | 'arcade' | 'lofi' | 'focus' | 'energic' | 'custom';

export const BACKGROUND_MUSIC_TRACKS: Array<{
  id: BackgroundMusicTrack;
  label: string;
  desc: string;
}> = [
  { id: 'chill', label: 'Santai', desc: 'Pad lembut klasik' },
  { id: 'lofi', label: 'Lo-Fi', desc: 'Nuansa hangat & kalem' },
  { id: 'arcade', label: 'Arcade', desc: 'Arpeggio retro ceria' },
  { id: 'focus', label: 'Fokus', desc: 'Ambient ringan belajar' },
  { id: 'energic', label: 'Energik', desc: 'Beat cepat turnamen' },
  { id: 'custom', label: 'Audio Sendiri', desc: 'File musik upload lokal' },
];

let musicTimer: number | null = null;
let musicStep = 0;
let activeTrack: BackgroundMusicTrack | null = null;
let activeVolume = 0.65;
let customAudioEl: HTMLAudioElement | null = null;
let customObjectUrl: string | null = null;

const TRACK_CHORDS: Record<Exclude<BackgroundMusicTrack, 'custom'>, number[][]> = {
  chill: [
    [261.63, 329.63, 392.0],
    [220.0, 261.63, 329.63],
    [174.61, 220.0, 261.63],
    [196.0, 246.94, 293.66],
  ],
  lofi: [
    [220.0, 261.63, 329.63, 392.0],
    [196.0, 246.94, 293.66, 349.23],
    [174.61, 220.0, 261.63, 329.63],
    [164.81, 196.0, 246.94, 293.66],
  ],
  arcade: [
    [261.63, 329.63, 392.0, 523.25],
    [293.66, 349.23, 440.0, 587.33],
    [329.63, 392.0, 493.88, 659.25],
    [246.94, 293.66, 392.0, 493.88],
  ],
  focus: [
    [196.0, 293.66, 392.0],
    [174.61, 261.63, 349.23],
    [220.0, 329.63, 440.0],
    [196.0, 293.66, 392.0],
  ],
  energic: [
    [261.63, 329.63, 392.0, 523.25],
    [261.63, 349.23, 440.0, 523.25],
    [293.66, 392.0, 493.88, 587.33],
    [329.63, 392.0, 523.25, 659.25],
  ],
};

function stopAllBackgroundMusic() {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
  if (customAudioEl) {
    try {
      customAudioEl.pause();
    } catch {
      // ignore
    }
  }
  activeTrack = null;
}

export function invalidateCustomMusicUrl() {
  if (customObjectUrl) {
    URL.revokeObjectURL(customObjectUrl);
    customObjectUrl = null;
  }
  if (customAudioEl) {
    try {
      customAudioEl.pause();
      customAudioEl.src = '';
    } catch {
      // ignore
    }
    customAudioEl = null;
  }
}

export function setBackgroundMusic(
  enabled: boolean,
  track: BackgroundMusicTrack = 'chill',
  volumePct = 65
) {
  if (typeof window === 'undefined') return;
  const volNorm = Math.max(0, Math.min(1, volumePct / 100));
  activeVolume = volNorm;

  if (!enabled) {
    stopAllBackgroundMusic();
    return;
  }

  // Live volume update for active custom track
  if (activeTrack === track && track === 'custom' && customAudioEl) {
    customAudioEl.volume = volNorm;
    if (customAudioEl.paused) {
      customAudioEl.play().catch(() => {});
    }
    return;
  }
  if (activeTrack === track && track !== 'custom' && musicTimer !== null) {
    return;
  }

  stopAllBackgroundMusic();
  activeTrack = track;

  if (track === 'custom') {
    void loadCustomMusicRecord().then((rec) => {
      if (activeTrack !== 'custom') return;
      if (!rec) {
        // Fallback gracefully to chill synth if custom track was removed
        setBackgroundMusic(true, 'chill', volumePct);
        return;
      }
      if (!customObjectUrl) {
        customObjectUrl = URL.createObjectURL(rec.blob);
      }
      if (!customAudioEl) {
        customAudioEl = new Audio(customObjectUrl);
        customAudioEl.loop = true;
      } else if (customAudioEl.src !== customObjectUrl) {
        customAudioEl.src = customObjectUrl;
      }
      customAudioEl.volume = activeVolume;
      customAudioEl.play().catch(() => {});
    });
    return;
  }

  const chords = TRACK_CHORDS[track] || TRACK_CHORDS.chill;
  const intervalMs =
    track === 'energic' ? 680 : track === 'arcade' ? 780 : track === 'lofi' ? 2200 : track === 'focus' ? 3000 : 2400;

  const playStep = () => {
    const chord = chords[musicStep % chords.length];
    const stepIdx = musicStep;
    musicStep += 1;
    const baseGain = 0.014 * Math.max(0.15, activeVolume);

    if (track === 'arcade') {
      chord.forEach((freq, i) => {
        playTone(freq, 0.22, 'square', baseGain * 0.55, i * 0.16);
      });
    } else if (track === 'energic') {
      playTone(chord[0] * 0.5, 0.18, 'triangle', baseGain * 1.4, 0, chord[0] * 0.25);
      chord.slice(1).forEach((freq, i) => {
        playTone(freq, 0.16, 'triangle', baseGain * 0.85, i * 0.14);
      });
    } else if (track === 'lofi') {
      chord.forEach((freq, i) => {
        playTone(freq, 1.95, 'triangle', baseGain * 0.72, i * 0.05);
      });
      if (stepIdx % 2 === 0) {
        playTone(110, 0.22, 'sine', baseGain * 1.1, 0, 52);
      }
    } else if (track === 'focus') {
      chord.forEach((freq) => {
        playTone(freq, 2.7, 'sine', baseGain * 0.65, 0);
      });
    } else {
      chord.forEach((freq) => playTone(freq, 1.9, 'sine', baseGain * 0.88, 0));
    }
  };

  playStep();
  musicTimer = window.setInterval(playStep, intervalMs);
}

/**
 * Schedules the ~8.2s upbeat game-show opening jingle onto any AudioContext destination.
 * Returns a stop() function so live playback can be halted immediately when skipped/closed.
 */
export function scheduleOpeningJingle(
  ctx: AudioContext,
  target: AudioNode,
  startOffsetSec = 0
): () => void {
  const t0 = ctx.currentTime + Math.max(0.02, startOffsetSec);
  const stoppables: AudioScheduledSourceNode[] = [];

  const register = <T extends AudioScheduledSourceNode>(node: T): T => {
    stoppables.push(node);
    return node;
  };

  const tone = (
    freq: number,
    start: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    endFreq?: number
  ) => {
    const osc = register(ctx.createOscillator());
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0 + start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + start + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0 + start);
    gain.gain.linearRampToValueAtTime(vol, t0 + start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
    osc.connect(gain);
    gain.connect(target);
    osc.start(t0 + start);
    osc.stop(t0 + start + dur + 0.03);
  };

  const kick = (start: number, vol = 0.22) => {
    tone(155, start, 0.16, 'sine', vol, 42);
    tone(88, start, 0.09, 'triangle', vol * 0.45, 38);
  };

  const noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.18), ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }

  const hihat = (start: number, dur = 0.055, vol = 0.045, freq = 6500) => {
    const src = register(ctx.createBufferSource());
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0 + start);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(target);
    src.start(t0 + start);
    src.stop(t0 + start + dur + 0.02);
  };

  // Master compressor/gain guard for clean export headroom
  const master = ctx.createGain();
  master.gain.value = 0.85;
  master.connect(target);

  const toneM = (
    freq: number,
    start: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    endFreq?: number
  ) => {
    const osc = register(ctx.createOscillator());
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0 + start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + start + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0 + start);
    gain.gain.linearRampToValueAtTime(vol, t0 + start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0 + start);
    osc.stop(t0 + start + dur + 0.03);
  };

  // Scene 1: Kinetic Cold Open hits — THINK. (0.0s) / GUESS. (0.58s) / WHAT?! (1.16s)
  kick(0.0, 0.28);
  toneM(220, 0.0, 0.22, 'sawtooth', 0.09, 110);
  toneM(523.25, 0.0, 0.18, 'triangle', 0.12);

  kick(0.58, 0.28);
  hihat(0.29, 0.05, 0.04);
  toneM(261.63, 0.58, 0.22, 'sawtooth', 0.09, 130);
  toneM(659.25, 0.58, 0.18, 'triangle', 0.12);

  kick(1.16, 0.32);
  hihat(0.87, 0.05, 0.045);
  hihat(1.16, 0.12, 0.08, 2200);
  toneM(392.0, 1.16, 0.35, 'sawtooth', 0.11, 783.99);
  toneM(783.99, 1.16, 0.38, 'square', 0.06, 1046.5);
  // Short riser into logo reveal
  toneM(280, 1.48, 0.3, 'triangle', 0.08, 880);

  // Scene 2: Logo & Mascot Reveal (1.8s - 3.8s) — bouncy C major funk groove
  kick(1.8, 0.34);
  hihat(1.8, 0.14, 0.09, 1800);
  [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
    toneM(f, 1.8 + idx * 0.025, 0.65, 'triangle', 0.09);
  });

  const grooveBass = [130.81, 130.81, 164.81, 196.0, 146.83, 174.61, 196.0, 196.0];
  grooveBass.forEach((f, i) => {
    const t = 1.8 + i * 0.25;
    toneM(f, t, 0.18, 'sawtooth', 0.055);
    if (i % 2 === 0) kick(t, 0.18);
    hihat(t + 0.125, 0.04, 0.035);
  });

  const arpNotes = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 1046.5, 783.99];
  arpNotes.forEach((f, i) => {
    toneM(f, 2.05 + i * 0.2, 0.14, 'square', 0.032);
  });

  // Scene 3: Rapid Feature Flash Cards (3.8s, 4.6s, 5.4s, 6.2s)
  const cardTimes = [3.8, 4.6, 5.4, 6.2];
  const cardRoots = [523.25, 587.33, 659.25, 783.99];
  cardTimes.forEach((t, idx) => {
    kick(t, 0.26);
    hihat(t, 0.09, 0.06, 2600);
    hihat(t + 0.4, 0.045, 0.035);
    toneM(cardRoots[idx], t, 0.22, 'triangle', 0.13);
    toneM(cardRoots[idx] * 1.25, t + 0.08, 0.24, 'triangle', 0.1);
    toneM(cardRoots[idx] * 1.5, t + 0.16, 0.3, 'sine', 0.08);
    toneM(cardRoots[idx] * 0.25, t, 0.5, 'sawtooth', 0.05);
  });

  // Scene 4: Update & Apology Slide (7.0s - 9.2s) — warm honest lo-fi synth swell + pulse
  kick(7.0, 0.22);
  [220.0, 261.63, 329.63, 392.0].forEach((f, idx) => {
    toneM(f, 7.0 + idx * 0.03, 1.15, 'triangle', 0.065);
  });
  kick(8.05, 0.2);
  [261.63, 329.63, 392.0, 493.88].forEach((f, idx) => {
    toneM(f, 8.05 + idx * 0.03, 0.95, 'triangle', 0.065);
  });
  // Soft riser into grand finale
  toneM(310, 8.75, 0.42, 'triangle', 0.075, 932);
  hihat(7.52, 0.04, 0.03);
  hihat(8.55, 0.04, 0.035);

  // Scene 5: Grand Finale & IG Credit (9.2s - 11.4s)
  kick(9.2, 0.34);
  hihat(9.2, 0.16, 0.1, 1600);
  // Bright fanfare chord (C - E - G - B - C)
  [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
    toneM(f, 9.2 + idx * 0.018, 1.65, idx < 3 ? 'sawtooth' : 'triangle', idx < 3 ? 0.04 : 0.085);
  });
  // Sparkle tail chimes
  [1046.5, 1318.5, 1568.0, 2093.0].forEach((f, idx) => {
    toneM(f, 9.75 + idx * 0.11, 0.58, 'sine', 0.055);
  });
  // Final punch
  kick(10.25, 0.22);

  return () => {
    stoppables.forEach((node) => {
      try {
        node.stop();
      } catch {
        // already stopped
      }
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    });
    try {
      master.disconnect();
    } catch {
      // ignore
    }
  };
}

export function playOpeningJingle(enabled: boolean): () => void {
  if (!enabled) return () => {};
  const ctx = getContext();
  if (!ctx) return () => {};
  return scheduleOpeningJingle(ctx, ctx.destination, 0.03);
}

