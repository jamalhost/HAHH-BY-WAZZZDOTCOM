import React from 'react';

interface PlayroomWordmarkProps {
  compact?: boolean;
  dark?: boolean;
  className?: string;
}

export const PlayroomWordmark: React.FC<PlayroomWordmarkProps> = ({
  compact = false,
  dark = false,
  className = '',
}) => {
  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] font-display font-extrabold text-sm md:text-base leading-none shadow-[2px_2px_0px_#111827]">
        HAH?!
      </span>
      <span
        className={`font-display font-extrabold tracking-tight leading-none ${
          compact ? 'text-base md:text-lg' : 'text-lg md:text-2xl'
        } ${dark ? 'text-white' : 'text-[#111827] dark:text-white'}`}
      >
        PLAYROOM
      </span>
    </span>
  );
};
