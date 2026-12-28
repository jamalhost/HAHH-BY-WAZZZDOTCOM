import React, { useEffect, useState } from 'react';
import { AvatarBadge } from './AvatarBadge';
import {
  CosmeticItem,
  CUSTOM_BADGE_ID,
  getCosmeticById,
  getCustomBadgeAnimClass,
  loadCosmeticWallet,
} from '../game/upgradeStore';
import {
  fetchPublicAppearancesMap,
  PublicAppearance,
  subscribeCustomCosmetics,
} from '../lib/cosmeticsService';
import {
  getEntranceEffect,
  getNameStyleClass,
  loadExtraAppearance,
} from '../game/featuresStore';

/**
 * Fetches public cosmetic appearance (frame, tv_theme, profile_theme, chat_badge, customBadge)
 * for all unique UIDs inside a room via cached one-time getDoc calls (zero per-player listeners).
 */
export function usePublicAppearances(uids: Array<string | undefined | null>): {
  appearanceMap: Record<string, PublicAppearance>;
  adminCosmetics: CosmeticItem[];
} {
  const [appearanceMap, setAppearanceMap] = useState<Record<string, PublicAppearance>>({});
  const [adminCosmetics, setAdminCosmetics] = useState<CosmeticItem[]>([]);

  const key = Array.from(new Set(uids.filter((u): u is string => Boolean(u)))).sort().join('|');

  useEffect(() => {
    const unsub = subscribeCustomCosmetics(setAdminCosmetics);
    return unsub;
  }, []);

  useEffect(() => {
    if (!key) return;
    let active = true;
    const list = key.split('|');
    fetchPublicAppearancesMap(list).then((map) => {
      if (active) setAppearanceMap(map);
    });
    return () => {
      active = false;
    };
  }, [key]);

  return { appearanceMap, adminCosmetics };
}

/**
 * Resolves a player's appearance with local wallet fallback for the current device / guest user.
 */
export function resolvePlayerAppearance(params: {
  uid?: string | null;
  isMe?: boolean;
  appearanceMap: Record<string, PublicAppearance>;
  localUserUid?: string | null;
}): PublicAppearance | null {
  const { uid, isMe, appearanceMap, localUserUid } = params;
  if (uid && appearanceMap[uid]) return appearanceMap[uid];
  if (isMe || (uid && localUserUid && uid === localUserUid)) {
    const w = loadCosmeticWallet();
    const extra = loadExtraAppearance();
    return {
      uid: uid || 'local',
      equipped: w.equipped,
      customBadge: w.customBadge ?? null,
      nameStyle: extra.nameStyle,
      entranceEffect: extra.entranceEffect,
      customTitle: extra.customTitle,
      activityStatus: extra.activityStatus,
      medals: extra.medals,
      updatedAtMs: 0,
    };
  }
  return null;
}

export const FramedAvatar: React.FC<{
  avatarId: string;
  photoUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  appearance?: PublicAppearance | null;
  adminCosmetics?: CosmeticItem[];
  online?: boolean;
}> = ({ avatarId, photoUrl, size = 'sm', appearance, adminCosmetics = [], online }) => {
  const frameItem = appearance?.equipped?.frame
    ? getCosmeticById(appearance.equipped.frame, adminCosmetics)
    : undefined;
  const hasFrame = Boolean(frameItem && frameItem.id !== 'frame_default');

  if (!hasFrame || !frameItem) {
    return <AvatarBadge avatarId={avatarId} photoUrl={photoUrl} size={size} online={online} />;
  }

  return (
    <div
      className={`relative rounded-2xl shrink-0 inline-flex ${frameItem.isAnimated ? '' : 'p-0.5'} ${frameItem.previewClass}`}
    >
      <AvatarBadge avatarId={avatarId} photoUrl={photoUrl} size={size} online={online} />
      {frameItem.imageUrl && (
        <img
          src={frameItem.imageUrl}
          alt={frameItem.name}
          className="absolute inset-0 z-10 w-full h-full object-contain pointer-events-none rounded-2xl"
        />
      )}
    </div>
  );
};

