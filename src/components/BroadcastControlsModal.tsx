import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Cast, Check, Copy, ExternalLink, Eye, Maximize2, Tv, X } from 'lucide-react';
import { BroadcastSession } from '../types/social';
import { buildBroadcastUrl, endBroadcastSession, publishBroadcastSession } from '../lib/broadcastService';

interface BroadcastControlsModalProps {
  open: boolean;
  onClose: () => void;
  session: BroadcastSession;
  onOpenWatchView: (roomId: string) => void;
  onConfigSaved?: (cfg: {
    title: string;
    isPublic: boolean;
    showQuestion: boolean;
    showAnswers: boolean;
    showChat: boolean;
    showLeaderboard: boolean;
    active: boolean;
  }) => void;
}

export const BroadcastControlsModal: React.FC<BroadcastControlsModalProps> = ({
  open,
  onClose,
  session,
  onOpenWatchView,
  onConfigSaved,
}) => {
  const [config, setConfig] = useState({
    title: session.title,
    isPublic: session.isPublic,
    showQuestion: session.showQuestion,
    showAnswers: session.showAnswers,
    showChat: session.showChat,
    showLeaderboard: session.showLeaderboard,
  });
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (!open) return null;

  const url = buildBroadcastUrl(session.roomId);

  const handleSave = async (activate = true) => {
    setSaving(true);
    setNotice(null);
    try {
      await publishBroadcastSession({
        ...session,
        ...config,
        active: activate,
      });
      onConfigSaved?.({ ...config, active: activate });
      setNotice(activate ? 'HAH?! TV Mode aktif — TV cukup masukkan kode room tanpa login!' : 'Pengaturan siaran disimpan.');
    } catch {
      setNotice('Gagal menyimpan status siaran. Pastikan kamu sudah login sebagai host.');
    } finally {
      setSaving(false);
    }
  };

  const handleStop = async () => {
    setSaving(true);
    await endBroadcastSession(session.roomId).catch(() => {});
    onConfigSaved?.({ ...config, active: false });
    setNotice('Broadcast telah dihentikan.');
    setSaving(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotice(url);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="HAH?! TV Mode Broadcast"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 p-5 sm:p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-[#111827] text-[#FACC15] inline-flex items-center justify-center">
              <Tv className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
                HAH?! TV Mode & Spectator
              </h2>
              <p className="text-xs text-slate-500">
                Room #{session.roomId} · Penonton hanya bisa melihat (read-only)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* QR & Connection */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 flex flex-col items-center text-center space-y-3">
            <div className="p-3 rounded-2xl bg-white border-2 border-slate-900 shadow-sm">
              <QRCodeSVG value={url} size={156} level="M" includeMargin={false} />
            </div>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Scan QR atau buka <strong>/watch</strong> lalu masukkan kode <strong>{session.roomId}</strong> — <strong>TV tidak perlu login!</strong>
            </p>
            <div className="flex items-center gap-2 w-full">
              <button
                type="button"
                onClick={handleCopy}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs font-bold cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Disalin!' : 'Copy Link'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWatchView(session.roomId);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Buka TV View
              </button>
            </div>
            <p className="text-[10px] text-slate-400 flex items-center gap-1">
              <Cast className="w-3 h-3" /> Gunakan browser TV atau fitur Cast bawaan browser bila perangkat mendukung.
            </p>
          </div>

          {/* Host Controls & Preview */}
          <div className="space-y-3">
            <label className="block space-y-1 text-xs font-bold">
              <span className="text-slate-600 dark:text-slate-300">Judul Siaran</span>
              <input
                type="text"
                value={config.title}
                maxLength={80}
                onChange={(e) => setConfig((c) => ({ ...c, title: e.target.value }))}
                className="w-full rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold"
              />
            </label>

            <div className="space-y-2 text-xs">
              <p className="font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                <Eye className="w-3.5 h-3.5" /> Izin Tampilan Penonton
              </p>
              {[
                { key: 'isPublic', label: 'Publik (siapa saja dengan link bisa menonton)' },
                { key: 'showQuestion', label: 'Tampilkan teks pertanyaan di layar TV' },
                { key: 'showAnswers', label: 'Tampilkan pilihan jawaban A–D' },
                { key: 'showLeaderboard', label: 'Tampilkan scoreboard & peringkat live' },
                { key: 'showChat', label: 'Tampilkan feed chat room' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2 cursor-pointer"
                >
                  <span className="text-slate-700 dark:text-slate-200 font-medium">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(config[item.key as keyof typeof config])}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, [item.key]: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#2563EB]"
                  />
                </label>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(true)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                <Maximize2 className="w-3.5 h-3.5" /> Aktifkan / Update TV
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleStop}
                className="px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold cursor-pointer"
              >
                Hentikan
              </button>
            </div>
            {notice && <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{notice}</p>}
          </div>
        </div>
      </div>
    </div>
  );
};
