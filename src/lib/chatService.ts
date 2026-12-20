import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  AdminRole,
  ChatReportDoc,
  GlobalChatChannel,
  GlobalChatMessage,
  ModerationActionLog,
  PrivateConversation,
  PrivateMessage,
  RoomChatMessage,
  WordFilterEntry,
} from '../types/social';
import { buildConversationId } from '../game/socialValidation';

// --- Word Filters & Moderation ---
export async function fetchWordFilters(): Promise<WordFilterEntry[]> {
  try {
    const snap = await getDocs(query(collection(db, 'word_filters'), limit(200)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WordFilterEntry, 'id'>) }));
  } catch {
    return [];
  }
}

export async function upsertWordFilter(entry: Omit<WordFilterEntry, 'id' | 'updatedBy' | 'updatedAt'>, id?: string): Promise<void> {
  const actorUid = auth.currentUser?.uid || '';
  const targetId = id || entry.word.toLowerCase().replace(/[^a-z0-9_]/g, '_') || `wf_${Date.now()}`;
  await setDoc(doc(db, 'word_filters', targetId), {
    word: entry.word.trim().toLowerCase().slice(0, 60),
    severity: entry.severity,
    category: entry.category,
    active: entry.active,
    updatedBy: actorUid,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteWordFilter(id: string): Promise<void> {
  await deleteDoc(doc(db, 'word_filters', id));
}

export async function submitChatReport(
  payload: Omit<ChatReportDoc, 'id' | 'reporterUid' | 'status' | 'moderatorNote' | 'createdAtMs' | 'createdAt'>
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Harus login untuk mengirim laporan.');
  await addDoc(collection(db, 'chat_reports'), {
    ...payload,
    details: payload.details.slice(0, 400),
    reporterUid: uid,
    status: 'open',
    moderatorNote: '',
    createdAtMs: Date.now(),
    createdAt: serverTimestamp(),
  });
}

export async function fetchChatReportsAdmin(): Promise<ChatReportDoc[]> {
  try {
    const q = query(collection(db, 'chat_reports'), orderBy('createdAtMs', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatReportDoc, 'id'>) }));
  } catch {
    return [];
  }
}

export async function resolveChatReport(
  reportId: string,
  status: 'open' | 'resolved' | 'dismissed',
  moderatorNote: string
): Promise<void> {
  await updateDoc(doc(db, 'chat_reports', reportId), {
    status,
    moderatorNote: moderatorNote.slice(0, 240),
  });
}

export async function logModerationAction(action: string, targetSummary: string, targetUid?: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await addDoc(collection(db, 'moderation_actions'), {
      actorUid: user.uid,
      actorEmail: user.email || 'moderator',
      action: action.slice(0, 120),
      targetUid: targetUid || '',
      targetSummary: targetSummary.slice(0, 160),
      timestampIso: new Date().toISOString(),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit write
  }
}

export async function fetchModerationLogsAdmin(): Promise<ModerationActionLog[]> {
  try {
    const q = query(collection(db, 'moderation_actions'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ModerationActionLog, 'id'>) }));
  } catch {
    return [];
  }
}

// --- Global Chat ---
export function subscribeGlobalMessages(
  channel: GlobalChatChannel,
  pageSize: number,
  onUpdate: (messages: GlobalChatMessage[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'global_messages'),
    where('channel', '==', channel),
    limit(Math.max(pageSize, 60))
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<GlobalChatMessage, 'id'>) }))
        .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0))
        .slice(-pageSize);
      onUpdate(items);
    },
    () => onUpdate([])
  );
}

export async function sendGlobalMessage(payload: {
  channel: GlobalChatChannel;
  senderName: string;
  senderAvatar: string;
  senderRole?: AdminRole;
  text: string;
  replyToId?: string;
  replyPreview?: string;
  roomInviteCode?: string;
  censored: boolean;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Masuk dulu untuk mengirim pesan.');
  await addDoc(collection(db, 'global_messages'), {
    channel: payload.channel,
    senderUid: uid,
    senderName: payload.senderName.slice(0, 32),
    senderAvatar: payload.senderAvatar.slice(0, 24),
    senderRole: payload.senderRole || 'user',
    text: payload.text.slice(0, 400),
    replyToId: payload.replyToId || '',
    replyPreview: (payload.replyPreview || '').slice(0, 80),
    roomInviteCode: payload.roomInviteCode || '',
    censored: payload.censored,
    createdAtMs: Date.now(),
    createdAt: serverTimestamp(),
  });
}

export async function deleteGlobalMessage(msgId: string): Promise<void> {
  await deleteDoc(doc(db, 'global_messages', msgId));
}

// --- Room Chat ---
export function subscribeRoomMessages(
  roomCode: string,
  onUpdate: (messages: RoomChatMessage[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'room_messages', roomCode, 'messages'),
    orderBy('createdAtMs', 'desc'),
    limit(80)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<RoomChatMessage, 'id'>) }))
        .reverse();
      onUpdate(list);
    },
    () => onUpdate([])
  );
}

