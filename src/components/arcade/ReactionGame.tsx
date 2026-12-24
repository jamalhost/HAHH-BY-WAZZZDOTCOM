import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Zap } from 'lucide-react';
import { ArcadeLiveStateSnapshot } from '../../types/arcade';

export const ReactionGame: React.FC<{
  onFinishLocal?: (params: {
    result: 'win' | 'loss' | 'draw';
    score: number;
    durationSec: number;
    reactionBestMs?: number;
  }) => void;
  onLiveState?: (snap: ArcadeLiveStateSnapshot) => void;
}> = ({ onFinishLocal, onLiveState }) => {
  const [phase, setPhase] = useState<'idle' | 'waiting' | 'go' | 'tooSoon' | 'roundDone' | 'finished'>('idle');
  const [results, setResults] = useState<number[]>([]);
  const [lastMs, setLastMs] = useState<number | null>(null);
  const goAtRef = useRef(0);
  const startedRef = useRef(Date.now());
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const startRound = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (results.length === 0) startedRef.current = Date.now();
    setPhase('waiting');
    const delay = 1500 + Math.random() * 2600;
    timerRef.current = window.setTimeout(() => {
      goAtRef.current = performance.now();
      setPhase('go');
    }, delay);
  };

  const handleTap = () => {
    if (phase === 'idle' || phase === 'tooSoon' || phase === 'roundDone') {
      startRound();
      return;
    }
    if (phase === 'waiting') {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      setPhase('tooSoon');
      return;
    }
    if (phase === 'go') {
      const ms = Math.round(performance.now() - goAtRef.current);
      setLastMs(ms);
      const next = [...results, ms];
      setResults(next);
      if (next.length >= 5) {
        setPhase('finished');
        const best = Math.min(...next);
        const avg = Math.round(next.reduce((a, b) => a + b, 0) / next.length);
        onFinishLocal?.({
          result: 'win',
          score: Math.max(50, 600 - avg),
          durationSec: Math.max(1, Math.round((Date.now() - startedRef.current) / 1000)),
          reactionBestMs: best,
        });
      } else {
        setPhase('roundDone');
      }
    }
  };

  const resetAll = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setResults([]);
    setLastMs(null);
    setPhase('idle');
  };

  const avg = results.length > 0 ? Math.round(results.reduce((a, b) => a + b, 0) / results.length) : null;
  const best = results.length > 0 ? Math.min(...results) : null;

  useEffect(() => {
    if (!onLiveState) return;
    const label =
      phase === 'finished' && avg !== null
        ? `Selesai! Rata-rata ${avg} ms (Terbaik ${best} ms)`
        : phase === 'go'
          ? 'HIJAU! TAP SEKARANG!'
          : phase === 'waiting'
            ? 'Menunggu sinyal hijau...'
            : phase === 'tooSoon'
              ? 'Terlalu cepat!'
              : phase === 'roundDone' && lastMs !== null
                ? `Ronde ${results.length}/5: ${lastMs} ms`
                : 'Siap memulai...';
    onLiveState({
      stateJson: JSON.stringify({ phase, results, lastMs, avg, best }),
      label,
      score: avg !== null ? Math.max(0, 600 - avg) : 0,
      status: phase === 'finished' ? 'finished' : 'playing',
      winnerText: phase === 'finished' ? label : '',
    });
  }, [onLiveState, phase, results, lastMs, avg, best]);

  return (
    <div className="space-y-4 max-w-lg mx-auto text-center">
      <div className="flex items-center justify-center gap-4 text-xs font-mono font-bold text-slate-500">
        <span>Ronde: {results.length}/5</span>
        {best !== null && <span>Terbaik: {best}ms</span>}
        {avg !== null && <span>Rata-rata: {avg}ms</span>}
      </div>

      <button
        type="button"
        onClick={phase === 'finished' ? resetAll : handleTap}
        className={`w-full min-h-[240px] rounded-3xl border-4 border-slate-900 flex flex-col items-center justify-center gap-2 p-6 text-white font-display font-extrabold transition-colors cursor-pointer select-none ${
          phase === 'go'
            ? 'bg-emerald-500 text-slate-950'
            : phase === 'waiting'
              ? 'bg-rose-600'
              : phase === 'tooSoon'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#2563EB]'
        }`}
      >
        <Zap className="w-10 h-10" />
        <span className="text-2xl sm:text-3xl">
          {phase === 'idle' && 'Tap untuk Mulai!'}
          {phase === 'waiting' && 'Tunggu HIJAU...'}
          {phase === 'go' && 'TAP SEKARANG!'}
          {phase === 'tooSoon' && 'Terlalu Cepat! Tap Ulang'}
          {phase === 'roundDone' && `${lastMs} ms! Tap Lanjut`}
          {phase === 'finished' && `Selesai! Avg ${avg} ms`}
        </span>
      </button>

      {results.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2 text-xs font-mono font-bold">
          {results.map((ms, i) => (
            <span key={i} className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1">
              #{i + 1}: {ms}ms
            </span>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={resetAll}
        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold px-4 py-2 cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" /> Reset Skor
      </button>
    </div>
  );
};
