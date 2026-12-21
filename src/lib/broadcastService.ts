import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { BroadcastSession } from '../types/social';

export async function publishBroadcastSession(session: BroadcastSession): Promise<void> {
  const sanitized = Object.fromEntries(
    Object.entries(session).filter(([, value]) => value !== undefined)
  );
  await setDoc(
    doc(db, 'broadcast_sessions', session.roomId),
    {
      ...sanitized,
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function endBroadcastSession(roomId: string): Promise<void> {
  await setDoc(
    doc(db, 'broadcast_sessions', roomId),
    {
      active: false,
      status: 'finished',
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function subscribeBroadcastSession(
  roomId: string,
  onUpdate: (session: BroadcastSession | null) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'broadcast_sessions', roomId),
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      onUpdate(snap.data() as BroadcastSession);
    },
    () => onUpdate(null)
  );
}

export function subscribeBroadcastViewerCount(
  roomId: string,
  onCount: (count: number) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'broadcast_sessions', roomId, 'viewers'),
    (snap) => {
      const cutoff = Date.now() - 45_000;
      const liveCount = snap.docs.filter((d) => Number(d.data()?.lastSeenMs || 0) >= cutoff).length;
      onCount(liveCount);
    },
    () => onCount(0)
  );
}

export async function sendSpectatorHeartbeat(roomId: string, viewerId: string): Promise<void> {
  try {
    await setDoc(doc(db, 'broadcast_sessions', roomId, 'viewers', viewerId), {
      viewerId,
      lastSeenMs: Date.now(),
    });
  } catch {
    // Non-critical heartbeat
  }
}

export async function removeSpectatorHeartbeat(roomId: string, viewerId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'broadcast_sessions', roomId, 'viewers', viewerId));
  } catch {
    // Ignore cleanup errors
  }
}

export async function fetchActiveBroadcastsAdmin(): Promise<BroadcastSession[]> {
  try {
    const snap = await getDocs(query(collection(db, 'broadcast_sessions'), limit(50)));
    return snap.docs.map((d) => d.data() as BroadcastSession);
  } catch {
    return [];
  }
}

export function buildBroadcastUrl(roomId: string): string {
  const origin = window.location.origin;
  return `${origin}/watch/${encodeURIComponent(roomId.toUpperCase())}`;
}
