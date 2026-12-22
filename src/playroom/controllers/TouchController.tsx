import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Flame,
  Zap,
} from 'lucide-react';
import type { PlayroomInputType } from '../types/playroom';

interface TouchControllerProps {
  gameId: string;
  accentColor: string;
  onInput: (inputType: PlayroomInputType, payload?: Record<string, unknown>) => void;
}

const triggerHaptic = (ms = 18) => {
  try {
    if ('vibrate' in navigator) navigator.vibrate(ms);
  } catch {
    // ignore unsupported vibrate
  }
};

export const TouchController: React.FC<TouchControllerProps> = ({
  gameId,
  accentColor,
  onInput,
}) => {
  const [activeDir, setActiveDir] = useState<string | null>(null);
  const [joystick, setJoystick] = useState({ x: 0, y: 0 });
  const [paddleVal, setPaddleVal] = useState(0.5);
  const [gasHeld, setGasHeld] = useState(false);
  const [brakeHeld, setBrakeHeld] = useState(false);
  const joyRef = useRef<HTMLDivElement | null>(null);
  const lastJoySentRef = useRef(0);

  const sendDir = (dir: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'STOP') => {
    setActiveDir(dir === 'STOP' ? null : dir);
    triggerHaptic(14);
    const map: Record<string, PlayroomInputType> = {
      UP: 'MOVE_UP',
      DOWN: 'MOVE_DOWN',
      LEFT: 'MOVE_LEFT',
      RIGHT: 'MOVE_RIGHT',
      STOP: 'STOP',
    };
    onInput(map[dir]);
  };

  // Dedicated racing pad: steer slider / joystick + GAS / BRAKE / BOOST
  if (gameId === 'race') {
    const updateSteer = (clientX: number) => {
      const rect = joyRef.current?.getBoundingClientRect();
      if (!rect) return;
      const raw = ((clientX - rect.left) / rect.width) * 2 - 1;
      const clamped = Math.max(-1, Math.min(1, Number(raw.toFixed(2))));
      setJoystick({ x: clamped, y: 0 });
      const now = Date.now();
      if (now - lastJoySentRef.current > 45) {
        lastJoySentRef.current = now;
        onInput('STEER', { steer: clamped });
      }
    };

    return (
      <div className="space-y-4 select-none touch-none">
        <div className="text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
          Geser roda kemudi atau ketuk kiri/kanan
        </div>
        <div
          ref={joyRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            updateSteer(e.clientX);
          }}
          onPointerMove={(e) => {
            if (e.buttons === 1) updateSteer(e.clientX);
          }}
          onPointerUp={() => {
            setJoystick({ x: 0, y: 0 });
            onInput('STEER', { steer: 0 });
          }}
          className="relative h-24 rounded-3xl bg-slate-900 border-2 border-slate-700 flex items-center justify-between px-6 overflow-hidden cursor-pointer"
        >
          <ArrowLeft className="w-7 h-7 text-slate-500" />
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 bg-slate-700/70" />
          <div
            style={{
              left: `${50 + joystick.x * 40}%`,
              backgroundColor: accentColor,
            }}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-2xl border-2 border-white shadow-lg transition-[left] duration-75 flex items-center justify-center font-display font-extrabold text-slate-950 text-xs"
          >
            {joystick.x < -0.2 ? 'KIRI' : joystick.x > 0.2 ? 'KANAN' : 'LURUS'}
          </div>
          <ArrowRight className="w-7 h-7 text-slate-500" />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <button
            type="button"
            onPointerDown={() => {
              setBrakeHeld(true);
              triggerHaptic(15);
              onInput('BRAKE', { pressed: true });
            }}
            onPointerUp={() => {
              setBrakeHeld(false);
              onInput('BRAKE', { pressed: false });
            }}
            onPointerLeave={() => {
              if (brakeHeld) {
                setBrakeHeld(false);
                onInput('BRAKE', { pressed: false });
              }
            }}
            className={`h-24 rounded-3xl font-display font-extrabold text-base border-2 transition-transform cursor-pointer ${
              brakeHeld
                ? 'bg-rose-600 text-white border-white scale-95'
                : 'bg-rose-500/15 text-rose-500 border-rose-500/60'
            }`}
          >
            REM
          </button>

          <button
            type="button"
            onPointerDown={() => {
              triggerHaptic(30);
              onInput('BOOST', { pressed: true });
            }}
            onPointerUp={() => onInput('BOOST', { pressed: false })}
            onPointerLeave={() => onInput('BOOST', { pressed: false })}
            className="h-24 rounded-3xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] font-display font-extrabold text-sm flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform shadow-[0_4px_0_#111827] cursor-pointer"
          >
            <Flame className="w-6 h-6" />
            BOOST
          </button>

          <button
            type="button"
            onPointerDown={() => {
              setGasHeld(true);
              triggerHaptic(20);
              onInput('GAS', { pressed: true });
            }}
            onPointerUp={() => {
              setGasHeld(false);
              onInput('GAS', { pressed: false });
            }}
            onPointerLeave={() => {
              if (gasHeld) {
                setGasHeld(false);
                onInput('GAS', { pressed: false });
              }
            }}
            className={`h-24 rounded-3xl font-display font-extrabold text-base border-2 transition-transform cursor-pointer ${
              gasHeld
                ? 'bg-emerald-500 text-slate-950 border-white scale-95'
                : 'bg-emerald-500/20 text-emerald-400 border-emerald-500'
            }`}
          >
            GAS
          </button>
        </div>
      </div>
    );
  }

  // Dedicated Pong paddle slider
  if (gameId === 'pong') {
    const updatePaddle = (clientY: number) => {
      const rect = joyRef.current?.getBoundingClientRect();
      if (!rect) return;
      const clamped = Math.max(0, Math.min(1, Number(((clientY - rect.top) / rect.height).toFixed(3))));
      setPaddleVal(clamped);
      const now = Date.now();
      if (now - lastJoySentRef.current > 35) {
        lastJoySentRef.current = now;
        onInput('PADDLE_SET', { y: clamped });
      }
    };

    return (
      <div className="space-y-3 select-none touch-none">
        <p className="text-center text-xs font-semibold text-slate-400">
          Seret naik / turun untuk menggerakkan paddle kamu
        </p>
        <div
          ref={joyRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            updatePaddle(e.clientY);
          }}
          onPointerMove={(e) => {
            if (e.buttons === 1) updatePaddle(e.clientY);
          }}
          className="relative h-64 rounded-3xl bg-slate-900 border-2 border-slate-700 overflow-hidden cursor-ns-resize flex items-center justify-center"
        >
          <div className="absolute inset-y-4 left-1/2 -translate-x-1/2 w-1 bg-slate-700 rounded-full" />
          <div
            style={{
              top: `${8 + paddleVal * 84}%`,
              backgroundColor: accentColor,
            }}
            className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-12 rounded-2xl border-2 border-white shadow-xl flex items-center justify-center font-display font-extrabold text-white text-xs tracking-wider"
          >
            PADDLE
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onPointerDown={() => sendDir('UP')}
            onPointerUp={() => sendDir('STOP')}
            className="h-14 rounded-2xl bg-slate-800 border border-slate-600 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowUp className="w-5 h-5" /> Atas
          </button>
          <button
            type="button"
            onPointerDown={() => sendDir('DOWN')}
            onPointerUp={() => sendDir('STOP')}
            className="h-14 rounded-2xl bg-slate-800 border border-slate-600 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowDown className="w-5 h-5" /> Bawah
          </button>
        </div>
      </div>
    );
  }

  // Default D-Pad + Action Button (Snake Arena, etc.)
  const btnClass = (dir: string) =>
    `h-16 w-16 sm:h-20 sm:w-20 rounded-2xl border-2 font-bold flex items-center justify-center transition-transform cursor-pointer select-none touch-none ${
      activeDir === dir
        ? 'bg-[#2563EB] text-white border-white scale-95'
        : 'bg-slate-800 text-white border-slate-600 active:scale-95'
    }`;

  return (
    <div className="flex flex-col items-center gap-4 select-none touch-none">
      <div className="grid grid-cols-3 gap-2.5 items-center justify-items-center">
        <div />
        <button
          type="button"
          aria-label="Atas"
          onPointerDown={() => sendDir('UP')}
          className={btnClass('UP')}
        >
          <ArrowUp className="w-8 h-8" />
        </button>
        <div />
        <button
          type="button"
          aria-label="Kiri"
          onPointerDown={() => sendDir('LEFT')}
          className={btnClass('LEFT')}
        >
          <ArrowLeft className="w-8 h-8" />
        </button>
        <button
          type="button"
          aria-label="Boost atau Aksi"
          onPointerDown={() => {
            triggerHaptic(25);
            onInput('ACTION');
          }}
          style={{ backgroundColor: accentColor }}
          className="h-16 w-16 sm:h-20 sm:w-20 rounded-full border-2 border-white text-slate-950 font-display font-extrabold text-[11px] flex flex-col items-center justify-center shadow-lg active:scale-95 cursor-pointer"
        >
          <Zap className="w-5 h-5" />
          AKSI
        </button>
        <button
          type="button"
          aria-label="Kanan"
          onPointerDown={() => sendDir('RIGHT')}
          className={btnClass('RIGHT')}
        >
          <ArrowRight className="w-8 h-8" />
        </button>
        <div />
        <button
          type="button"
          aria-label="Bawah"
          onPointerDown={() => sendDir('DOWN')}
          className={btnClass('DOWN')}
        >
          <ArrowDown className="w-8 h-8" />
        </button>
        <div />
      </div>
    </div>
  );
};
