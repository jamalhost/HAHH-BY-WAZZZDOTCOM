import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  BS_SIZE,
  checkAllShipsSunk,
  chooseBattleshipAiShot,
  generateRandomFleet,
  ShipPlacement,
} from '../../arcade/engines/boardEngines';
import { ArcadeLiveStateSnapshot } from '../../types/arcade';

export const BattleshipGame: React.FC<{
  onFinishLocal?: (params: { result: 'win' | 'loss' | 'draw'; score: number; durationSec: number }) => void;
  onLiveState?: (snap: ArcadeLiveStateSnapshot) => void;
}> = ({ onFinishLocal, onLiveState }) => {
  const [myFleet, setMyFleet] = useState<ShipPlacement[]>(() => generateRandomFleet());
  const [aiFleet, setAiFleet] = useState<ShipPlacement[]>(() => generateRandomFleet());
  const [myShots, setMyShots] = useState<number[]>([]);
  const [aiShots, setAiShots] = useState<number[]>([]);
  const [winner, setWinner] = useState<'me' | 'ai' | null>(null);
  const startedRef = useRef(Date.now());

  const myShipCells = useMemo(() => new Set(myFleet.flatMap((s) => s.cells)), [myFleet]);
  const aiShipCells = useMemo(() => new Set(aiFleet.flatMap((s) => s.cells)), [aiFleet]);

  useEffect(() => {
    if (!onLiveState) return;
    const myHits = myShots.filter((s) => aiShipCells.has(s));
    const aiHits = aiShots.filter((s) => myShipCells.has(s));
    const label =
      winner === 'me'
        ? 'Semua kapal lawan tenggelam! Pemain Menang!'
        : winner === 'ai'
          ? 'Armada pemain tenggelam! AI Menang!'
          : `Tembakan: ${myShots.length} · Hit Pemain: ${myHits.length} · Hit AI: ${aiHits.length}`;
    onLiveState({
      stateJson: JSON.stringify({
        size: BS_SIZE,
        myShots,
        myHits,
        aiShots,
        aiHits,
        totalAiCells: aiShipCells.size,
        totalMyCells: myShipCells.size,
        winner,
      }),
      label,
      score: myHits.length * 25,
      status: winner ? 'finished' : 'playing',
      winnerText: winner ? label : '',
    });
  }, [onLiveState, myShots, aiShots, aiShipCells, myShipCells, winner]);

  const reset = () => {
    setMyFleet(generateRandomFleet());
    setAiFleet(generateRandomFleet());
    setMyShots([]);
    setAiShots([]);
    setWinner(null);
    startedRef.current = Date.now();
  };

  const handleFire = (idx: number) => {
    if (winner || myShots.includes(idx)) return;
    const nextMyShots = [...myShots, idx];
    setMyShots(nextMyShots);
    if (checkAllShipsSunk(aiFleet, nextMyShots)) {
      setWinner('me');
      onFinishLocal?.({
        result: 'win',
        score: Math.max(120, 400 - nextMyShots.length * 4),
        durationSec: Math.max(1, Math.round((Date.now() - startedRef.current) / 1000)),
      });
      return;
    }
    const aiHits = aiShots.filter((s) => myShipCells.has(s));
    const aiShot = chooseBattleshipAiShot(aiShots, aiHits);
    const nextAiShots = [...aiShots, aiShot];
    setAiShots(nextAiShots);
    if (checkAllShipsSunk(myFleet, nextAiShots)) {
      setWinner('ai');
      onFinishLocal?.({
        result: 'loss',
        score: 40,
        durationSec: Math.max(1, Math.round((Date.now() - startedRef.current) / 1000)),
      });
    }
  };

  return (
    <div className="space-y-4 text-center">
      <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold">
        <span>
          {winner === 'me'
            ? 'Semua kapal lawan tenggelam! Kamu Menang!'
            : winner === 'ai'
              ? 'Armadamu tenggelam. Coba lagi!'
              : 'Klik petak di Laut Lawan untuk menembak!'}
        </span>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1 rounded-xl bg-[#2563EB] text-white px-3 py-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Acak Armada
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-2xl mx-auto">
        <div>
          <p className="text-xs font-bold text-slate-500 mb-2">Laut Lawan (Tembak!)</p>
          <div className="grid grid-cols-8 gap-1 bg-slate-900 p-2 rounded-2xl">
            {Array.from({ length: BS_SIZE * BS_SIZE }, (_, idx) => {
              const shot = myShots.includes(idx);
              const hit = shot && aiShipCells.has(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={shot || Boolean(winner)}
                  onClick={() => handleFire(idx)}
                  className={`aspect-square rounded text-xs font-extrabold cursor-pointer ${
                    hit ? 'bg-rose-500 text-white' : shot ? 'bg-slate-400 text-slate-900' : 'bg-sky-700 hover:bg-sky-500'
                  }`}
                >
                  {hit ? '💥' : shot ? '•' : ''}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <p className="text-xs font-bold text-slate-500 mb-2">Armadamu</p>
          <div className="grid grid-cols-8 gap-1 bg-slate-900 p-2 rounded-2xl">
            {Array.from({ length: BS_SIZE * BS_SIZE }, (_, idx) => {
              const hasShip = myShipCells.has(idx);
              const shot = aiShots.includes(idx);
              const hit = shot && hasShip;
              return (
                <div
                  key={idx}
                  className={`aspect-square rounded text-xs flex items-center justify-center ${
                    hit ? 'bg-rose-600 text-white' : hasShip ? 'bg-[#FACC15]' : shot ? 'bg-slate-500' : 'bg-sky-900'
                  }`}
                >
                  {hit ? '💥' : shot ? '•' : ''}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
