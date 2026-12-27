const DB_NAME = 'hah_custom_music_db';
const STORE_NAME = 'tracks';
const TRACK_KEY = 'user_bg_track';
export const MAX_CUSTOM_MUSIC_BYTES = 15 * 1024 * 1024; // 15 MB

export interface CustomMusicRecord {
  name: string;
  mimeType: string;
  blob: Blob;
  updatedAtMs: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Browser tidak mendukung penyimpanan audio lokal (IndexedDB).'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Gagal membuka penyimpanan audio.'));
  });
}

export async function saveCustomMusicFile(file: File): Promise<{ name: string; size: number }> {
  const validMime =
    file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i.test(file.name);
  if (!validMime) {
    throw new Error('Format file harus berupa audio (MP3, WAV, OGG, M4A, AAC).');
  }
  if (file.size <= 0 || file.size > MAX_CUSTOM_MUSIC_BYTES) {
    throw new Error('Ukuran file audio maksimal 15 MB.');
  }

  const record: CustomMusicRecord = {
    name: file.name.slice(0, 80),
    mimeType: file.type || 'audio/mpeg',
    blob: file.slice(0, file.size, file.type || 'audio/mpeg'),
    updatedAtMs: Date.now(),
  };

  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record, TRACK_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Gagal menyimpan file audio.'));
  });
  db.close();
  return { name: record.name, size: file.size };
}

export async function loadCustomMusicRecord(): Promise<CustomMusicRecord | null> {
  try {
    const db = await openDb();
    const record = await new Promise<CustomMusicRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(TRACK_KEY);
      req.onsuccess = () => resolve((req.result as CustomMusicRecord) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return record;
  } catch {
    return null;
  }
}

export async function deleteCustomMusicFile(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(TRACK_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}
