import React, { useEffect, useRef, useState } from 'react';
import {
  Headphones,
  HeadphoneOff,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  ShieldCheck,
  Volume2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { VoiceParticipant, VoiceScope } from '../types/social';
import {
  listAudioInputDevices,
  subscribeVoiceParticipants,
  VoiceMeshSession,
} from '../lib/voiceService';
import { PlayerTitleBadge } from './PlayerTitleBadge';
import { usePlayerAvatars } from '../hooks/usePlayerAvatars';
import {
  FramedAvatar,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from './PlayerCosmeticUI';

interface VoicePanelProps {
  roomId: string;
  scope: VoiceScope;
  myUid: string;
  displayName: string;
  avatarId: string;
  title?: string;
  compact?: boolean;
  autoPromptJoin?: boolean;
  onLeft?: () => void;
}

export const VoicePanel: React.FC<VoicePanelProps> = ({
  roomId,
  scope,
  myUid,
  displayName,
  avatarId,
  title = 'Voice Chat',
  compact = false,
  onLeft,
}) => {
  const sessionRef = useRef<VoiceMeshSession | null>(null);
  const [participants, setParticipants] = useState<VoiceParticipant[]>([]);
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [muted, setMuted] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [volume, setVolume] = useState(1);
  const [connState, setConnState] = useState<'connecting' | 'connected' | 'weak' | 'disconnected'>('disconnected');
  const [speaking, setSpeaking] = useState(false);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const avatarMap = usePlayerAvatars(participants.map((p) => p.uid));
  const { appearanceMap, adminCosmetics } = usePublicAppearances(participants.map((p) => p.uid));

  useEffect(() => {
    const unsub = subscribeVoiceParticipants(roomId, setParticipants);
    return () => {
      unsub();
      if (sessionRef.current) {
        sessionRef.current.leave().catch(() => {});
        sessionRef.current = null;
      }
    };
  }, [roomId]);

  const handleJoin = async () => {
    setConfirmOpen(false);
    setJoining(true);
    setError(null);
    try {
      const session = new VoiceMeshSession(roomId, myUid, {
        onSpeakingChange: setSpeaking,
        onConnectionChange: setConnState,
      });
      await session.join({
        displayName,
        avatarId,
        scope,
        deviceId: selectedDeviceId || undefined,
        initialMuted: false,
      });
      sessionRef.current = session;
      setJoined(true);
      setMuted(false);
      setDeafened(false);
      const list = await listAudioInputDevices();
      setDevices(list);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Izin mikrofon ditolak atau tidak tersedia di perangkat ini.'
      );
      setConnState('disconnected');
    } finally {
      setJoining(false);
    }
  };

  const handleLeave = async () => {
    if (sessionRef.current) {
      await sessionRef.current.leave();
      sessionRef.current = null;
    }
    setJoined(false);
    setSpeaking(false);
    setConnState('disconnected');
    onLeft?.();
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sessionRef.current?.setMuted(next);
  };

  const toggleDeafen = () => {
    const next = !deafened;
    setDeafened(next);
    sessionRef.current?.setDeafened(next);
  };

  const handleVolumeChange = (v: number) => {
    setVolume(v);
    sessionRef.current?.setOutputVolume(v);
  };

  const stateBadge = (() => {
    if (!joined) return { label: 'Tidak terhubung', cls: 'text-slate-500 bg-slate-100 dark:bg-slate-800', Icon: WifiOff };
    if (connState === 'connected') return { label: 'Terhubung', cls: 'text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60', Icon: Wifi };
    if (connState === 'weak') return { label: 'Koneksi lemah', cls: 'text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60', Icon: WifiOff };
    return { label: 'Menghubungkan…', cls: 'text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-950/60', Icon: Loader2 };
  })();

  return (
    <div className={`rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-900/15 dark:border-slate-700 ${compact ? 'p-3' : 'p-4'} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`w-8 h-8 rounded-xl inline-flex items-center justify-center ${joined && !muted ? 'bg-emerald-500 text-white' : 'bg-[#2563EB]/15 text-[#2563EB]'}`}>
            <Radio className={`w-4 h-4 ${joined && speaking ? 'animate-pulse' : ''}`} />
          </span>
          <div>
            <p className="font-display font-bold text-sm text-slate-900 dark:text-white">{title}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {participants.length} peserta di suara
            </p>
          </div>
        </div>
        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${stateBadge.cls}`}>
          <stateBadge.Icon className={`w-3 h-3 ${connState === 'connecting' && joined ? 'animate-spin' : ''}`} />
          {stateBadge.label}
        </span>
      </div>

      {joined && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-3 py-2 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200">
          <span className={`w-2 h-2 rounded-full ${muted ? 'bg-rose-500' : 'bg-emerald-500 animate-pulse'}`} />
          <span>{muted ? 'Mikrofon mati (mute)' : speaking ? 'Mikrofon aktif — kamu sedang berbicara' : 'Mikrofon aktif'}</span>
        </div>
      )}

      {participants.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {participants.map((p) => {
            const pApp = resolvePlayerAppearance({
              uid: p.uid,
              isMe: p.uid === myUid,
              appearanceMap,
              localUserUid: myUid,
            });
            return (
            <div
              key={p.uid}
              className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 border ${
                p.speaking && !p.muted
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70'
              }`}
            >
              <FramedAvatar
                avatarId={p.avatarId}
                photoUrl={avatarMap[p.uid]}
                size="sm"
                appearance={pApp}
                adminCosmetics={adminCosmetics}
              />
              <div className="text-xs leading-tight min-w-0">
                <div className="flex items-center gap-1 flex-wrap">
                  <p className="font-bold text-slate-900 dark:text-white truncate max-w-[96px]">
                    {p.displayName} {p.uid === myUid ? '(Kamu)' : ''}
                  </p>
                  <PlayerChatBadge appearance={pApp} adminCosmetics={adminCosmetics} />
                  <PlayerTitleBadge uid={p.uid} className="text-[9px] py-0.5 px-1" />
                </div>
                <p className="text-[10px] text-slate-500 flex items-center gap-1">
                  {p.muted ? (
                    <>
                      <MicOff className="w-3 h-3 text-rose-500" /> Mute
                    </>
                  ) : p.speaking ? (
                    <>
                      <Mic className="w-3 h-3 text-emerald-500" /> Bicara
                    </>
                  ) : (
                    <>
                      <Mic className="w-3 h-3" /> Siap
                    </>
                  )}
                </p>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {!joined ? (
        <div className="space-y-2">
          {!confirmOpen ? (
            <button
              type="button"
              disabled={joining || !myUid}
              onClick={() => setConfirmOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-extrabold cursor-pointer hover:opacity-90 disabled:opacity-50"
            >
              {joining ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
              Gabung Voice Chat
            </button>
          ) : (
            <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-3 space-y-2">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                Izinkan browser mengaktifkan mikrofon untuk berkomunikasi via WebRTC? Audio tidak pernah direkam atau disimpan.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleJoin}
                  className="flex-1 px-3 py-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
                >
                  Ya, Aktifkan Mikrofon
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer border-2 ${
                muted
                  ? 'bg-rose-500 border-rose-700 text-white'
                  : 'bg-emerald-500 border-emerald-700 text-white'
              }`}
            >
              {muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {muted ? 'Unmute' : 'Mute'}
            </button>
            <button
              type="button"
              onClick={toggleDeafen}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer border ${
                deafened
                  ? 'bg-amber-500 text-white border-amber-700'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {deafened ? <HeadphoneOff className="w-4 h-4" /> : <Headphones className="w-4 h-4" />}
              {deafened ? 'Speaker Off' : 'Speaker On'}
            </button>
            <button
              type="button"
              onClick={handleLeave}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-extrabold cursor-pointer"
            >
              <PhoneOff className="w-4 h-4" /> Keluar
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
            <label className="flex items-center gap-2 flex-1">
              <Volume2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="w-full accent-[#2563EB]"
              />
              <span className="w-8 text-right font-semibold text-slate-500">{Math.round(volume * 100)}%</span>
            </label>
            {devices.length > 1 && (
              <select
                value={selectedDeviceId}
                onChange={(e) => setSelectedDeviceId(e.target.value)}
                aria-label="Pilih mikrofon"
                className="rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold max-w-[200px]"
              >
                <option value="">Mikrofon Default</option>
                {devices.map((d, idx) => (
                  <option key={d.deviceId || idx} value={d.deviceId}>
                    {d.label || `Mikrofon ${idx + 1}`}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      )}

      {error && <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
};
