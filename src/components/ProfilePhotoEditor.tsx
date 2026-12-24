import React, { useEffect, useRef, useState } from 'react';
import { Camera, Loader2, Trash2, Upload, X, ZoomIn } from 'lucide-react';
import {
  CropParams,
  loadImageElement,
  renderCroppedCompressedImage,
} from '../lib/imageUtils';
import {
  removeCustomAvatarFromStorage,
  saveLocalGuestAvatar,
  uploadCustomAvatarToStorage,
} from '../lib/avatarStorageService';

interface ProfilePhotoEditorProps {
  uid?: string | null;
  currentPhotoUrl: string | null;
  onUpdated: (nextUrl: string | null) => void;
}

export const ProfilePhotoEditor: React.FC<ProfilePhotoEditorProps> = ({
  uid,
  currentPhotoUrl,
  onUpdated,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [crop, setCrop] = useState<CropParams>({ zoom: 1, offsetX: 0, offsetY: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!loadedImg || !canvasRef.current) return;
    try {
      const { dataUrl } = renderCroppedCompressedImage(loadedImg, crop, 220, 175_000);
      const previewImg = new Image();
      previewImg.onload = () => {
        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx || !canvasRef.current) return;
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        ctx.drawImage(previewImg, 0, 0, canvasRef.current.width, canvasRef.current.height);
      };
      previewImg.src = dataUrl;
    } catch {
      // Ignore transient preview error
    }
  }, [loadedImg, crop]);

  const handleSelectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setStatus(null);
    try {
      const img = await loadImageElement(file);
      setLoadedImg(img);
      setCrop({ zoom: 1, offsetX: 0, offsetY: 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'File gambar tidak valid.');
    }
  };

  const handleUpload = async () => {
    if (!loadedImg) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const { dataUrl, mimeType, sizeBytes } = renderCroppedCompressedImage(
        loadedImg,
        crop,
        240,
        175_000
      );
      if (uid) {
        const meta = await uploadCustomAvatarToStorage(uid, dataUrl, mimeType, sizeBytes);
        setLoadedImg(null);
        onUpdated(meta.downloadUrl);
        setStatus(
          meta.storageMode === 'storage'
            ? `Foto profil tersimpan di cloud (${Math.round(meta.sizeBytes / 1024)} KB).`
            : `Foto profil tersimpan & tersinkron (${Math.round(sizeBytes / 1024)} KB terkompres otomatis).`
        );
      } else {
        saveLocalGuestAvatar(dataUrl);
        setLoadedImg(null);
        onUpdated(dataUrl);
        setStatus(`Avatar galeri tersimpan di perangkat ini (${Math.round(sizeBytes / 1024)} KB). Login Google agar sinkron ke semua perangkat.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah foto profil.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      if (uid) {
        await removeCustomAvatarFromStorage(uid);
      } else {
        saveLocalGuestAvatar(null);
      }
      onUpdated(null);
      setStatus('Foto profil dihapus.');
    } catch {
      setError('Gagal menghapus foto profil.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-display font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
            <Camera className="w-4 h-4 text-[#2563EB]" /> Upload Avatar dari Galeri
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Pilih JPG/PNG/WebP maks. 5 MB. Crop persegi & kompres otomatis.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleSelectFile}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer hover:opacity-90 disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" /> {currentPhotoUrl ? 'Ganti Foto' : 'Pilih dari Galeri'}
          </button>
          {currentPhotoUrl && !loadedImg && (
            <button
              type="button"
              disabled={busy}
              onClick={handleDelete}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-900 text-xs font-bold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Hapus
            </button>
          )}
        </div>
      </div>

      {loadedImg && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <canvas
              ref={canvasRef}
              width={160}
              height={160}
              className="w-40 h-40 rounded-2xl border-2 border-slate-900 dark:border-slate-600 bg-slate-900 shrink-0"
            />
            <div className="flex-1 w-full space-y-2.5 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <ZoomIn className="w-3.5 h-3.5" /> Zoom ({crop.zoom.toFixed(1)}x)
                </span>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={crop.zoom}
                  onChange={(e) => setCrop((c) => ({ ...c, zoom: Number(e.target.value) }))}
                  className="w-full accent-[#2563EB]"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Geser Kiri / Kanan</span>
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={crop.offsetX}
                  onChange={(e) => setCrop((c) => ({ ...c, offsetX: Number(e.target.value) }))}
                  className="w-full accent-[#2563EB]"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Geser Atas / Bawah</span>
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={crop.offsetY}
                  onChange={(e) => setCrop((c) => ({ ...c, offsetY: Number(e.target.value) }))}
                  className="w-full accent-[#2563EB]"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setLoadedImg(null)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Batal
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleUpload}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              Simpan Foto
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{error}</p>}
      {status && <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{status}</p>}
    </div>
  );
};
