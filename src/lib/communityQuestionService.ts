import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { CategoryId, Difficulty } from '../types';
import { CommunityQuestionDraft } from '../game/upgradeStore';

export type CommunityQuestionStatus = 'pending' | 'approved' | 'rejected';

export interface CommunityQuestionDoc extends CommunityQuestionDraft {
  id: string;
  authorUid: string;
  authorName: string;
  status: CommunityQuestionStatus;
  moderatorNote: string;
  createdAtMs: number;
  reviewedAtMs?: number;
}

export async function submitCommunityQuestion(params: {
  draft: CommunityQuestionDraft;
  authorUid: string;
  authorName: string;
}): Promise<string> {
  const ref = await addDoc(collection(db, 'community_questions'), {
    question: params.draft.question.trim().slice(0, 320),
    options: params.draft.options.map((o) => o.trim().slice(0, 140)),
    correctIndex: params.draft.correctIndex,
    explanation: params.draft.explanation.trim().slice(0, 360),
    category: params.draft.category,
    difficulty: params.draft.difficulty,
    formula: (params.draft.formula || '').trim().slice(0, 140),
    authorUid: params.authorUid,
    authorName: params.authorName.trim().slice(0, 32) || 'Kontributor',
    status: 'pending',
    moderatorNote: '',
    createdAtMs: Date.now(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function fetchMyCommunityQuestions(authorUid: string): Promise<CommunityQuestionDoc[]> {
  try {
    const q = query(
      collection(db, 'community_questions'),
      where('authorUid', '==', authorUid),
      orderBy('createdAtMs', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityQuestionDoc, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchCommunityQuestionsAdmin(
  statusFilter: CommunityQuestionStatus | 'all' = 'pending'
): Promise<CommunityQuestionDoc[]> {
  try {
    const col = collection(db, 'community_questions');
    const q =
      statusFilter === 'all'
        ? query(col, orderBy('createdAtMs', 'desc'), limit(50))
        : query(col, where('status', '==', statusFilter), orderBy('createdAtMs', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityQuestionDoc, 'id'>) }));
  } catch {
    return [];
  }
}

export async function reviewCommunityQuestionAdmin(params: {
  item: CommunityQuestionDoc;
  decision: 'approved' | 'rejected';
  moderatorNote: string;
  adminUid: string;
}): Promise<void> {
  const { item, decision, moderatorNote, adminUid } = params;
  await updateDoc(doc(db, 'community_questions', item.id), {
    status: decision,
    moderatorNote: moderatorNote.trim().slice(0, 200),
    reviewedAtMs: Date.now(),
    updatedAt: serverTimestamp(),
  });

  if (decision === 'approved') {
    const targetQId = `com_${item.id.slice(0, 20)}`;
    await setDoc(doc(db, 'questions', targetQId), {
      question: item.question,
      options: item.options,
      correctIndex: item.correctIndex,
      explanation: item.explanation,
      category: item.category as CategoryId,
      difficulty: item.difficulty as Difficulty,
      timeLimit: 12,
      isTrap: false,
      active: true,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}
