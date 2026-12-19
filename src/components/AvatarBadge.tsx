import React from 'react';
import { AVATAR_OPTIONS } from '../game/engine';

interface AvatarBadgeProps {
  avatarId: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarBadgeProps['size']>, string> = {
  sm: 'w-9 h-9 text-base rounded-xl border-2',
  md: 'w-11 h-11 text-xl rounded-2xl border-2',
  lg: 'w-16 h-16 text-3xl rounded-2xl border-2',
  xl: 'w-20 h-20 text-4xl rounded-3xl border-[3px]',
};

export const AvatarBadge: React.FC<AvatarBadgeProps> = ({
  avatarId,
  size = 'md',
  className = '',
}) => {
  const avatar = AVATAR_OPTIONS.find((a) => a.id === avatarId) || AVATAR_OPTIONS[0];
  return (
    <div
      style={{ backgroundColor: avatar.bg, color: avatar.fg }}
      aria-label={avatar.label}
      className={`inline-flex items-center justify-center shrink-0 select-none border-slate-900 dark:border-slate-950 font-display font-bold ${SIZE_CLASSES[size]} ${className}`}
    >
      <span aria-hidden="true">{avatar.glyph}</span>
    </div>
  );
};
