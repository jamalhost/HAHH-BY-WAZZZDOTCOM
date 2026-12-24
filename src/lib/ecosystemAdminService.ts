import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  createNextCmsVersion,
  DEFAULT_CMS_CONTENT,
  type CmsContentDoc,
  type CmsVersionSnapshot,
  type ExtendedAdminRole,
} from '../game/ecosystemLogic';
import { buildPlayroomApiUrl } from '../playroom/network/playroomClient';

export interface AdminRoleAssignmentDoc {
  uid: string;
  email: string;
  displayName: string;
  role: ExtendedAdminRole;
  updatedBy: string;
  updatedAtMs: number;
}

export interface AdminActivityLogDoc {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  section: string;
  summary: string;
  reversible?: boolean;
  timestampIso: string;
  createdAtMs: number;
}

export async function logAdminActivity(input: {
  actorRole: string;
  action: string;
  section: string;
  summary: string;
  reversible?: boolean;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await addDoc(collection(db, 'admin_activity_logs'), {
      actorUid: user.uid,
      actorEmail: (user.email || 'admin').slice(0, 120),
      actorRole: input.actorRole.slice(0, 32),
      action: input.action.slice(0, 64),
      section: input.section.slice(0, 48),
      summary: input.summary.slice(0, 220),
      reversible: Boolean(input.reversible),
      timestampIso: new Date().toISOString(),
      createdAtMs: Date.now(),
      createdAt: serverTimestamp(),
    });
  } catch {
    // non-blocking audit
  }
}

export async function fetchAdminActivityLogs(maxRows = 60): Promise<AdminActivityLogDoc[]> {
  try {
    const q = query(
      collection(db, 'admin_activity_logs'),
      orderBy('createdAtMs', 'desc'),
      limit(maxRows)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AdminActivityLogDoc, 'id'>),
    }));
  } catch {
    return [];
  }
}

export async function fetchCmsContent(): Promise<CmsContentDoc> {
  try {
    const snap = await getDoc(doc(db, 'admin_cms_versions', 'current'));
    if (snap.exists()) {
      return { ...DEFAULT_CMS_CONTENT, ...(snap.data() as Partial<CmsContentDoc>) };
    }
  } catch {
    // fallback default
  }
  return DEFAULT_CMS_CONTENT;
}

export async function publishCmsContent(
  current: CmsContentDoc,
  draft: Partial<CmsContentDoc>,
  label: string
): Promise<CmsContentDoc> {
  const email = auth.currentUser?.email || 'admin';
  const next = createNextCmsVersion(current, draft, email);
  const verId = `v_${next.version}_${Date.now()}`;
  await setDoc(doc(db, 'admin_cms_versions', 'current'), next);
  await setDoc(doc(db, 'admin_cms_versions', verId), {
    id: verId,
    version: next.version,
    label: label.trim().slice(0, 80) || `Versi ${next.version}`,
    snapshot: next,
    savedBy: email,
    savedAtMs: next.updatedAtMs,
  });
  await logAdminActivity({
    actorRole: 'admin',
    action: 'CMS_PUBLISH',
    section: 'Website CMS',
    summary: `Mempublikasikan CMS v${next.version}: ${label}`,
    reversible: true,
  });
  return next;
}

export async function fetchCmsVersions(): Promise<CmsVersionSnapshot[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admin_cms_versions'), limit(40)));
    return snap.docs
      .filter((d) => d.id !== 'current')
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CmsVersionSnapshot, 'id'>) }))
      .sort((a, b) => (b.version || 0) - (a.version || 0));
  } catch {
    return [];
  }
}

export async function fetchAdminRoles(): Promise<AdminRoleAssignmentDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admin_roles'), limit(100)));
    return snap.docs.map((d) => d.data() as AdminRoleAssignmentDoc);
  } catch {
    return [];
  }
}

export async function assignAdminRole(docData: Omit<AdminRoleAssignmentDoc, 'updatedBy' | 'updatedAtMs'>): Promise<void> {
  const actorEmail = auth.currentUser?.email || 'super_admin';
  const payload: AdminRoleAssignmentDoc = {
    uid: docData.uid.trim(),
    email: docData.email.trim().slice(0, 120),
    displayName: docData.displayName.trim().slice(0, 32) || 'Staf HAH?!',
    role: docData.role,
    updatedBy: actorEmail,
    updatedAtMs: Date.now(),
  };
  await setDoc(doc(db, 'admin_roles', payload.uid), payload);
  await logAdminActivity({
    actorRole: 'super_admin',
    action: 'ROLE_ASSIGN',
    section: 'Admin Roles',
    summary: `Menetapkan peran ${payload.role} untuk ${payload.displayName}`,
    reversible: true,
  });
}

export async function removeAdminRole(uid: string): Promise<void> {
  await deleteDoc(doc(db, 'admin_roles', uid));
  await logAdminActivity({
    actorRole: 'super_admin',
    action: 'ROLE_REMOVE',
    section: 'Admin Roles',
    summary: `Mencabut peran admin untuk ${uid}`,
    reversible: true,
  });
}

export interface SystemHealthStatus {
  apiOk: boolean;
  activePlayroomRooms: number;
  uptimeSec: number;
  checkedAtMs: number;
  environment: string;
}

export async function fetchSystemHealth(): Promise<SystemHealthStatus> {
  try {
    const resp = await fetch(buildPlayroomApiUrl('/api/playroom/network-info'), {
      cache: 'no-store',
    });
    if (!resp.ok) throw new Error('bad status');
    const data = (await resp.json()) as {
      ok?: boolean;
      activeRoomsCount?: number;
      uptimeSec?: number;
      environment?: string;
    };
    return {
      apiOk: Boolean(data.ok),
      activePlayroomRooms: Number(data.activeRoomsCount || 0),
      uptimeSec: Number(data.uptimeSec || 0),
      checkedAtMs: Date.now(),
      environment: data.environment || 'local',
    };
  } catch {
    return {
      apiOk: false,
      activePlayroomRooms: 0,
      uptimeSec: 0,
      checkedAtMs: Date.now(),
      environment: 'offline',
    };
  }
}
