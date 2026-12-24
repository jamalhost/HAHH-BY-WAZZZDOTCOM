import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ArcadeAiDifficulty, ArcadeLiveStateSnapshot } from '../../types/arcade';

const EMOJIS = ['🍎', '🚀', '🎮', '⭐', '🔥', '💎', '🎵', '⚡', '🍕', '🐶', '🌈', '🎯'];

function buildDeck(pairCount: number): string[] {
  const chosen = EMOJIS.slice(0, pairCount);
  const deck = [...chosen, ...chosen];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export const MemoryGame: React.FC<{
  onFinishLocal?: (params: { result: 'win' | 'loss' | 'draw'; score: number; durationSec: number }) => void;
  onLiveState?: (snap: ArcadeLiveStateSnapshot) => void;
}> = ({ onFinishLocal, onLiveState }) => {
  const [difficulty, setDifficulty] = useState<ArcadeAiDifficulty>('medium');
  const pairCount = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 10;
  const [deck, setDeck] = useState<string[]>(() => buildDeck(8));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [errors, setErrors] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const startedRef = useRef(Date.now());
  const reportedRef = useRef(false);

  const reset = (nextDiff = difficulty) => {
    const pairs = nextDiff === 'easy' ? 6 : nextDiff === 'medium' ? 8 : 10;
    setDifficulty(nextDiff);
    setDeck(buildDeck(pairs));
    setFlipped([]);
    setMatched([]);
    setErrors(0);
    setElapsed(0);
    startedRef.current = Date.now();
    reportedRef.current = false;
  };

  const won = matched.length === deck.length && deck.length > 0;

  useEffect(() => {
    if (won) return;
    const t = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedRef.current) / 1000)), 500);
    return () => window.clearInterval(t);
  }, [won]);

  useEffect(() => {
    if (!won || reportedRef.current) return;
    reportedRef.current = true;
    const score = Math.max(50, pairCount * 40 - errors * 8 - elapsed * 2);
    onFinishLocal?.({ result: 'win', score, durationSec: Math.max(1, elapsed) });
  }, [won, pairCount, errors, elapsed, onFinishLocal]);

  useEffect(() => {
    if (!onLiveState) return;
    const matchedPairs = Math.floor(matched.length / 2);
    const label = won
      ? `Selesai! ${matchedPairs}/${pairCount} pasang · Salah ${errors}`
      : `${matchedPairs}/${pairCount} pasang · Salah ${errors}`;
    onLiveState({
      stateJson: JSON.stringify({
        pairCount,
        deck: deck.map((sym, i) => (flipped.includes(i) || matched.includes(i) ? sym : '')),
        flipped,
        matched,
        errors,
      }),
      label,
      score: Math.max(0, matchedPairs * 40 - errors * 8),
      status: won ? 'finished' : 'playing',
      winnerText: won ? label : '',
    });
  }, [onLiveState, pairCount, deck, flipped, matched, errors, won]);

  const handleFlip = (idx: number) => {
    if (flipped.length === 2 || flipped.includes(idx) || matched.includes(idx)) return;
    const next = [...flipped, idx];
    setFlipped(next);
    if (next.length === 2) {
      const [a, b] = next;
      if (deck[a] === deck[b]) {
        window.setTimeout(() => {
          setMatched((prev) => [...prev, a, b]);
          setFlipped([]);
        }, 260);
      } else {
        setErrors((e) => e + 1);
        window.setTimeout(() => setFlipped([]), 650);
      }
    }
  };

  return (
    <div className="space-y-4 text-center">
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
        <select
          value={difficulty}
          onChange={(e) => reset(e.target.value as ArcadeAiDifficulty)}
          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-semibold"
        >
          <option value="easy">Mudah (12 kartu)</option>
          <option value="medium">Sedang (16 kartu)</option>
          <option value="hard">Sulit (20 kartu)</option>
        </select>
        <span className="font-mono font-bold text-slate-500">Waktu: {elapsed}d · Salah: {errors}</span>
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-1 rounded-xl bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] px-3 py-1.5 font-bold cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Acak Ulang
        </button>
      </div>

      <div className={`grid gap-2.5 max-w-[440px] mx-auto ${pairCount === 6 ? 'grid-cols-4' : pairCount === 8 ? 'grid-cols-4' : 'grid-cols-5'}`}>
        {deck.map((symbol, idx) => {
          const open = flipped.includes(idx) || matched.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleFlip(idx)}
              className={`aspect-square rounded-2xl border-2 border-slate-900 text-3xl flex items-center justify-center transition-all cursor-pointer ${
                matched.includes(idx)
                  ? 'bg-emerald-400 text-slate-900'
                  : open
                    ? 'bg-[#FACC15] text-slate-900'
                    : 'bg-[#2563EB] text-white hover:brightness-110'
              }`}
            >
              {open ? symbol : '?'}
            </button>
          );
        })}
      </div>

      {won && (
        <p className="font-display font-extrabold text-emerald-600">
          Selesai dalam {elapsed} detik dengan {errors} kesalahan!
        </p>
      )}
    </div>
  );
};
