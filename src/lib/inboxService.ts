import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import type { InboxCategory, InboxInviteKind, InboxItemDoc, InboxPriority } from '../game/ecosystemLogic';

export interface InboxPreferencesDoc {
  uid: string;
  allowNotifications: boolean;
  allowAdminMessages: boolean;
  allowInvites: boolean;
  allowChat: boolean;
  browserPushEnabled: boolean;
  updatedAtMs: number;
}

export const DEFAULT_INBOX_PREFS: Omit<InboxPreferencesDoc, 'uid' | 'updatedAtMs'> = {
  allowNotifications: true,
  allowAdminMessages: true,
  allowInvites: true,
  allowChat: true,
  browserPushEnabled: false,
};

export function subscribeMyInboxItems(
  myUid: string,
  onUpdate: (items: InboxItemDoc[]) => void
): Unsubscribe {
  if (!myUid) {
    onUpdate([]);
    return () => {};
  }

  let personalItems: InboxItemDoc[] = [];
  let globalItems: InboxItemDoc[] = [];
  const emit = () => {
    const merged = new Map<string, InboxItemDoc>();
    for (const i of [...globalItems, ...personalItems]) merged.set(i.id, i);
    onUpdate(Array.from(merged.values()).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)));
  };

  const qPersonal = query(
    collection(db, 'inbox_items'),
    where('recipientUid', '==', myUid),
    limit(60)
  );
  const qGlobal = query(
    collection(db, 'inbox_items'),
    where('recipientUid', '==', 'ALL'),
    limit(40)
  );

  const u1 = onSnapshot(
    qPersonal,
    (snap) => {
      personalItems = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InboxItemDoc, 'id'>) }));
      emit();
    },
    () => {
      personalItems = [];
      emit();
    }
  );
  const u2 = onSnapshot(
    qGlobal,
    (snap) => {
      globalItems = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InboxItemDoc, 'id'>) }));
      emit();
    },
    () => {
      globalItems = [];
      emit();
    }
  );

  return () => {
    u1();
    u2();
  };
}

export async function markInboxItemRead(itemId: string, uid: string): Promise<void> {
  if (!itemId || !uid) return;
  await updateDoc(doc(db, 'inbox_items', itemId), {
    readByUids: arrayUnion(uid),
  }).catch(() => {});
}

export async function markAllInboxItemsRead(items: InboxItemDoc[], uid: string): Promise<void> {
  const unread = items.filter((i) => !i.readByUids?.includes(uid)).slice(0, 30);
  await Promise.allSettled(unread.map((i) => markInboxItemRead(i.id, uid)));
}

export async function archiveInboxItem(itemId: string, uid: string): Promise<void> {
  await updateDoc(doc(db, 'inbox_items', itemId), {
    archivedByUids: arrayUnion(uid),
    readByUids: arrayUnion(uid),
  });
}

export async function deleteInboxItemForMe(itemId: string, uid: string): Promise<void> {
  await updateDoc(doc(db, 'inbox_items', itemId), {
    deletedByUids: arrayUnion(uid),
  });
}

export async function respondToInboxInvite(
  itemId: string,
  uid: string,
  response: 'accept' | 'decline'
): Promise<void> {
  await updateDoc(doc(db, 'inbox_items', itemId), {
    readByUids: arrayUnion(uid),
    ...(response === 'accept'
      ? { acceptedByUids: arrayUnion(uid) }
      : { declinedByUids: arrayUnion(uid) }),
  });
}

export async function sendGameInviteInbox(input: {
  recipientUid: string;
  senderName: string;
  inviteKind: InboxInviteKind;
  title: string;
  body: string;
  targetCode: string;
  targetRoute: string;
  ttlMinutes?: number;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Masuk dulu untuk mengirim undangan.');
  const now = Date.now();
  const ref = await addDoc(collection(db, 'inbox_items'), {
    recipientUid: input.recipientUid,
    category: 'invite' as InboxCategory,
    title: input.title.trim().slice(0, 100),
    body: input.body.trim().slice(0, 300),
    senderUid: uid,
    senderName: input.senderName.trim().slice(0, 32) || 'Pemain HAH?!',
    senderOfficial: false,
    priority: 'normal' as InboxPriority,
    inviteKind: input.inviteKind,
    targetCode: input.targetCode.trim().slice(0, 24),
    targetRoute: input.targetRoute.trim().slice(0, 120),
    expiresAtMs: now + (input.ttlMinutes ?? 60) * 60_000,
    readByUids: [],
    deletedByUids: [],
    archivedByUids: [],
    acceptedByUids: [],
    declinedByUids: [],
    createdAtMs: now,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function sendAdminInboxMessage(input: {
  recipientUid: string; // 'ALL' or target uid
  title: string;
  body: string;
  priority: InboxPriority;
  senderName?: string;
  attachmentUrl?: string;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Akses admin diperlukan.');
  const now = Date.now();
  const safeAttachment =
    input.attachmentUrl && /^https:\/\//i.test(input.attachmentUrl.trim())
      ? input.attachmentUrl.trim().slice(0, 300)
      : '';
  const ref = await addDoc(collection(db, 'inbox_items'), {
    recipientUid: input.recipientUid.trim() || 'ALL',
    category: 'admin_message' as InboxCategory,
    title: input.title.trim().slice(0, 120),
    body: input.body.trim().slice(0, 600),
    senderUid: uid,
    senderName: (input.senderName || 'Tim Resmi HAH?!').slice(0, 32),
    senderOfficial: true,
    priority: input.priority,
    attachmentUrl: safeAttachment,
    readByUids: [],
    deletedByUids: [],
    archivedByUids: [],
    createdAtMs: now,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function fetchSentAdminMessages(): Promise<InboxItemDoc[]> {
  try {
    const q = query(
      collection(db, 'inbox_items'),
      where('category', '==', 'admin_message'),
      orderBy('createdAtMs', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InboxItemDoc, 'id'>) }));
  } catch {
    const qFallback = query(collection(db, 'inbox_items'), limit(50));
    const snap = await getDocs(qFallback);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<InboxItemDoc, 'id'>) }))
      .filter((i) => i.category === 'admin_message')
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  }
}

export async function fetchInboxPreferences(uid: string): Promise<InboxPreferencesDoc> {
  try {
    const snap = await getDoc(doc(db, 'inbox_preferences', uid));
    if (snap.exists()) return snap.data() as InboxPreferencesDoc;
  } catch {
    // fallback default
  }
  return { uid, ...DEFAULT_INBOX_PREFS, updatedAtMs: 0 };
}

export async function saveInboxPreferences(prefs: InboxPreferencesDoc): Promise<void> {
  await setDoc(
    doc(db, 'inbox_preferences', prefs.uid),
    {
      ...prefs,
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}
