import React from 'react';

interface FlagIconProps {
  iso: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<FlagIconProps['size']>, string> = {
  sm: 'w-8 h-6 rounded-md',
  md: 'w-16 h-12 rounded-lg',
  lg: 'w-28 h-[84px] rounded-xl',
  xl: 'w-56 h-[168px] sm:w-64 sm:h-48 rounded-2xl',
};

export const FlagIcon: React.FC<FlagIconProps> = ({ iso, size = 'md', className = '' }) => {
  const code = iso.trim().toLowerCase();
  return (
    <span
      role="img"
      aria-label={`Bendera ${code.toUpperCase()}`}
      className={`inline-block overflow-hidden border-2 border-slate-900/15 dark:border-white/20 shadow-sm shrink-0 bg-slate-100 dark:bg-slate-800 ${SIZE_CLASSES[size]} ${className}`}
    >
      <span className={`fi fi-${code} block w-full! h-full! bg-cover! bg-center! leading-none!`} />
    </span>
  );
};
