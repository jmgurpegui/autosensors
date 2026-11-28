import { LogIn, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppTab } from '../types';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'play', label: 'Jugar' },
  { id: 'catalog', label: 'Catálogo' },
  { id: 'leaderboard', label: 'Ranking' },
  { id: 'guide', label: 'Guía FP' },
  { id: 'profile', label: 'Perfil' },
];

export function TopBar({ activeTab, onSelectTab }: TopBarProps) {
  const { user, profile, authBusy, signInWithGoogle } = useApp();

  return (
    <header className="sticky top-0 z-30 h-[52px] md:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-6xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('play')}
          className="font-display text-lg md:text-xl font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] rounded"
        >
          SensorQuiz FP
        </button>

        {/* Zone 2: 5 clean single-line navigation links (Desktop) */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8] rounded ${
                  active
                    ? 'text-[#1D4ED8] font-semibold'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[17px] h-0.5 bg-[#1D4ED8]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (Connected Profile or Google Sign-In) */}
        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => onSelectTab('profile')}
              className="min-h-[44px] inline-flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              {profile?.photoURL || user.photoURL ? (
                <img
                  src={profile?.photoURL || user.photoURL || ''}
                  alt={profile?.alias || 'Alumno'}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-lg object-cover bg-slate-200"
                />
              ) : (
                <span className="w-7 h-7 rounded-lg bg-[#1D4ED8] text-white flex items-center justify-center">
                  <User className="w-4 h-4" />
                </span>
              )}
              <span className="text-xs md:text-sm font-semibold text-slate-900 max-w-[110px] truncate">
                {profile?.alias ?? user.displayName ?? 'Mi Perfil'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signInWithGoogle()}
              className="min-h-[40px] md:min-h-[44px] inline-flex items-center gap-2 px-3.5 md:px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-xs md:text-sm font-semibold hover:bg-[#1E40AF] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>{authBusy ? 'Conectando...' : 'Entrar con Google'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
