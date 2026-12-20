import {
  addDoc,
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
  Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  AdminAbuseEvent,
  TournamentDoc,
  TournamentMatch,
  TournamentParticipant,
} from '../types/social';
import { advanceSingleEliminationWinner, generateTournamentMatches } from '../game/tournament';

// --- Admin Abuse Events ---
export function subscribeActiveAdminEvents(onUpdate: (events: AdminAbuseEvent[]) => void): Unsubscribe {
  const q = query(collection(db, 'admin_events'), orderBy('startTimeMs', 'desc'), limit(20));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminAbuseEvent, 'id'>) })));
    },
    () => onUpdate([])
  );
}

export async function saveAdminEvent(
  event: Omit<AdminAbuseEvent, 'id' | 'updatedAt' | 'createdAt'>,
  id?: string
): Promise<string> {
  const eventId = id || `evt_${Date.now()}`;
  const ref = doc(db, 'admin_events', eventId);
  await setDoc(
    ref,
    {
      ...event,
      updatedAt: serverTimestamp(),
      ...(id ? {} : { createdAt: serverTimestamp() }),
    },
    { merge: true }
  );
  await logAdminEventAction(id ? `UPDATE_EVENT:${event.status}` : 'CREATE_EVENT', event.title);
  return eventId;
}

export async function stopAdminEvent(eventId: string, title: string): Promise<void> {
  await updateDoc(doc(db, 'admin_events', eventId), {
    status: 'ended',
    endTimeMs: Date.now(),
    updatedAt: serverTimestamp(),
  });
  await logAdminEventAction('STOP_EVENT', title);
}

export async function deleteAdminEvent(eventId: string, title: string): Promise<void> {
  await deleteDoc(doc(db, 'admin_events', eventId));
  await logAdminEventAction('DELETE_EVENT', title);
}

export async function logAdminEventAction(action: string, target: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await addDoc(collection(db, 'admin_event_actions'), {
      actorUid: user.uid,
      actorEmail: user.email || 'event_admin',
      action: action.slice(0, 120),
      target: target.slice(0, 160),
      timestampIso: new Date().toISOString(),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit log
  }
}

export async function fetchAdminEventLogs(): Promise<
  Array<{ id: string; actorEmail: string; action: string; target: string; timestampIso: string }>
> {
  try {
    const q = query(collection(db, 'admin_event_actions'), orderBy('createdAt', 'desc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      actorEmail: String(d.data()?.actorEmail || ''),
      action: String(d.data()?.action || ''),
      target: String(d.data()?.target || ''),
      timestampIso: String(d.data()?.timestampIso || ''),
    }));
  } catch {
    return [];
  }
}

// --- Tournaments ---
export function subscribeTournaments(onUpdate: (items: TournamentDoc[]) => void): Unsubscribe {
  const q = query(collection(db, 'tournaments'), orderBy('startTimeMs', 'desc'), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TournamentDoc, 'id'>) })));
    },
    () => onUpdate([])
  );
}

export async function saveTournament(
  data: Omit<TournamentDoc, 'id' | 'updatedAt' | 'createdAt'>,
  id?: string
): Promise<string> {
  const targetId = id || `trn_${Date.now()}`;
  await setDoc(
    doc(db, 'tournaments', targetId),
    {
      ...data,
      updatedAt: serverTimestamp(),
      ...(id ? {} : { createdAt: serverTimestamp() }),
    },
    { merge: true }
  );
  return targetId;
}

export async function deleteTournament(tournamentId: string): Promise<void> {
  await deleteDoc(doc(db, 'tournaments', tournamentId));
}

export function subscribeTournamentParticipants(
  tournamentId: string,
  onUpdate: (list: TournamentParticipant[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'tournaments', tournamentId, 'participants'),
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as TournamentParticipant));
    },
    () => onUpdate([])
  );
}

export async function registerForTournament(
  tournament: TournamentDoc,
  player: { uid: string; displayName: string; avatarId: string }
): Promise<void> {
  const pRef = doc(db, 'tournaments', tournament.id, 'participants', player.uid);
  const existingSnap = await getDocs(collection(db, 'tournaments', tournament.id, 'participants'));
  if (existingSnap.size >= tournament.maxParticipants) {
    throw new Error('Kuota peserta turnamen sudah penuh.');
  }
  await setDoc(pRef, {
    uid: player.uid,
    displayName: player.displayName.slice(0, 32),
    avatarId: player.avatarId.slice(0, 24),
    score: 0,
    wins: 0,
    losses: 0,
    seed: existingSnap.size + 1,
    registeredAtMs: Date.now(),
  });
  await updateDoc(doc(db, 'tournaments', tournament.id), {
    participantCount: existingSnap.docs.some((d) => d.id === player.uid)
      ? existingSnap.size
      : existingSnap.size + 1,
    updatedAt: serverTimestamp(),
  }).catch(() => {});
}

export function subscribeTournamentMatches(
  tournamentId: string,
  onUpdate: (list: TournamentMatch[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'tournaments', tournamentId, 'matches'),
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as TournamentMatch)
        .sort((a, b) => a.round - b.round || a.matchNumber - b.matchNumber);
      onUpdate(list);
    },
    () => onUpdate([])
  );
}

export async function generateAndSaveBracket(
  tournament: TournamentDoc,
  participants: TournamentParticipant[]
): Promise<number> {
  const matches = generateTournamentMatches(participants, tournament.format, tournament.startTimeMs);
  await Promise.all(
    matches.map((m) => setDoc(doc(db, 'tournaments', tournament.id, 'matches', m.id), m))
  );
  await updateDoc(doc(db, 'tournaments', tournament.id), {
    status: 'ongoing',
    updatedAt: serverTimestamp(),
  });
  return matches.length;
}

export async function saveTournamentMatchResult(
  tournament: TournamentDoc,
  allMatches: TournamentMatch[],
  updatedMatch: TournamentMatch,
  participants: TournamentParticipant[]
): Promise<void> {
  await setDoc(doc(db, 'tournaments', tournament.id, 'matches', updatedMatch.id), updatedMatch);

  if (updatedMatch.winnerUid && tournament.format === 'single_elimination') {
    const winnerName =
      updatedMatch.winnerUid === updatedMatch.playerAUid
        ? updatedMatch.playerAName
        : updatedMatch.playerBName;
    const progressed = advanceSingleEliminationWinner(allMatches, updatedMatch, winnerName);
    await Promise.all(
      progressed
        .filter((m) => m.id !== updatedMatch.id)
        .map((m) => setDoc(doc(db, 'tournaments', tournament.id, 'matches', m.id), m))
    );
  }

  // Update participant standings
  const pA = participants.find((p) => p.uid === updatedMatch.playerAUid);
  const pB = participants.find((p) => p.uid === updatedMatch.playerBUid);
  if (pA) {
    await updateDoc(doc(db, 'tournaments', tournament.id, 'participants', pA.uid), {
      score: pA.score + updatedMatch.scoreA,
      wins: pA.wins + (updatedMatch.winnerUid === pA.uid ? 1 : 0),
      losses: pA.losses + (updatedMatch.winnerUid && updatedMatch.winnerUid !== pA.uid ? 1 : 0),
    }).catch(() => {});
  }
  if (pB) {
    await updateDoc(doc(db, 'tournaments', tournament.id, 'participants', pB.uid), {
      score: pB.score + updatedMatch.scoreB,
      wins: pB.wins + (updatedMatch.winnerUid === pB.uid ? 1 : 0),
      losses: pB.losses + (updatedMatch.winnerUid && updatedMatch.winnerUid !== pB.uid ? 1 : 0),
    }).catch(() => {});
  }
}
