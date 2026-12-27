import React from 'react';
import {
  Gamepad2,
  Home,
  Inbox,
  Moon,
  Play,
  Search,
  Settings,
  Sun,
  Tv,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PageRoute } from '../types';
import { OfflineIndicator } from './OfflineIndicator';

interface AppShellProps {
  route: PageRoute;
  onNavigate: (route: PageRoute) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  unreadInboxCount?: number;
  onOpenSearch?: () => void;
  tvLayout?: boolean;
  onToggleTvLayout?: () => void;
  children: React.ReactNode;
}

const DESKTOP_NAV: Array<{ id: PageRoute; label: string }> = [
  { id: 'home', label: 'Beranda' },
  { id: 'modes', label: 'Play' },
  { id: 'arcade', label: 'Arcade' },
  { id: 'friends', label: 'Teman' },
  { id: 'inbox', label: 'Inbox' },
  { id: 'leaderboard', label: 'Peringkat' },
];

const MOBILE_TABS: Array<{ id: PageRoute; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Beranda', Icon: Home },
  { id: 'modes', label: 'Play', Icon: Play },
  { id: 'arcade', label: 'Arcade', Icon: Gamepad2 },
  { id: 'inbox', label: 'Inbox', Icon: Inbox },
  { id: 'profile', label: 'Profil', Icon: User },
];

export const AppShell: React.FC<AppShellProps> = ({
  route,
  onNavigate,
  theme,
  onToggleTheme,
  soundEnabled,
  onToggleSound,
  unreadInboxCount = 0,
  onOpenSearch,
  tvLayout = false,
  onToggleTvLayout,
  children,
}) => {
  const isPlaying =
    route === 'play' ||
    route === 'watch' ||
    route === 'tv' ||
    route === 'playroom_tv' ||
    route === 'playroom_controller';

  if (isPlaying) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
        {children}
        <OfflineIndicator />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 overflow-x-hidden">
      {/* Top Bar — clean 3-zone layout */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 pt-safe">
        <div className="max-w-6xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display font-extrabold text-xl md:text-2xl tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-[#2563EB] rounded-lg"
          >
            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-lg bg-[#FACC15] text-[#111827] border-2 border-[#111827] text-base leading-none">
              HAH?!
            </span>
          </button>

          {/* Zone 2: Concise single-line desktop nav links */}
          <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-6">
            {DESKTOP_NAV.map((item) => {
              const active =
                route === item.id ||
                (item.id === 'modes' &&
                  (route === 'multiplayer' || route === 'results' || route === 'bookmarks' || route === 'family' || route === 'world')) ||
                (item.id === 'arcade' && (route === 'playroom' || route === 'arcade_join')) ||
                (item.id === 'friends' && route === 'community') ||
                (item.id === 'inbox' && route === 'messages');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap shrink-0 py-1 cursor-pointer transition-colors ${
                    active
                      ? 'text-[#2563EB] dark:text-[#FACC15]'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {item.id === 'inbox' && unreadInboxCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#FF5C8A] text-white text-[10px] font-extrabold leading-none">
                      {unreadInboxCount > 99 ? '99+' : unreadInboxCount}
                    </span>
                  )}
                  {active && (
                    <span className="block absolute left-0 right-0 -bottom-[19px] h-[3px] rounded-t bg-[#2563EB] dark:bg-[#FACC15]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Compact right action */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {onOpenSearch && (
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label="Cari cepat (Ctrl+K)"
                title="Cari cepat (Ctrl+K)"
                className="w-10 h-10 inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Search className="w-5 h-5" />
              </button>
            )}
            {onToggleTvLayout && (
              <button
                type="button"
                onClick={onToggleTvLayout}
                aria-label={tvLayout ? 'Keluar Mode TV Rapi' : 'Aktifkan Mode TV Rapi'}
                title={tvLayout ? 'Keluar Mode TV Rapi' : 'Mode TV Rapi'}
                className={`hidden sm:inline-flex w-10 h-10 items-center justify-center rounded-xl cursor-pointer transition-colors ${
                  tvLayout
                    ? 'bg-[#FACC15] text-[#111827] border-2 border-[#111827]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Tv className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Matikan suara' : 'Aktifkan suara'}
              className="md:hidden w-10 h-10 inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
              className="w-10 h-10 inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5 text-[#FACC15]" /> : <Moon className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-label="Buka pengaturan"
              className="w-10 h-10 inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="hidden md:inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap shrink-0 bg-[#111827] dark:bg-[#FACC15] text-white dark:text-[#111827] hover:opacity-90 transition-opacity cursor-pointer"
            >
              <User className="w-4 h-4" />
              Profil
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-6 pt-6 pb-24 md:pb-12">
        {children}
      </main>

      {/* Quiet Footer (Desktop) */}
      <footer className="hidden md:block border-t border-slate-200 dark:border-slate-800 py-6">
        <div className="max-w-6xl mx-auto px-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="whitespace-nowrap font-medium">HAH?! · THINK. GUESS. WHAT?!</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 [&>button]:whitespace-nowrap">
            <button
              type="button"
              onClick={() => onNavigate('playroom')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Playroom
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tv')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              HAH?! TV
            </button>
            <button
              type="button"
              onClick={() => onNavigate('messages')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Pesan Pribadi
            </button>
            <button
              type="button"
              onClick={() => onNavigate('friends')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Teman
            </button>
            <button
              type="button"
              onClick={() => onNavigate('community')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Komunitas
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tournaments')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Turnamen
            </button>
            <button
              type="button"
              onClick={() => onNavigate('profile_settings')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Edit Profil
            </button>
            <button
              type="button"
              onClick={() => onNavigate('bookmarks')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Bank Soal & Favorit
            </button>
            <button
              type="button"
              onClick={() => onNavigate('world')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Atlas Dunia
            </button>
            <button
              type="button"
              onClick={() => onNavigate('help')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Bantuan & Feedback
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Pengaturan
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Admin
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (Compact <= 15% cap) */}
      <nav
        aria-label="Navigasi bawah"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-5 h-15 items-center">
          {MOBILE_TABS.map(({ id, label, Icon }) => {
            const active =
              route === id ||
              (id === 'modes' &&
                (route === 'results' ||
                  route === 'multiplayer' ||
                  route === 'world' ||
                  route === 'bookmarks' ||
                  route === 'family')) ||
              (id === 'arcade' && (route === 'playroom' || route === 'arcade_join')) ||
              (id === 'inbox' && route === 'messages') ||
              (id === 'profile' && (route === 'profile_settings' || route === 'profile_public' || route === 'friends' || route === 'community' || route === 'leaderboard' || route === 'tournaments'));
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                  active
                    ? 'text-[#2563EB] dark:text-[#FACC15]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <span className="relative">
                  <Icon className="w-5 h-5" />
                  {id === 'inbox' && unreadInboxCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 px-1 min-w-[16px] h-4 rounded-full bg-[#FF5C8A] text-white text-[9px] font-extrabold inline-flex items-center justify-center leading-none">
                      {unreadInboxCount > 9 ? '9+' : unreadInboxCount}
                    </span>
                  )}
                </span>
                <span className="text-[11px] font-semibold leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {tvLayout && onToggleTvLayout && (
        <button
          type="button"
          onClick={onToggleTvLayout}
          className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-2xl bg-[#111827] text-[#FACC15] border-2 border-[#FACC15] px-4 py-2.5 text-xs font-extrabold shadow-xl cursor-pointer hover:scale-105 transition-transform"
        >
          <Tv className="w-4 h-4" />
          Keluar Mode TV Rapi
        </button>
      )}

      <OfflineIndicator />
    </div>
  );
};
