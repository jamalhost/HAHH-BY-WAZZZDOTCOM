import React, { useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { Gamepad2, Users } from 'lucide-react';
import { ExtendedUserProfile } from '../types/social';
import { fetchFriendships } from '../lib/firestoreService';
import { searchProfiles } from '../lib/socialService';
import {
  FramedAvatar,
  PlayerChatBadge,
  resolvePlayerAppearance,
  usePublicAppearances,
} from './PlayerCosmeticUI';
import { getNameStyleClass } from '../game/featuresStore';

interface OnlineFriendsStripProps {
  user: FirebaseUser | null;
  onOpenFriends: () => void;
  onQuickInvite?: (friend: ExtendedUserProfile) => void;
}

export const OnlineFriendsStrip: React.FC<OnlineFriendsStripProps> = ({
  user,
  onOpenFriends,
  onQuickInvite,
}) => {
  const [friends, setFriends] = useState<ExtendedUserProfile[]>([]);

  useEffect(() => {
    if (!user?.uid || !user.emailVerified) {
      setFriends([]);
      return;
    }
    let active = true;
    Promise.all([
      fetchFriendships(user.uid).catch(() => []),
      searchProfiles('', 60).catch(() => [] as ExtendedUserProfile[]),
    ]).then(([relations, profiles]) => {
      if (!active) return;
      const acceptedUids = new Set(
        relations
          .filter((r) => r.status === 'accepted')
          .map((r) => (r.requesterUid === user.uid ? r.recipientUid : r.requesterUid))
      );
      const matched = profiles.filter((p) => acceptedUids.has(p.uid));
      setFriends(matched);
    });
    return () => {
      active = false;
    };
  }, [user?.uid, user?.emailVerified]);

  const { appearanceMap, adminCosmetics } = usePublicAppearances(friends.map((f) => f.uid));

  if (!user || friends.length === 0) return null;

  const sorted = [...friends]
    .sort((a, b) => Number(Boolean(b.isOnline)) - Number(Boolean(a.isOnline)))
    .slice(0, 8);
  const onlineCount = friends.filter((f) => f.isOnline).length;

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 shadow-sm p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-emerald-600" />
          <h3 className="font-display font-extrabold text-sm text-[#111827] dark:text-white">
            Teman &amp; Status Aktivitas
          </h3>
          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
            {onlineCount} online
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenFriends}
          className="text-xs font-bold text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
        >
          Lihat semua
        </button>
      </div>

      <div className="flex gap-2.5 overflow-x-auto pb-1">
        {sorted.map((friend) => {
          const app = resolvePlayerAppearance({
            uid: friend.uid,
            isMe: false,
            appearanceMap,
            localUserUid: user.uid,
          });
          const nameCls = getNameStyleClass(app?.nameStyle);
          const status = app?.activityStatus || (friend.isOnline ? 'Siap Mabar 🎮' : 'Sedang offline');

          return (
            <div
              key={friend.uid}
              className="shrink-0 w-[168px] rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 flex flex-col gap-2"
            >
              <div className="flex items-center gap-2">
                <FramedAvatar
                  avatarId={friend.avatarId}
                  photoUrl={null}
                  size="sm"
                  appearance={app}
                  adminCosmetics={adminCosmetics}
                  online={friend.isOnline}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <span className={`font-display text-xs font-extrabold truncate ${nameCls || 'text-[#111827] dark:text-white'}`}>
                      {friend.displayName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 mt-0.5">
                    <PlayerChatBadge appearance={app} adminCosmetics={adminCosmetics} />
                  </div>
                </div>
              </div>

              <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 truncate" title={status}>
                {status}
              </p>

              <button
                type="button"
                onClick={() => (onQuickInvite ? onQuickInvite(friend) : onOpenFriends())}
                className="w-full py-1.5 rounded-xl bg-[#111827] hover:bg-slate-800 text-white text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer"
              >
                <Gamepad2 className="w-3 h-3 text-[#FACC15]" />
                {friend.isOnline ? 'Ajak Main' : 'Lihat Profil'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
