import { useEffect, useMemo, useState } from 'react';
import { fetchSyncedAvatarUrl } from '../lib/avatarStorageService';

export function isSafeHttpsAvatarUrl(url?: string | null): url is string {
  if (!url || typeof url !== 'string') return false;
  return url.length <= 600 && /^https:\/\/[^\s"'<>]+$/i.test(url);
}

/**
 * Resolves custom uploaded profile photos for a list of Firebase UIDs using
 * the shared avatarStorageService cache (Storage HTTPS URL + legacy Firestore fallback).
 */
export function usePlayerAvatars(
  uids: ReadonlyArray<string | undefined | null>
): Record<string, string | null> {
  const uniqueKey = useMemo(() => {
    const clean = Array.from(
      new Set(uids.filter((u): u is string => Boolean(u && typeof u === 'string' && u.length > 0)))
    ).sort();
    return clean.join('|');
  }, [uids]);

  const [avatarMap, setAvatarMap] = useState<Record<string, string | null>>({});

  useEffect(() => {
    if (!uniqueKey) {
      return;
    }
    const ids = uniqueKey.split('|').filter(Boolean);
    let cancelled = false;

    Promise.all(
      ids.map(async (uid) => {
        try {
          const url = await fetchSyncedAvatarUrl(uid);
          return [uid, url] as const;
        } catch {
          return [uid, null] as const;
        }
      })
    ).then((entries) => {
      if (cancelled) return;
      setAvatarMap((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const [uid, url] of entries) {
          if (next[uid] !== url) {
            next[uid] = url;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [uniqueKey]);

  return avatarMap;
}
