import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  buildQrUrl,
  generateSecureTokenId,
  isQrTokenValid,
  sanitizeQrTarget,
  type QrTokenKind,
  type QrTokenPayload,
} from '../game/ecosystemLogic';

const COLLECTION_BY_KIND: Record<QrTokenKind, string> = {
  player: 'player_qr_tokens',
  room: 'room_qr_tokens',
  match: 'match_qr_tokens',
  tv_controller: 'room_qr_tokens',
};

const DEFAULT_TTL_MS: Record<QrTokenKind, number> = {
  player: 0, // revocable & regenerable by owner
  room: 6 * 60 * 60 * 1000, // 6 hours
  match: 2 * 60 * 60 * 1000, // 2 hours
  tv_controller: 3 * 60 * 60 * 1000, // 3 hours
};

export async function createOrRotateQrToken(input: {
  kind: QrTokenKind;
  targetId: string;
  displayLabel: string;
  ttlMs?: number;
  previousTokenId?: string;
}): Promise<{ token: QrTokenPayload; url: string }> {
  const uid = auth.currentUser?.uid;
  const cleanTarget = sanitizeQrTarget(input.targetId);
  const tokenId = generateSecureTokenId(input.kind);
  const now = Date.now();
  const ttl = typeof input.ttlMs === 'number' ? input.ttlMs : DEFAULT_TTL_MS[input.kind];
  const payload: QrTokenPayload = {
    tokenId,
    kind: input.kind,
    targetId: cleanTarget,
    ownerUid: uid || 'guest',
    displayLabel: input.displayLabel.trim().slice(0, 48) || 'HAH?!',
    expiresAtMs: ttl > 0 ? now + ttl : 0,
    revoked: false,
    createdAtMs: now,
  };

  if (uid && auth.currentUser?.emailVerified) {
    const colName = COLLECTION_BY_KIND[input.kind];
    if (input.previousTokenId) {
      await updateDoc(doc(db, colName, input.previousTokenId), {
        revoked: true,
      }).catch(() => {});
    }
    await setDoc(doc(db, colName, tokenId), payload);
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = buildQrUrl(origin, input.kind, cleanTarget, tokenId);
  return { token: payload, url };
}

export async function revokeQrToken(kind: QrTokenKind, tokenId: string): Promise<void> {
  if (!tokenId) return;
  const colName = COLLECTION_BY_KIND[kind];
  await updateDoc(doc(db, colName, tokenId), { revoked: true });
}

export async function verifyQrTokenRemote(
  kind: QrTokenKind,
  tokenId: string
): Promise<{ valid: boolean; token?: QrTokenPayload; reason?: string }> {
  if (!tokenId) {
    return { valid: false, reason: 'Token QR tidak tersedia.' };
  }
  try {
    const colName = COLLECTION_BY_KIND[kind];
    const snap = await getDoc(doc(db, colName, tokenId));
    if (!snap.exists()) {
      return { valid: false, reason: 'Kode QR tidak ditemukan atau sudah dihapus.' };
    }
    const token = snap.data() as QrTokenPayload;
    const check = isQrTokenValid(token);
    if (!check.valid) return { valid: false, reason: check.reason };
    return { valid: true, token };
  } catch {
    return { valid: false, reason: 'Gagal memverifikasi kode QR. Periksa koneksi.' };
  }
}
