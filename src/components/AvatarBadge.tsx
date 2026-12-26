import React from 'react';
import { AVATAR_OPTIONS } from '../game/engine';

interface AvatarBadgeProps {
  avatarId: string;
  photoUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  online?: boolean;
  speaking?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarBadgeProps['size']>, string> = {
  xs: 'w-6 h-6 text-xs rounded-lg border-[1.5px]',
  sm: 'w-9 h-9 text-base rounded-xl border-2',
  md: 'w-11 h-11 text-xl rounded-2xl border-2',
  lg: 'w-16 h-16 text-3xl rounded-2xl border-2',
  xl: 'w-20 h-20 text-4xl rounded-3xl border-[3px]',
};

export const AvatarBadge: React.FC<AvatarBadgeProps> = ({
  avatarId,
  photoUrl,
  size = 'md',
  online,
  speaking,
  className = '',
}) => {
  const avatar = AVATAR_OPTIONS.find((a) => a.id === avatarId) || AVATAR_OPTIONS[0];
  const safePhoto =
    photoUrl &&
    (/^https:\/\/[^\s"'<>]+$/i.test(photoUrl) ||
      /^data:image\/(webp|jpeg|png);base64,/i.test(photoUrl))
      ? photoUrl
      : null;

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        style={safePhoto ? undefined : { backgroundColor: avatar.bg, color: avatar.fg }}
        aria-label={avatar.label}
        className={`inline-flex items-center justify-center shrink-0 select-none overflow-hidden border-slate-900 dark:border-slate-950 font-display font-bold ${SIZE_CLASSES[size]} ${
          speaking ? 'ring-4 ring-emerald-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-900' : ''
        }`}
      >
        {safePhoto ? (
          <img src={safePhoto} alt={avatar.label} className="w-full h-full object-cover" />
        ) : (
          <span aria-hidden="true">{avatar.glyph}</span>
        )}
      </div>
      {typeof online === 'boolean' && (
        <span
          aria-label={online ? 'Online' : 'Offline'}
          className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 ${
            online ? 'bg-emerald-500' : 'bg-slate-400'
          }`}
        />
      )}
    </div>
  );
};
