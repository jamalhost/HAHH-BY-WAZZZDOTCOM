import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import {
  CustomPlaylist,
  loadLocalPlaylists,
  sanitizePlaylistCode,
  saveLocalPlaylists,
} from '../game/featuresStore';

export async function savePlaylistToCloud(playlist: CustomPlaylist): Promise<CustomPlaylist> {
  const code = sanitizePlaylistCode(playlist.code);
  const normalized: CustomPlaylist = {
    ...playlist,
    code,
    title: playlist.title.trim().slice(0, 60),
    description: (playlist.description || '').trim().slice(0, 140),
    authorName: (playlist.authorName || 'Pemain').trim().slice(0, 32),
    questions: playlist.questions.slice(0, 20),
    updatedAtMs: Date.now(),
  };

  // Save locally first so it works offline & immediately in pickers
  const local = loadLocalPlaylists().filter((p) => p.code !== code);
  saveLocalPlaylists([normalized, ...local]);

  if (normalized.authorUid) {
    try {
      await setDoc(doc(db, 'custom_playlists', code), {
        code: normalized.code,
        title: normalized.title,
        description: normalized.description,
        category: normalized.category,
        difficulty: normalized.difficulty,
        authorUid: normalized.authorUid,
        authorName: normalized.authorName,
        questions: normalized.questions,
        createdAtMs: normalized.createdAtMs,
        updatedAtMs: normalized.updatedAtMs,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-fatal fallback: remains saved locally
    }
  }

  return normalized;
}

export async function fetchPlaylistByCode(rawCode: string): Promise<CustomPlaylist | null> {
  const code = sanitizePlaylistCode(rawCode);
  if (code.length < 4) return null;

  const localMatch = loadLocalPlaylists().find((p) => p.code === code);
  try {
    const snap = await getDoc(doc(db, 'custom_playlists', code));
    if (snap.exists()) {
      const data = snap.data() as CustomPlaylist;
      if (data && Array.isArray(data.questions) && data.questions.length >= 2) {
        const merged: CustomPlaylist = {
          code: data.code || code,
          title: data.title || 'Playlist Kustom',
          description: data.description || '',
          category: data.category || 'umum',
          difficulty: data.difficulty || 'sedang',
          authorUid: data.authorUid,
          authorName: data.authorName || 'Pemain',
          questions: data.questions,
          createdAtMs: typeof data.createdAtMs === 'number' ? data.createdAtMs : Date.now(),
          updatedAtMs: typeof data.updatedAtMs === 'number' ? data.updatedAtMs : Date.now(),
        };
        const rest = loadLocalPlaylists().filter((p) => p.code !== merged.code);
        saveLocalPlaylists([merged, ...rest]);
        return merged;
      }
    }
  } catch {
    // Offline fallback to local storage
  }

  return localMatch || null;
}

export async function deletePlaylistEverywhere(codeRaw: string, isOwnerOrAdmin: boolean): Promise<void> {
  const code = sanitizePlaylistCode(codeRaw);
  saveLocalPlaylists(loadLocalPlaylists().filter((p) => p.code !== code));
  if (isOwnerOrAdmin) {
    try {
      await deleteDoc(doc(db, 'custom_playlists', code));
    } catch {
      // Ignore if local-only or permission denied
    }
  }
}
