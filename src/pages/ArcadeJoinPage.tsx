import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Gamepad2, Loader2, ShieldAlert, Tv } from 'lucide-react';
import { verifyQrTokenRemote } from '../lib/qrService';
import { sanitizeQrTarget } from '../game/ecosystemLogic';
import { buildPlayroomApiUrl } from '../playroom/network/playroomClient';

interface ArcadeJoinPageProps {
  roomCode?: string;
  matchCode?: string;
  qrToken?: string;
  onJoinPlayroom: (roomCode: string) => void;
  onJoinArcadeMatch: (code: string) => void;
  onBack: () => void;
}

export const ArcadeJoinPage: React.FC<ArcadeJoinPageProps> = ({
  roomCode = '',
  matchCode = '',
  qrToken = '',
  onJoinPlayroom,
  onJoinArcadeMatch,
  onBack,
}) => {
  const [codeInput, setCodeInput] = useState(sanitizeQrTarget(roomCode || matchCode).toUpperCase());
  const [verifying, setVerifying] = useState(Boolean(qrToken));
  const [error, setError] = useState('');
  const [previewLabel, setPreviewLabel] = useState('');
  const [roomAvailable, setRoomAvailable] = useState<boolean | null>(null);
  const [resolvedKind, setResolvedKind] = useState<'room' | 'match'>(matchCode ? 'match' : 'room');

  useEffect(() => {
    let active = true;
    const run = async () => {
      let target = sanitizeQrTarget(roomCode || matchCode).toUpperCase();
      if (qrToken) {
        setVerifying(true);
        const kind = matchCode ? 'match' : 'room';
        setResolvedKind(kind);
        const res = await verifyQrTokenRemote(kind, qrToken);
        if (!active) return;
        if (!res.valid) {
          setError(res.reason || 'Kode QR tidak valid.');
        } else if (res.token) {
          setPreviewLabel(res.token.displayLabel);
          target = sanitizeQrTarget(res.token.targetId).toUpperCase();
          setCodeInput(target);
          setResolvedKind(res.token.kind === 'match' ? 'match' : 'room');
        }
        setVerifying(false);
      } else {
        setResolvedKind(matchCode ? 'match' : 'room');
      }
      if (target) {
        try {
          const resp = await fetch(
            buildPlayroomApiUrl(`/api/playroom/rooms/${encodeURIComponent(target)}`)
          );
          if (!active) return;
          if (resp.ok) {
            const data = (await resp.json()) as { room?: { name?: string; playerCount?: number; maxPlayers?: number } };
            setRoomAvailable(true);
            if (data.room?.name) {
              setPreviewLabel(`${data.room.name} (${data.room.playerCount || 0}/${data.room.maxPlayers || 8} pemain)`);
            }
          } else {
            setRoomAvailable(false);
          }
        } catch {
          if (active) setRoomAvailable(null);
        }
      }
    };
    run();
    return () => {
      active = false;
    };
  }, [qrToken, roomCode, matchCode]);

  const handleJoin = () => {
    const clean = sanitizeQrTarget(codeInput).toUpperCase();
    if (clean.length < 4) {
      setError('Masukkan kode room yang valid (minimal 4 karakter).');
      return;
    }
    if (roomAvailable === true || (resolvedKind !== 'match' && !matchCode)) {
      onJoinPlayroom(clean);
    } else {
      onJoinArcadeMatch(clean);
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Arcade
      </button>

      <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-6 space-y-4 text-center shadow-xl">
        <Gamepad2 className="w-12 h-12 mx-auto text-[#2563EB]" />
        <div>
          <h1 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
            Gabung Room HAH?!
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Masukkan kode room atau gunakan QR Code untuk langsung bergabung ke pertandingan atau controller Smart TV.
          </p>
        </div>

        {verifying && (
          <div className="py-3 flex items-center justify-center gap-2 text-xs font-bold text-[#2563EB]">
            <Loader2 className="w-4 h-4 animate-spin" /> Memvalidasi token QR...
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 p-3 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center justify-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        {previewLabel && !error && (
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 p-3 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {previewLabel}
          </div>
        )}

        <input
          type="text"
          maxLength={10}
          value={codeInput}
          onChange={(e) => setCodeInput(sanitizeQrTarget(e.target.value).toUpperCase())}
          placeholder="CONTOH: AB12CD"
          className="w-full text-center font-mono font-extrabold text-2xl tracking-widest rounded-2xl bg-slate-50 dark:bg-slate-800 border-2 border-slate-900 dark:border-slate-600 px-4 py-3 uppercase"
        />

        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            disabled={verifying}
            onClick={handleJoin}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2563EB] text-white font-bold text-sm py-3 border-2 border-slate-900 cursor-pointer disabled:opacity-50"
          >
            <Tv className="w-4 h-4" /> Join Room / Controller
          </button>
          <button
            type="button"
            disabled={verifying || codeInput.trim().length < 4}
            onClick={() => onJoinArcadeMatch(sanitizeQrTarget(codeInput).toUpperCase())}
            className="w-full rounded-2xl bg-[#FACC15] text-[#111827] font-extrabold text-xs py-2.5 border-2 border-[#111827] cursor-pointer disabled:opacity-50"
          >
            Join Match Arcade
          </button>
        </div>
      </section>
    </div>
  );
};
