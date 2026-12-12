import React, { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Clock,
  Grid2x2,
  History,
  Home,
  Menu,
  Play,
  ShieldCheck,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { AppPage } from '../types/gk';
import { formatCountdown, getMsUntilMidnightIST } from '../utils/istTime';
import { DAILY_QUESTION_LIMIT } from '../utils/storage';

interface LayoutProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  dailyAnsweredCount: number;
  dailyCompleted: boolean;
  userName: string;
  children: React.ReactNode;
}

interface NavItem {
  id: AppPage;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', shortLabel: 'Home', icon: Home },
  { id: 'daily-quiz', label: 'Daily Quiz', shortLabel: 'Daily', icon: Play },
  { id: 'categories', label: 'GK Categories', shortLabel: 'Topics', icon: Grid2x2 },
  { id: 'results', label: 'Quiz Results', shortLabel: 'Results', icon: BarChart3 },
  { id: 'history', label: 'Quiz History', shortLabel: 'History', icon: History },
  { id: 'leaderboard', label: 'Leaderboard', shortLabel: 'Ranks', icon: Trophy },
  { id: 'profile', label: 'Profile', shortLabel: 'Profile', icon: User },
  { id: 'admin', label: 'Admin Panel', shortLabel: 'Admin', icon: ShieldCheck },
];

const MOBILE_BOTTOM_TABS: AppPage[] = [
  'home',
  'daily-quiz',
  'categories',
  'leaderboard',
  'profile',
];

export const Layout: React.FC<LayoutProps> = ({
  currentPage,
  onNavigate,
  dailyAnsweredCount,
  dailyCompleted,
  userName,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [countdownText, setCountdownText] = useState(() =>
    formatCountdown(getMsUntilMidnightIST())
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdownText(formatCountdown(getMsUntilMidnightIST()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const currentNav = NAV_ITEMS.find((n) => n.id === currentPage) || NAV_ITEMS[0];
  const primaryCtaLabel = dailyCompleted
    ? 'View Today’s Results'
    : dailyAnsweredCount > 0
    ? `Resume (${dailyAnsweredCount}/${DAILY_QUESTION_LIMIT})`
    : 'Start Daily Quiz';

  const handlePrimaryCta = () => {
    if (dailyCompleted) {
      onNavigate('results');
    } else {
      onNavigate('daily-quiz');
    }
  };

  const handleSelectPage = (page: AppPage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-100">
          <button
            type="button"
            onClick={() => handleSelectPage('home')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg"
          >
            <span className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </span>
            <span className="font-display font-bold text-base tracking-tight text-slate-900 whitespace-nowrap">
              Daily GK Master
            </span>
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPage(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isActive ? 'text-blue-600' : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.id === 'daily-quiz' && (
                  <span
                    className={`font-mono-nums text-xs ${
                      dailyCompleted ? 'text-emerald-600 font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {dailyAnsweredCount}/{DAILY_QUESTION_LIMIT}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-blue-900">
              <span>Daily Limit (IST)</span>
              <span className="font-mono-nums font-semibold">
                {dailyAnsweredCount}/{DAILY_QUESTION_LIMIT}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-blue-100 overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((dailyAnsweredCount / DAILY_QUESTION_LIMIT) * 100)
                  )}%`,
                }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
              <span>Midnight IST Reset</span>
              <span className="font-mono-nums text-slate-700 font-medium">
                {countdownText}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleSelectPage('profile')}
            className="w-full flex items-center gap-3 px-2 py-1.5 rounded-xl hover:bg-slate-50 transition-colors text-left"
          >
            <span className="w-8 h-8 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {userName
                .split(' ')
                .map((p) => p[0])
                .slice(0, 2)
                .join('')
                .toUpperCase() || 'GK'}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-slate-900 truncate">
                {userName}
              </span>
              <span className="block text-xs text-slate-500 truncate">
                View Profile & Settings
              </span>
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Desktop Top Header & Mobile Compact Top Bar (52px on mobile) */}
        <header className="sticky top-0 z-20 h-[52px] lg:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Mobile drawer toggle + Page Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex items-center gap-2.5">
              <span className="lg:hidden w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </span>
              <h1 className="font-display font-bold text-base lg:text-lg text-slate-900 truncate">
                {currentNav.label}
              </h1>
            </div>
          </div>

          {/* Right: IST countdown (desktop) + Primary Action CTA */}
          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              <span>Resets in</span>
              <span className="font-mono-nums font-semibold text-slate-800">
                {countdownText}
              </span>
              <span aria-hidden="true">·</span>
              <span>IST</span>
            </div>

            {currentPage !== 'daily-quiz' && (
              <button
                type="button"
                onClick={handlePrimaryCta}
                className="px-3.5 py-2 lg:px-4 lg:py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs lg:text-sm font-semibold transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 min-h-[38px]"
              >
                {dailyCompleted ? (
                  <Award className="w-4 h-4 shrink-0" />
                ) : (
                  <Play className="w-3.5 h-3.5 shrink-0 fill-current" />
                )}
                <span>{primaryCtaLabel}</span>
              </button>
            )}
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-8 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (56px height, thumb zone) */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-14 items-center">
          {MOBILE_BOTTOM_TABS.map((tabId) => {
            const item = NAV_ITEMS.find((n) => n.id === tabId)!;
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPage(item.id)}
                className={`flex flex-col items-center justify-center h-full min-h-[44px] transition-colors ${
                  isActive ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                <span className="text-[10px] font-medium mt-0.5 whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Full Navigation Drawer (all 8 pages) */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                  <BookOpen className="w-4 h-4" />
                </span>
                <span className="font-display font-bold text-base text-slate-900">
                  Daily GK Master
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPage(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-3 rounded-xl text-sm font-medium min-h-[44px] transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`w-5 h-5 ${
                          isActive ? 'text-blue-600' : 'text-slate-400'
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'daily-quiz' && (
                      <span className="font-mono-nums text-xs text-slate-500">
                        {dailyAnsweredCount}/{DAILY_QUESTION_LIMIT}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-100 bg-slate-50/70">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Midnight IST Reset</span>
                <span className="font-mono-nums font-semibold text-blue-700">
                  {countdownText}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
