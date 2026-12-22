import React, { createContext, useContext } from 'react';
import { Crown, Flame, Shield, Sparkles, Star, Trophy, Zap } from 'lucide-react';
import type { TitleIconKey, UserTitleDoc } from '../types/adminControl';

const UserTitlesContext = createContext<Record<string, UserTitleDoc>>({});

export const UserTitlesProvider = UserTitlesContext.Provider;

export function useUserTitles(): Record<string, UserTitleDoc> {
  return useContext(UserTitlesContext);
}

export function useUserTitle(uid?: string | null): UserTitleDoc | null {
  const map = useContext(UserTitlesContext);
  if (!uid) return null;
  const entry = map[uid];
  if (!entry || !entry.visible || !entry.title) return null;
  return entry;
}

const renderTitleIcon = (icon: TitleIconKey) => {
  const cls = 'w-3 h-3 shrink-0';
  switch (icon) {
    case 'crown':
      return <Crown className={cls} />;
    case 'shield':
      return <Shield className={cls} />;
    case 'star':
      return <Star className={cls} />;
    case 'flame':
      return <Flame className={cls} />;
    case 'zap':
      return <Zap className={cls} />;
    case 'sparkles':
      return <Sparkles className={cls} />;
    case 'trophy':
      return <Trophy className={cls} />;
    default:
      return null;
  }
};

interface PlayerTitleBadgeProps {
  title?: UserTitleDoc | null;
  uid?: string | null;
  className?: string;
}

export const PlayerTitleBadge: React.FC<PlayerTitleBadgeProps> = ({
  title,
  uid,
  className = '',
}) => {
  const lookedUp = useUserTitle(uid);
  const active = title && title.visible ? title : lookedUp;
  if (!active || !active.title) return null;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider leading-none whitespace-nowrap align-middle ${className}`}
      style={{
        backgroundColor: active.bgColor || '#2563EB',
        color: active.color || '#FFFFFF',
      }}
    >
      {renderTitleIcon(active.icon)}
      <span>{active.title}</span>
    </span>
  );
};
