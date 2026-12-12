import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Flame,
  RotateCcw,
  Save,
  Volume2,
  Zap,
} from 'lucide-react';
import { CATEGORY_METADATA } from '../data/defaultQuestions';
import { QuizResult, UserProfile } from '../types/gk';
import { formatISTStringPretty, getRecentISTDates } from '../utils/istTime';
import {
  calculateStreakDays,
  computeCategoryAccuracy,
} from '../utils/storage';

interface ProfilePageProps {
  profile: UserProfile;
  history: QuizResult[];
  onSaveProfile: (updated: UserProfile) => void;
  onClearHistory: () => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  profile,
  history,
  onSaveProfile,
  onClearHistory,
}) => {
  const [form, setForm] = useState<UserProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const recentDates = useMemo(() => getRecentISTDates(7), []);
  const completedDailySet = useMemo(
    () =>
      new Set(
        history.filter((r) => r.mode === 'daily').map((r) => r.istDate)
      ),
    [history]
  );

  const categoryStats = useMemo(
    () => computeCategoryAccuracy(history),
    [history]
  );

  const streakDays = calculateStreakDays(history);
  const totalQuestionsAnswered = history.reduce(
    (sum, r) => sum + r.totalQuestions,
    0
  );
  const totalCorrect = history.reduce((sum, r) => sum + r.correctCount, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      ...form,
      name: form.name.trim() || 'GK Learner',
      handle: form.handle.trim().replace(/^@/, '') || 'gk_learner',
      city: form.city.trim() || 'India',
      targetGoal: form.targetGoal.trim() || 'General Knowledge Mastery',
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handlePreferenceToggle = (
    key: 'soundEnabled' | 'autoAdvance',
    value: boolean
  ) => {
    const next = { ...form, [key]: value };
    setForm(next);
    onSaveProfile(next);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Form Card */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-5 sm:p-7 space-y-5"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Learner Profile
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Customize how your name and goals appear on the dashboard and
                leaderboard
              </p>
            </div>
            <span className="w-11 h-11 rounded-2xl bg-blue-600 text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
              {form.name
                .split(' ')
                .map((p) => p[0])
                .slice(0, 2)
                .join('')
                .toUpperCase() || 'GK'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Full Name
              </span>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Username Handle
              </span>
              <input
                type="text"
                required
                value={form.handle}
                onChange={(e) => setForm({ ...form, handle: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                City / Region
              </span>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Target Exam or Goal
              </span>
              <select
                value={form.targetGoal}
                onChange={(e) =>
                  setForm({ ...form, targetGoal: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="UPSC & Civil Services">
                  UPSC & Civil Services
                </option>
                <option value="SSC CGL & CHSL">SSC CGL & CHSL</option>
                <option value="Banking & RBI Exams">Banking & RBI Exams</option>
                <option value="Railways & State PSC">
                  Railways & State PSC
                </option>
                <option value="General Knowledge Mastery">
                  General Knowledge Mastery
                </option>
              </select>
            </label>
          </div>

          <div className="pt-2 flex items-center justify-between gap-4">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 min-h-[44px]"
            >
              {savedNotice ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Profile Saved</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Preferences & Stats Summary */}
        <div className="space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Quiz Preferences
            </h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 py-2 border-b border-slate-100">
                <div className="flex items-start gap-2.5">
                  <Volume2 className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Sound Effects
                    </div>
                    <div className="text-xs text-slate-500">
                      Audio feedback on answer & timer
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.soundEnabled}
                  onClick={() =>
                    handlePreferenceToggle('soundEnabled', !form.soundEnabled)
                  }
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                    form.soundEnabled ? 'bg-blue-600' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                      form.soundEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 py-2">
                <div className="flex items-start gap-2.5">
                  <Zap className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Auto-Advance
                    </div>
                    <div className="text-xs text-slate-500">
                      Move to next question after 2.4s
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.autoAdvance}
                  onClick={() =>
                    handlePreferenceToggle('autoAdvance', !form.autoAdvance)
                  }
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                    form.autoAdvance ? 'bg-blue-600' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                      form.autoAdvance ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Lifetime Summary
            </h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-slate-50">
                <div className="text-xs text-slate-500">Questions Solved</div>
                <div className="font-mono-nums text-xl font-bold text-slate-900 mt-0.5">
                  {totalQuestionsAnswered}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <div className="text-xs text-slate-500">Correct Total</div>
                <div className="font-mono-nums text-xl font-bold text-blue-700 mt-0.5">
                  {totalCorrect}
                </div>
              </div>
            </div>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-xs font-semibold text-slate-600 transition-colors flex items-center justify-center gap-2 min-h-[40px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Quiz History & Local Progress</span>
              </button>
            ) : (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 space-y-2.5">
                <p className="text-xs text-red-800 font-medium">
                  This removes all saved quiz results and resets today’s
                  session. Continue?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearHistory();
                      setConfirmReset(false);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                  >
                    Yes, Clear All
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 7-Day IST Streak Calendar & Category Mastery */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                7-Day IST Consistency
              </h3>
              <p className="text-xs text-slate-500">
                Complete 50/50 Daily Quiz before Midnight IST
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono-nums text-sm font-bold text-blue-700">
              <Flame className="w-4 h-4" />
              {streakDays}d streak
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 pt-2">
            {recentDates.map((dateStr) => {
              const done = completedDailySet.has(dateStr);
              const dayNum = dateStr.split('-')[2];
              return (
                <div
                  key={dateStr}
                  title={formatISTStringPretty(dateStr)}
                  className={`rounded-xl border p-2.5 flex flex-col items-center justify-center gap-1.5 ${
                    done
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  <span className="font-mono-nums text-xs font-bold">
                    {dayNum}
                  </span>
                  {done ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-slate-300" />
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-slate-900">
            Category Mastery
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {CATEGORY_METADATA.map((cat) => {
              const stat = categoryStats[cat.name];
              return (
                <div key={cat.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      {cat.name}
                    </span>
                    <span className="font-mono-nums text-slate-500">
                      {stat.answered > 0 ? `${stat.accuracy}%` : '—'}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all duration-300"
                      style={{ width: `${stat.accuracy}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
