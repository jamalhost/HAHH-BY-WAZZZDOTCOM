import React, { useEffect, useState } from 'react';
import { Flame, Sparkles, Timer, Zap } from 'lucide-react';
import { AdminAbuseEvent, AdminEventEffect } from '../types/social';

export const EVENT_EFFECT_LABELS: Record<AdminEventEffect, string> = {
  double_xp: 'DOUBLE XP',
  double_score: 'DOUBLE SCORE',
  random_question: 'RANDOM QUESTION',
  chaos_round: 'CHAOS ROUND',
  speed_round: 'SPEED ROUND',
  reverse_quiz: 'REVERSE QUIZ',
  bonus_round: 'BONUS ROUND',
  surprise_challenge: 'SURPRISE CHALLENGE',
  special_room: 'SPECIAL ROOM',
};

interface AdminEventBannerProps {
  event: AdminAbuseEvent | null;
  onPlayNow?: () => void;
}

export const AdminEventBanner: React.FC<AdminEventBannerProps> = ({ event, onPlayNow }) => {
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    if (!event) return;
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [event]);

  if (!event || event.status === 'ended') return null;

  const isLive = event.status === 'active' && nowMs >= event.startTimeMs && nowMs <= event.endTimeMs;
  const targetMs = isLive ? event.endTimeMs : event.startTimeMs;
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const countdown = `${hrs > 0 ? `${hrs}j ` : ''}${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}d`;

  return (
    <div className="mb-6 rounded-3xl bg-gradient-to-r from-[#FF5C8A] via-[#A855F7] to-[#2563EB] p-[2px] shadow-lg">
      <div className="rounded-[22px] bg-[#111827] text-white p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FACC15] text-[#111827]">
              <Flame className="w-3.5 h-3.5" /> {isLive ? 'ADMIN ABUSE ACTIVE' : 'EVENT TERJADWAL'}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-300">
              <Timer className="w-3.5 h-3.5 text-[#FACC15]" />
              {isLive ? `Berakhir dalam ${countdown}` : `Mulai dalam ${countdown}`}
            </span>
          </div>
          <h3 className="font-display font-extrabold text-lg sm:text-xl flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#FACC15] shrink-0" />
            {event.title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-300">
            {event.bannerText || event.announcement || event.description}
          </p>
          {event.effects.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {event.effects.map((eff) => (
                <span
                  key={eff}
                  className="text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-white/15 border border-white/20 text-[#FACC15]"
                >
                  <Zap className="w-2.5 h-2.5 inline mr-0.5" />
                  {EVENT_EFFECT_LABELS[eff]}
                </span>
              ))}
            </div>
          )}
        </div>
        {onPlayNow && isLive && (
          <button
            type="button"
            onClick={onPlayNow}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#FACC15] text-[#111827] border-2 border-[#111827] font-display font-extrabold text-sm cursor-pointer hover:opacity-95"
          >
            Ikut Event!
          </button>
        )}
      </div>
    </div>
  );
};
