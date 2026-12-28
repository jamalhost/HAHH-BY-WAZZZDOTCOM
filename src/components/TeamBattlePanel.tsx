import React, { useEffect, useState } from 'react';
import { Crown, Play, RefreshCw, Shuffle, Timer, Trophy, Users } from 'lucide-react';
import {
  aggregateTeamScores,
  assignPlayersToTeams,
  TEAM_META,
  TeamColorId,
  TeamMemberSlot,
} from '../game/featuresStore';
import { playPartySfx } from '../game/partySoundboard';

interface TeamBattlePanelProps {
  playerNames?: string[];
  teamCount?: 2 | 3 | 4;
  scoresByPlayer?: Record<string, number>;
  soundEnabled?: boolean;
}

export const TeamBattlePanel: React.FC<TeamBattlePanelProps> = ({
  playerNames = [],
  teamCount: initialTeamCount = 2,
  scoresByPlayer = {},
  soundEnabled = true,
}) => {
  const [teamCount, setTeamCount] = useState<2 | 3 | 4>(initialTeamCount);
  const [rawNames, setRawNames] = useState(
    playerNames.length >= 2 ? playerNames.join('\n') : 'Ayah\nIbu\nKakak\nAdik'
  );
  const [roster, setRoster] = useState<TeamMemberSlot[]>(() =>
    assignPlayersToTeams(
      playerNames.length >= 2 ? playerNames : ['Ayah', 'Ibu', 'Kakak', 'Adik'],
      initialTeamCount
    )
  );
  const [timerSec, setTimerSec] = useState<number>(15);
  const [remaining, setRemaining] = useState<number>(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    if (remaining <= 0) {
      setRunning(false);
      playPartySfx('buzz', soundEnabled);
      return;
    }
    const id = window.setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => window.clearTimeout(id);
  }, [running, remaining, soundEnabled]);

  const handleShuffle = () => {
    const names = rawNames
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (let i = names.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [names[i], names[j]] = [names[j], names[i]];
    }
    setRoster(assignPlayersToTeams(names, teamCount));
    playPartySfx('ding', soundEnabled);
  };

  const handleStartTimer = () => {
    setRemaining(timerSec);
    setRunning(true);
  };

  const setCaptain = (teamId: TeamColorId, memberId: string) => {
    setRoster((prev) =>
      prev.map((m) => (m.teamId === teamId ? { ...m, isCaptain: m.id === memberId } : m))
    );
  };

  const teamRows = aggregateTeamScores(
    roster.map((m) => ({ teamId: m.teamId, score: scoresByPlayer[m.name] || 0 })),
    teamCount
  );

  return (
    <div className="rounded-2xl bg-slate-900/90 border border-white/15 p-4 text-white space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-display font-extrabold text-sm flex items-center gap-1.5 text-amber-300">
            <Users className="w-4 h-4" />
            Pengatur Mode Tim, Kapten & Timer Diskusi
          </h4>
          <p className="text-[11px] text-slate-300">
            Acak anggota 2–4 tim, pilih kapten, dan jalankan timer diskusi 10–30 detik.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {([2, 3, 4] as Array<2 | 3 | 4>).map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => {
                setTeamCount(cnt);
                const names = rawNames
                  .split(/\n|,/)
                  .map((s) => s.trim())
                  .filter(Boolean);
                setRoster(assignPlayersToTeams(names, cnt));
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-black cursor-pointer ${
                teamCount === cnt ? 'bg-[#FACC15] text-[#111827]' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {cnt} Tim
            </button>
          ))}
        </div>
      </div>

      {/* Discussion Timer */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/30 border border-white/10 px-3 py-2">
        <div className="flex items-center gap-2">
          <Timer className="w-4 h-4 text-cyan-300" />
          <span className="text-xs font-bold">Timer Diskusi:</span>
          {[10, 15, 20, 30].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setTimerSec(s);
                if (!running) setRemaining(s);
              }}
              className={`px-2 py-0.5 rounded text-[11px] font-black cursor-pointer ${
                timerSec === s ? 'bg-cyan-400 text-slate-950' : 'bg-white/10 text-white'
              }`}
            >
              {s}d
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className={`font-mono text-lg font-black ${running && remaining <= 5 ? 'text-rose-400 animate-pulse' : 'text-[#FACC15]'}`}>
            {running ? `${remaining}s` : `${timerSec}s`}
          </span>
          <button
            type="button"
            onClick={running ? () => setRunning(false) : handleStartTimer}
            className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
          >
            {running ? <RefreshCw className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {running ? 'Stop' : 'Mulai'}
          </button>
        </div>
      </div>

      {/* Input & Shuffle */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
        <div className="sm:col-span-2">
          <textarea
            value={rawNames}
            onChange={(e) => setRawNames(e.target.value)}
            rows={2}
            placeholder="Daftar nama pemain (pisah baris atau koma)"
            className="w-full rounded-xl bg-black/40 border border-white/15 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FACC15]"
          />
        </div>
        <button
          type="button"
          onClick={handleShuffle}
          className="w-full py-3 rounded-xl bg-[#FACC15] hover:bg-yellow-300 text-[#111827] font-display font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Shuffle className="w-4 h-4" />
          Acak Tim & Kapten
        </button>
      </div>

      {/* Team Cards */}
      <div
        className={`grid grid-cols-1 gap-2.5 ${
          teamCount === 2 ? 'sm:grid-cols-2' : teamCount === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'
        }`}
      >
        {teamRows.map((row, rankIdx) => {
          const meta = TEAM_META[row.teamId];
          const members = roster.filter((m) => m.teamId === row.teamId);
          return (
            <div key={row.teamId} className={`rounded-xl border-2 ${meta.borderCls} bg-black/35 p-2.5`}>
              <div className="flex items-center justify-between gap-1 mb-2">
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${meta.badgeCls}`}>
                  {meta.name}
                </span>
                <span className="text-xs font-black text-[#FACC15] flex items-center gap-1">
                  {rankIdx === 0 && row.score > 0 && <Trophy className="w-3 h-3" />}
                  {row.score} pt
                </span>
              </div>
              <div className="space-y-1">
                {members.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setCaptain(row.teamId, m.id)}
                    className="w-full flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold cursor-pointer text-left"
                    title="Klik untuk jadikan kapten tim"
                  >
                    <span className="truncate">{m.name}</span>
                    {m.isCaptain && <Crown className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
