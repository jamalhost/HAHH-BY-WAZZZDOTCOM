import React, { useEffect, useRef, useState } from 'react';
import { Compass, RotateCcw, Smartphone, AlertTriangle, Flame } from 'lucide-react';
import { applyMotionDeadZone } from '../logic/playroomLogic';
import type { PlayroomInputType } from '../types/playroom';

interface MotionControllerProps {
  gameId: string;
  accentColor: string;
  onInput: (inputType: PlayroomInputType, payload?: Record<string, unknown>) => void;
  onFallbackToTouch: () => void;
}

type SensorState = 'idle' | 'needs_permission' | 'active' | 'denied' | 'unsupported';

interface DeviceOrientationEventWithPermission extends EventTarget {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export const MotionController: React.FC<MotionControllerProps> = ({
  gameId,
  accentColor,
  onInput,
  onFallbackToTouch,
}) => {
  const [sensorState, setSensorState] = useState<SensorState>('idle');
  const [sensitivity, setSensitivity] = useState(1.2);
  const [rawTilt, setRawTilt] = useState({ gamma: 0, beta: 0 });
  const [mapped, setMapped] = useState({ steer: 0, throttle: 0 });
  const calRef = useRef({ x: 0, y: 0 });
  const rawRef = useRef({ gamma: 0, beta: 0 });
  const lastSendRef = useRef(0);
  const [gasHeld, setGasHeld] = useState(false);

  const attachListener = () => {
    const onOrientation = (e: DeviceOrientationEvent) => {
      const gamma = typeof e.gamma === 'number' ? e.gamma : 0;
      const beta = typeof e.beta === 'number' ? e.beta : 0;
      rawRef.current = { gamma, beta };
      setRawTilt({ gamma: Math.round(gamma), beta: Math.round(beta) });

      const next = applyMotionDeadZone({
        tiltX: gamma,
        tiltY: beta,
        calibrationX: calRef.current.x,
        calibrationY: calRef.current.y,
        deadZoneDeg: 5,
        sensitivity,
      });
      setMapped(next);

      const now = Date.now();
      if (now - lastSendRef.current >= 50) {
        lastSendRef.current = now;
        if (gameId === 'race') {
          onInput('STEER', { steer: next.steer });
        } else if (gameId === 'pong') {
          const yNorm = Math.max(0, Math.min(1, 0.5 + next.steer * 0.5));
          onInput('PADDLE_SET', { y: Number(yNorm.toFixed(3)) });
        } else if (gameId === 'snake') {
          if (Math.abs(next.steer) > 0.45 && Math.abs(next.steer) >= Math.abs(next.throttle)) {
            onInput(next.steer > 0 ? 'MOVE_RIGHT' : 'MOVE_LEFT');
          } else if (Math.abs(next.throttle) > 0.45) {
            onInput(next.throttle > 0 ? 'MOVE_DOWN' : 'MOVE_UP');
          }
        }
      }
    };

    window.addEventListener('deviceorientation', onOrientation);
    return () => window.removeEventListener('deviceorientation', onOrientation);
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setSensorState('unsupported');
      return;
    }
    const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
    if (typeof ctor.requestPermission === 'function') {
      setSensorState('needs_permission');
    } else {
      setSensorState('active');
    }
  }, []);

  useEffect(() => {
    if (sensorState !== 'active') return;
    return attachListener();
  }, [sensorState, sensitivity, gameId]);

  const requestSensorPermission = async () => {
    try {
      const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
      if (typeof ctor?.requestPermission === 'function') {
        const res = await ctor.requestPermission();
        if (res === 'granted') {
          setSensorState('active');
        } else {
          setSensorState('denied');
        }
      } else {
        setSensorState('active');
      }
    } catch {
      setSensorState('denied');
    }
  };

  const handleCalibrate = () => {
    calRef.current = { x: rawRef.current.gamma, y: rawRef.current.beta };
    setMapped({ steer: 0, throttle: 0 });
    try {
      if ('vibrate' in navigator) navigator.vibrate(25);
    } catch {
      // ignore
    }
  };

  if (sensorState === 'unsupported' || sensorState === 'denied') {
    return (
      <div className="rounded-3xl bg-slate-900 border border-amber-500/50 p-5 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-[#FACC15] mx-auto" />
        <p className="font-display font-bold text-white text-sm">
          {sensorState === 'denied'
            ? 'Izin Sensor Gerak Ditolak'
            : 'Sensor Gerak Tidak Tersedia di Perangkat Ini'}
        </p>
        <p className="text-xs text-slate-400">
          Browser ini tidak mengizinkan akses gyroscope/accelerometer (atau belum berjalan di HTTPS).
          Gunakan Touch Controller agar permainan tetap lancar.
        </p>
        <button
          type="button"
          onClick={onFallbackToTouch}
          className="w-full py-3 rounded-2xl bg-[#FACC15] text-[#111827] font-display font-extrabold text-sm cursor-pointer"
        >
          Beralih ke Touch Controller
        </button>
      </div>
    );
  }

  if (sensorState === 'needs_permission') {
    return (
      <div className="rounded-3xl bg-slate-900 border border-blue-500/50 p-5 text-center space-y-3">
        <Smartphone className="w-8 h-8 text-[#2563EB] mx-auto" />
        <p className="font-display font-bold text-white text-sm">
          Aktifkan Sensor Kemiringan (iOS/Safari)
        </p>
        <p className="text-xs text-slate-400">
          Ketuk tombol di bawah untuk memberi izin gyroscope agar HP bisa jadi setir/paddle gerak.
        </p>
        <button
          type="button"
          onClick={requestSensorPermission}
          className="w-full py-3 rounded-2xl bg-[#2563EB] text-white font-display font-extrabold text-sm cursor-pointer"
        >
          Izinkan Motion Controller
        </button>
        <button
          type="button"
          onClick={onFallbackToTouch}
          className="text-xs text-slate-400 underline cursor-pointer"
        >
          Atau gunakan Touch Controller
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 select-none">
      {/* Live Visual Horizon */}
      <div className="rounded-3xl bg-slate-900 border-2 border-slate-700 p-5 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-emerald-400">
            <Compass className="w-4 h-4" /> Motion Aktif
          </span>
          <span className="font-mono text-slate-400 tabular-nums">
            X {rawTilt.gamma}° · Y {rawTilt.beta}°
          </span>
        </div>

        <div className="relative h-14 rounded-2xl bg-slate-950 border border-slate-700 overflow-hidden flex items-center justify-center">
          <div className="w-px h-full bg-slate-700" />
          <div
            style={{
              left: `${50 + mapped.steer * 42}%`,
              backgroundColor: accentColor,
            }}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-10 rounded-xl border-2 border-white shadow-md transition-[left] duration-75"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCalibrate}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 border border-slate-600 text-xs font-bold text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Kalibrasi Tengah
          </button>

          <label className="flex items-center gap-2 text-xs text-slate-300 font-semibold flex-1 max-w-[180px]">
            <span>Sens</span>
            <input
              type="range"
              min="0.6"
              max="2.2"
              step="0.1"
              value={sensitivity}
              onChange={(e) => setSensitivity(Number(e.target.value))}
              className="flex-1 accent-[#FACC15]"
            />
          </label>
        </div>
      </div>

      {/* Racing gas/boost quick buttons alongside tilt */}
      {gameId === 'race' && (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onPointerDown={() => onInput('BOOST', { pressed: true })}
            onPointerUp={() => onInput('BOOST', { pressed: false })}
            onPointerLeave={() => onInput('BOOST', { pressed: false })}
            className="h-20 rounded-3xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Flame className="w-5 h-5" /> BOOST
          </button>
          <button
            type="button"
            onPointerDown={() => {
              setGasHeld(true);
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
            className={`h-20 rounded-3xl font-display font-extrabold text-base border-2 cursor-pointer ${
              gasHeld
                ? 'bg-emerald-500 text-slate-950 border-white'
                : 'bg-emerald-500/20 text-emerald-400 border-emerald-500'
            }`}
          >
            GAS
          </button>
        </div>
      )}
    </div>
  );
};
