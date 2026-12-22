import React, { useEffect, useState } from 'react';
import { Flag, RefreshCw, ShieldAlert, Trash2, Tv, Wifi } from 'lucide-react';
import { auth } from '../../lib/firebase';
import { PLAYROOM_GAMES } from '../catalog';
import {
  fetchPlayroomGameSettings,
  fetchPlayroomReportsAdmin,
  PlayroomGameSettingDoc,
  PlayroomReportDoc,
  savePlayroomGameSettingAdmin,
  updatePlayroomReportStatusAdmin,
} from '../services/playroomFirestoreService';
import {
  fetchPlayroomNetworkInfo,
  getPreferredServerUrl,
  PlayroomSocketClient,
} from '../network/playroomClient';
import type { PlayroomRoomSummary } from '../types/playroom';

interface AdminLiveRoomRow extends PlayroomRoomSummary {
  players: Array<{
    slotLabel: string;
    displayName: string;
    connected: boolean;
    isHost: boolean;
    score: number;
  }>;
}

export const AdminPlayroomPanel: React.FC = () => {
  const [rooms, setRooms] = useState<AdminLiveRoomRow[]>([]);
  const [roomError, setRoomError] = useState('');
  const [uptimeSec, setUptimeSec] = useState(0);
  const [lanUrls, setLanUrls] = useState<string[]>([]);
  const [gameSettings, setGameSettings] = useState<Record<string, PlayroomGameSettingDoc>>({});
  const [reports, setReports] = useState<PlayroomReportDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');

  const loadAll = async () => {
    setLoading(true);
    setRoomError('');
    try {
      const base = getPreferredServerUrl().replace(/\/+$/, '');
      const token = await auth.currentUser?.getIdToken().catch(() => '');
      if (token) {
        const res = await fetch(`${base}/api/playroom/admin/rooms`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (res.ok) {
          const data = (await res.json()) as {
            rooms?: AdminLiveRoomRow[];
            uptimeSec?: number;
          };
          setRooms(data.rooms || []);
          setUptimeSec(data.uptimeSec || 0);
        } else {
          setRoomError('Server menolak akses admin room live (pastikan email admin terverifikasi).');
        }
      } else {
        setRoomError('Masuk sebagai admin terverifikasi untuk memantau room live.');
      }

      const [netInfo, gCfg, reps] = await Promise.all([
        fetchPlayroomNetworkInfo(base),
        fetchPlayroomGameSettings(),
        fetchPlayroomReportsAdmin(),
      ]);
      if (netInfo) setLanUrls(netInfo.lanUrls || []);
      setGameSettings(gCfg);
      setReports(reps);
    } catch {
      setRoomError('Gagal memuat data Playroom.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCloseRoom = async (roomCode: string) => {
    const token = await auth.currentUser?.getIdToken().catch(() => '');
    if (!token) return;
    const client = new PlayroomSocketClient();
    await new Promise<void>((resolve) => {
      client.connect({ onStatus: (st) => st === 'connected' && resolve() });
      window.setTimeout(resolve, 4000);
    });
    const res = await client.adminCloseRoom(roomCode, token);
    client.disconnect();
    setNotice(res.ok ? `Room ${roomCode} berhasil ditutup.` : res.error || 'Gagal menutup room.');
    loadAll();
  };

  const handleToggleGame = async (
    gameId: PlayroomGameSettingDoc['gameId'],
    field: 'enabled' | 'maintenance',
    value: boolean
  ) => {
    const prev = gameSettings[gameId] || {
      gameId,
      enabled: true,
      maintenance: false,
      updatedAtMs: Date.now(),
    };
    const next: PlayroomGameSettingDoc = { ...prev, [field]: value, updatedAtMs: Date.now() };
    await savePlayroomGameSettingAdmin(next);
    setGameSettings((curr) => ({ ...curr, [gameId]: next }));
    setNotice(`Pengaturan ${gameId} diperbarui.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-xl text-slate-900 dark:text-white flex items-center gap-2">
            <Tv className="w-5 h-5 text-[#2563EB]" /> Panel Admin HAH?! PLAYROOM
          </h2>
          <p className="text-xs text-slate-500">
            Uptime server: {uptimeSec}s · {rooms.length} room aktif · {lanUrls.length} antarmuka LAN
          </p>
        </div>
        <button
          type="button"
          onClick={loadAll}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] text-xs font-extrabold cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Muat Ulang
        </button>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-400 px-4 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-200">
          {notice}
        </div>
      )}

      {lanUrls.length > 0 && (
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 text-xs flex flex-wrap items-center gap-2">
          <Wifi className="w-4 h-4 text-emerald-500" />
          <span className="font-bold">URL Wi-Fi Lokal:</span>
          {lanUrls.map((u) => (
            <code key={u} className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono">
              {u}
            </code>
          ))}
        </div>
      )}

      {/* Active Rooms */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <h3 className="font-display font-extrabold text-sm text-slate-900 dark:text-white">
          Room Playroom Live ({rooms.length})
        </h3>
        {roomError && <p className="text-xs text-rose-500 font-semibold">{roomError}</p>}
        {rooms.length === 0 ? (
          <p className="text-xs text-slate-500">Tidak ada room live yang sedang berjalan.</p>
        ) : (
          <div className="space-y-2">
            {rooms.map((r) => (
              <div
                key={r.roomId}
                className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-mono font-extrabold text-[#2563EB] dark:text-[#FACC15]">
                    {r.code} · {r.gameId} · {r.phase.toUpperCase()}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300">
                    {r.playerCount}/{r.maxPlayers} pemain · {r.spectatorCount} penonton · Host:{' '}
                    {r.hostName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCloseRoom(r.code)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Tutup Room
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Game Toggles */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <h3 className="font-display font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#A855F7]" /> Kontrol Status Game
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {PLAYROOM_GAMES.filter((g) => g.engineType === 'playroom_live').map((g) => {
            const cfg = gameSettings[g.id];
            const enabled = cfg?.enabled ?? true;
            const maintenance = cfg?.maintenance ?? false;
            return (
              <div
                key={g.id}
                className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 flex items-center justify-between gap-2 text-xs"
              >
                <span className="font-bold truncate">{g.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleGame(g.id, 'enabled', !enabled)}
                    className={`px-2 py-1 rounded-md font-bold cursor-pointer ${
                      enabled ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                    }`}
                  >
                    {enabled ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleGame(g.id, 'maintenance', !maintenance)}
                    className={`px-2 py-1 rounded-md font-bold cursor-pointer ${
                      maintenance ? 'bg-amber-500 text-slate-950' : 'bg-slate-300 dark:bg-slate-700 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    Maint
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Reports */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <h3 className="font-display font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <Flag className="w-4 h-4 text-rose-500" /> Laporan Playroom ({reports.length})
        </h3>
        {reports.length === 0 ? (
          <p className="text-xs text-slate-500">Belum ada laporan masuk.</p>
        ) : (
          <div className="space-y-2">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-bold">
                    [{rep.roomCode}] {rep.targetName} — <span className="text-rose-500">{rep.reason}</span>
                  </p>
                  <p className="text-slate-500">
                    Oleh {rep.reporterName}: {rep.details || '-'}
                  </p>
                </div>
                <select
                  value={rep.status}
                  onChange={async (e) => {
                    const next = e.target.value as PlayroomReportDoc['status'];
                    await updatePlayroomReportStatusAdmin(rep.id, next);
                    setReports((prev) =>
                      prev.map((x) => (x.id === rep.id ? { ...x, status: next } : x))
                    );
                  }}
                  className="rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 px-2 py-1 font-bold"
                >
                  <option value="open">Open</option>
                  <option value="resolved">Resolved</option>
                  <option value="dismissed">Dismissed</option>
                </select>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
