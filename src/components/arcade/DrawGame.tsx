import React, { useEffect, useRef, useState } from 'react';
import { Eraser, RefreshCw, Trash2 } from 'lucide-react';
import { DEFAULT_DRAW_WORDS } from '../../arcade/engines/puzzleEngines';

const COLORS = ['#111827', '#2563EB', '#FF5C8A', '#A855F7', '#FACC15', '#10B981', '#EF4444'];

export const DrawGame: React.FC<{
  onFinishLocal?: (params: { result: 'win' | 'loss' | 'draw'; score: number; durationSec: number }) => void;
}> = ({ onFinishLocal }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [color, setColor] = useState(COLORS[0]);
  const [brushSize, setBrushSize] = useState(5);
  const [eraser, setEraser] = useState(false);
  const [word, setWord] = useState(() => DEFAULT_DRAW_WORDS[Math.floor(Math.random() * DEFAULT_DRAW_WORDS.length)]);
  const [showWord, setShowWord] = useState(true);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && canvasRef.current) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  }, []);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    drawingRef.current = true;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const p = getPos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const p = getPos(e);
    ctx.lineTo(p.x, p.y);
    ctx.strokeStyle = eraser ? '#FFFFFF' : color;
    ctx.lineWidth = eraser ? 18 : brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  const clearCanvas = () => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (c && ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, c.width, c.height);
    }
  };

  const nextWord = () => {
    setWord(DEFAULT_DRAW_WORDS[Math.floor(Math.random() * DEFAULT_DRAW_WORDS.length)]);
    clearCanvas();
    onFinishLocal?.({ result: 'win', score: 60, durationSec: 20 });
  };

  return (
    <div className="space-y-3 max-w-xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-100 dark:bg-slate-800 px-4 py-2.5">
        <div className="text-xs">
          <span className="text-slate-500">Kata Rahasia: </span>
          <strong className="font-display font-extrabold text-sm text-[#2563EB]">
            {showWord ? word : '••••••••'}
          </strong>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowWord((v) => !v)}
            className="text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            {showWord ? 'Sembunyikan' : 'Tampilkan'}
          </button>
          <button
            type="button"
            onClick={nextWord}
            className="inline-flex items-center gap-1 rounded-xl bg-[#A855F7] text-white text-xs font-bold px-3 py-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Kata Baru
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={640}
        height={380}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={() => (drawingRef.current = false)}
        onPointerLeave={() => (drawingRef.current = false)}
        className="w-full rounded-2xl border-4 border-slate-900 bg-white touch-none cursor-crosshair"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setColor(c);
                setEraser(false);
              }}
              aria-label={`Pilih warna ${c}`}
              className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                !eraser && color === c ? 'border-[#FACC15] scale-110' : 'border-slate-900'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs">
          <input
            type="range"
            min={2}
            max={16}
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-20"
          />
          <button
            type="button"
            onClick={() => setEraser((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-bold cursor-pointer ${
              eraser ? 'bg-[#FF5C8A] text-white' : 'bg-slate-200 dark:bg-slate-800'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" /> Hapus
          </button>
          <button
            type="button"
            onClick={clearCanvas}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-900 text-white px-3 py-1.5 font-bold cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Bersih
          </button>
        </div>
      </div>
    </div>
  );
};
