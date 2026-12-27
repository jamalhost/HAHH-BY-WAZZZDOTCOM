import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';

export interface SquadDoc {
  id: string;
  code: string;
  name: string;
  description: string;
  ownerUid: string;
  ownerName: string;
  memberCount: number;
  totalScore: number;
  isPublic: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SquadMemberDoc {
  uid: string;
  displayName: string;
  avatarId: string;
  role: 'owner' | 'member';
  contributedScore: number;
  joinedAtMs: number;
}

export interface SquadMessageDoc {
  id: string;
  senderUid: string;
  senderName: string;
  senderAvatar: string;
  text: string;
  createdAtMs: number;
}

function generateSquadCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function fetchPublicSquads(): Promise<SquadDoc[]> {
  try {
    const q = query(
      collection(db, 'squads'),
      where('isPublic', '==', true),
      orderBy('totalScore', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SquadDoc, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchSquadById(squadId: string): Promise<SquadDoc | null> {
  const clean = squadId.trim().toUpperCase();
  if (!clean) return null;
  try {
    const snap = await getDoc(doc(db, 'squads', clean));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<SquadDoc, 'id'>) };
  } catch {
    return null;
  }
}

export async function createSquad(params: {
  name: string;
  description: string;
  ownerUid: string;
  ownerName: string;
  ownerAvatar: string;
  isPublic: boolean;
}): Promise<SquadDoc> {
  const code = generateSquadCode();
  const now = Date.now();
  const payload = {
    code,
    name: params.name.trim().slice(0, 40),
    description: params.description.trim().slice(0, 160),
    ownerUid: params.ownerUid,
    ownerName: params.ownerName.trim().slice(0, 32) || 'Ketua Squad',
    memberCount: 1,
    totalScore: 0,
    isPublic: params.isPublic,
    createdAtMs: now,
    updatedAtMs: now,
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'squads', code), payload);
  await setDoc(doc(db, 'squads', code, 'members', params.ownerUid), {
    uid: params.ownerUid,
    displayName: params.ownerName.trim().slice(0, 32) || 'Ketua Squad',
    avatarId: params.ownerAvatar.slice(0, 24) || 'petir',
    role: 'owner',
    contributedScore: 0,
    joinedAtMs: now,
  });

  return {
    id: code,
    code,
    name: payload.name,
    description: payload.description,
    ownerUid: payload.ownerUid,
    ownerName: payload.ownerName,
    memberCount: 1,
    totalScore: 0,
    isPublic: payload.isPublic,
    createdAtMs: now,
    updatedAtMs: now,
  };
}

export async function joinSquadByCode(params: {
  code: string;
  uid: string;
  displayName: string;
  avatarId: string;
}): Promise<SquadDoc> {
  const cleanCode = params.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (cleanCode.length !== 6) throw new Error('Kode squad harus 6 karakter.');

  const squadRef = doc(db, 'squads', cleanCode);
  const snap = await getDoc(squadRef);
  if (!snap.exists()) throw new Error('Squad tidak ditemukan.');
  const squad = { id: snap.id, ...(snap.data() as Omit<SquadDoc, 'id'>) };

  const memberRef = doc(db, 'squads', cleanCode, 'members', params.uid);
  const memSnap = await getDoc(memberRef);
  if (!memSnap.exists()) {
    await setDoc(memberRef, {
      uid: params.uid,
      displayName: params.displayName.trim().slice(0, 32) || 'Anggota',
      avatarId: params.avatarId.slice(0, 24) || 'petir',
      role: 'member',
      contributedScore: 0,
      joinedAtMs: Date.now(),
    });
    await updateDoc(squadRef, {
      memberCount: increment(1),
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  }
  return squad;
}

export async function leaveSquad(squadId: string, uid: string): Promise<void> {
  const clean = squadId.trim().toUpperCase();
  if (!clean || !uid) return;
  await deleteDoc(doc(db, 'squads', clean, 'members', uid)).catch(() => {});
  await updateDoc(doc(db, 'squads', clean), {
    memberCount: increment(-1),
    updatedAtMs: Date.now(),
    updatedAt: serverTimestamp(),
  }).catch(() => {});
}

export async function fetchSquadMembers(squadId: string): Promise<SquadMemberDoc[]> {
  try {
    const q = query(
      collection(db, 'squads', squadId, 'members'),
      orderBy('contributedScore', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SquadMemberDoc);
  } catch {
    return [];
  }
}

export function subscribeSquadMessages(
  squadId: string,
  cb: (messages: SquadMessageDoc[]) => void
): () => void {
  const q = query(
    collection(db, 'squads', squadId, 'messages'),
    orderBy('createdAtMs', 'asc'),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SquadMessageDoc, 'id'>) })));
    },
    () => cb([])
  );
}

export async function sendSquadMessage(params: {
  squadId: string;
  senderUid: string;
  senderName: string;
  senderAvatar: string;
  text: string;
}): Promise<void> {
  const cleanText = params.text.trim().slice(0, 300);
  if (!cleanText) return;
  await addDoc(collection(db, 'squads', params.squadId, 'messages'), {
    senderUid: params.senderUid,
    senderName: params.senderName.trim().slice(0, 32) || 'Anggota',
    senderAvatar: params.senderAvatar.slice(0, 24) || 'petir',
    text: cleanText,
    createdAtMs: Date.now(),
  });
}

export async function contributeSquadScore(squadId: string, uid: string, delta: number): Promise<void> {
  const safeDelta = Math.max(0, Math.min(5000, Math.floor(delta)));
  if (!squadId || !uid || safeDelta <= 0) return;
  try {
    await updateDoc(doc(db, 'squads', squadId, 'members', uid), {
      contributedScore: increment(safeDelta),
    });
    await updateDoc(doc(db, 'squads', squadId), {
      totalScore: increment(safeDelta),
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // non-fatal
  }
}