export const PlayerChatBadge: React.FC<{
  appearance?: PublicAppearance | null;
  adminCosmetics?: CosmeticItem[];
  className?: string;
}> = ({ appearance, adminCosmetics = [], className = '' }) => {
  if (!appearance?.equipped?.chat_badge) return null;

  if (appearance.equipped.chat_badge === CUSTOM_BADGE_ID && appearance.customBadge?.text) {
    const cb = appearance.customBadge;
    return (
      <span
        className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-extrabold tracking-wide leading-none shrink-0 ${getCustomBadgeAnimClass(cb.animation)} ${className}`}
        style={{ backgroundColor: cb.bgHex, color: cb.textHex }}
      >
        {cb.text}
      </span>
    );
  }

  const badge = getCosmeticById(appearance.equipped.chat_badge, adminCosmetics);
  if (!badge?.badgeText) return null;

  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-extrabold tracking-wide leading-none shrink-0 ${badge.previewClass} ${className}`}
    >
      {badge.badgeText}
    </span>
  );
};

const DARK_PROFILE_THEME_IDS = new Set([
  'prof_midnight',
  'prof_carbon',
  'prof_ruby_dark',
  'prof_forest_dark',
  'prof_deep_sea',
  'prof_berry',
  'prof_obsidian',
  'prof_anim_cosmic',
  'prof_anim_matrix',
  'prof_anim_gold',
  'prof_anim_ice',
  'prof_anim_ocean',
  'prof_anim_neon_violet',
  'prof_anim_emerald_glow',
  'prof_anim_crimson',
  'prof_anim_royal',
  'prof_anim_cyber_pink',
]);

export function isDarkPlayerProfileTheme(
  appearance?: PublicAppearance | null,
  adminCosmetics: CosmeticItem[] = []
): boolean {
  const id = appearance?.equipped?.profile_theme;
  if (!id || id === 'prof_default') return false;
  if (DARK_PROFILE_THEME_IDS.has(id)) return true;
  const cls = getCosmeticById(id, adminCosmetics)?.previewClass || '';
  return /\b(text-white|text-\w+-100|text-\w+-200|from-(?:slate|zinc|neutral|indigo|rose|emerald|fuchsia)-950)\b/.test(
    cls
  );
}

export function getPlayerProfileThemeClass(
  appearance?: PublicAppearance | null,
  adminCosmetics: CosmeticItem[] = []
): string {
  const id = appearance?.equipped?.profile_theme;
  if (!id || id === 'prof_default') return '';
  return getCosmeticById(id, adminCosmetics)?.previewClass || '';
}

export function getTvThemeClass(
  appearance?: PublicAppearance | null,
  adminCosmetics: CosmeticItem[] = []
): string {
  const id = appearance?.equipped?.tv_theme;
  if (!id || id === 'tv_default') return '';
  return getCosmeticById(id, adminCosmetics)?.previewClass || '';
}

export const PlayerStyledName: React.FC<{
  name: string;
  appearance?: PublicAppearance | null;
  className?: string;
}> = ({ name, appearance, className = '' }) => {
  const styleCls = getNameStyleClass(appearance?.nameStyle);
  return <span className={`${styleCls} ${className}`}>{name}</span>;
};

export const PlayerCustomTitleBadge: React.FC<{
  appearance?: PublicAppearance | null;
  className?: string;
}> = ({ appearance, className = '' }) => {
  const title = appearance?.customTitle?.trim();
  if (!title) return null;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-extrabold leading-none ${className}`}
    >
      ✦ {title}
    </span>
  );
};

export const PlayerEntranceBanner: React.FC<{
  name: string;
  entranceEffectId?: string | null;
  onDone?: () => void;
}> = ({ name, entranceEffectId, onDone }) => {
  const eff = getEntranceEffect(entranceEffectId);
  useEffect(() => {
    if (!onDone) return;
    const t = window.setTimeout(onDone, 3200);
    return () => window.clearTimeout(t);
  }, [onDone, entranceEffectId, name]);

  if (!entranceEffectId || entranceEffectId === 'ent_none') return null;

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4">
      <div
        className={`px-5 py-2.5 rounded-2xl border-2 shadow-2xl flex items-center gap-2 font-display font-black text-sm ${eff.bannerClass}`}
      >
        <span className="text-xl">{eff.emoji}</span>
        <span>
          {name} {eff.label}
        </span>
      </div>
    </div>
  );
};