export async function sendRoomMessage(
  roomCode: string,
  payload: {
    senderName: string;
    senderAvatar: string;
    text: string;
    isAnnouncement?: boolean;
    isSystem?: boolean;
    replyToId?: string;
    replyPreview?: string;
    censored?: boolean;
  }
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  await addDoc(collection(db, 'room_messages', roomCode, 'messages'), {
    senderUid: uid,
    senderName: payload.senderName.slice(0, 32),
    senderAvatar: payload.senderAvatar.slice(0, 24),
    text: payload.text.slice(0, 300),
    isAnnouncement: Boolean(payload.isAnnouncement),
    isSystem: Boolean(payload.isSystem),
    replyToId: payload.replyToId || '',
    replyPreview: (payload.replyPreview || '').slice(0, 80),
    reactions: {},
    censored: Boolean(payload.censored),
    createdAtMs: Date.now(),
    createdAt: serverTimestamp(),
  });
}

export async function toggleRoomReaction(
  roomCode: string,
  msgId: string,
  emoji: string,
  currentReactions: Record<string, string[]>
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const list = [...(currentReactions[emoji] || [])];
  const idx = list.indexOf(uid);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(uid);

  const next = { ...currentReactions, [emoji]: list };
  if (list.length === 0) delete next[emoji];
  await updateDoc(doc(db, 'room_messages', roomCode, 'messages', msgId), {
    reactions: next,
  });
}

export async function deleteRoomMessage(roomCode: string, msgId: string): Promise<void> {
  await deleteDoc(doc(db, 'room_messages', roomCode, 'messages', msgId));
}

// --- Private Messages (Strictly Participant-Only) ---
export function subscribeMyConversations(
  myUid: string,
  onUpdate: (convs: PrivateConversation[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'private_conversations'),
    where('participantUids', 'array-contains', myUid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<PrivateConversation, 'id'>) }))
        .sort((a, b) => (b.lastMessageAtMs || 0) - (a.lastMessageAtMs || 0));
      onUpdate(list);
    },
    () => onUpdate([])
  );
}

export async function ensurePrivateConversation(
  myUid: string,
  myName: string,
  myAvatar: string,
  otherUid: string,
  otherName: string,
  otherAvatar: string
): Promise<string> {
  const convId = buildConversationId(myUid, otherUid);
  const ref = doc(db, 'private_conversations', convId);
  await setDoc(
    ref,
    {
      participantUids: [myUid, otherUid].sort(),
      participantNames: { [myUid]: myName.slice(0, 32), [otherUid]: otherName.slice(0, 32) },
      participantAvatars: { [myUid]: myAvatar.slice(0, 24), [otherUid]: otherAvatar.slice(0, 24) },
      lastMessagePreview: '',
      lastSenderUid: myUid,
      lastMessageAtMs: Date.now(),
      unreadBy: { [myUid]: 0, [otherUid]: 0 },
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  return convId;
}

export function subscribePrivateMessages(
  convId: string,
  pageSize: number,
  onUpdate: (messages: PrivateMessage[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'private_conversations', convId, 'messages'),
    orderBy('createdAtMs', 'desc'),
    limit(pageSize)
  );
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(
        snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<PrivateMessage, 'id'>) }))
          .reverse()
      );
    },
    () => onUpdate([])
  );
}

export async function sendPrivateMessage(
  convId: string,
  otherUid: string,
  payload: {
    text: string;
    photoDataUrl?: string;
    replyToId?: string;
    replyPreview?: string;
  },
  currentOtherUnread: number
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Masuk dulu untuk mengirim pesan pribadi.');
  const now = Date.now();
  await addDoc(collection(db, 'private_conversations', convId, 'messages'), {
    senderUid: uid,
    text: payload.text.slice(0, 400),
    photoDataUrl: payload.photoDataUrl || '',
    replyToId: payload.replyToId || '',
    replyPreview: (payload.replyPreview || '').slice(0, 80),
    deletedFor: [],
    readBy: [uid],
    createdAtMs: now,
    createdAt: serverTimestamp(),
  });
  const preview = payload.photoDataUrl
    ? payload.text
      ? `📷 ${payload.text}`
      : '📷 Mengirim foto'
    : payload.text;
  await updateDoc(doc(db, 'private_conversations', convId), {
    lastMessagePreview: preview.slice(0, 140),
    lastSenderUid: uid,
    lastMessageAtMs: now,
    [`unreadBy.${otherUid}`]: (currentOtherUnread || 0) + 1,
    updatedAt: serverTimestamp(),
  });
}

export async function markConversationRead(convId: string, myUid: string, messages: PrivateMessage[]): Promise<void> {
  try {
    await updateDoc(doc(db, 'private_conversations', convId), {
      [`unreadBy.${myUid}`]: 0,
      updatedAt: serverTimestamp(),
    });
    const unreadMsgs = messages.filter((m) => m.senderUid !== myUid && !m.readBy?.includes(myUid)).slice(-15);
    await Promise.allSettled(
      unreadMsgs.map((m) =>
        updateDoc(doc(db, 'private_conversations', convId, 'messages', m.id), {
          readBy: arrayUnion(myUid),
        })
      )
    );
  } catch {
    // Silent read receipt failure
  }
}

export async function editPrivateMessage(convId: string, msgId: string, newText: string): Promise<void> {
  await updateDoc(doc(db, 'private_conversations', convId, 'messages', msgId), {
    text: newText.slice(0, 400),
    editedAtMs: Date.now(),
  });
}

export async function hidePrivateMessageForSelf(convId: string, msgId: string, myUid: string): Promise<void> {
  await updateDoc(doc(db, 'private_conversations', convId, 'messages', msgId), {
    deletedFor: arrayUnion(myUid),
  });
}
