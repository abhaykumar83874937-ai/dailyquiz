import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  Loader2,
  Play,
  RefreshCw,
  Trophy,
} from 'lucide-react';
import { CATEGORY_METADATA } from '../data/defaultQuestions';
import {
  AppPage,
  DailyQuizSession,
  GKCategory,
  LeaderboardEntry,
  Question,
  QuizResult,
  UserProfile,
} from '../types/gk';
import {
  formatCountdown,
  formatISTDateDisplay,
  formatISTStringPretty,
  getISTClockString,
  getMsUntilMidnightIST,
} from '../utils/istTime';
import {
  calculateStreakDays,
  computeCategoryAccuracy,
  DAILY_QUESTION_LIMIT,
} from '../utils/storage';

interface HomePageProps {
  questions: Question[];
  dailySession: DailyQuizSession;
  history: QuizResult[];
  profile: UserProfile;
  leaderboard: LeaderboardEntry[];
  aiLoading: boolean;
  aiError: string | null;
  aiSyncedToday: boolean;
  onRefreshAiQuestions: () => void;
  onNavigate: (page: AppPage) => void;
  onSelectCategory: (category: GKCategory) => void;
  onInspectResult: (resultId: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  questions,
  dailySession,
  history,
  profile,
  leaderboard,
  aiLoading,
  aiError,
  aiSyncedToday,
  onRefreshAiQuestions,
  onNavigate,
  onSelectCategory,
  onInspectResult,
}) => {
  const [countdown, setCountdown] = useState(() =>
    formatCountdown(getMsUntilMidnightIST())
  );
  const [istClock, setIstClock] = useState(() => getISTClockString());

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(formatCountdown(getMsUntilMidnightIST()));
      setIstClock(getISTClockString());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const answeredToday = dailySession.answers.length;
  const correctToday = dailySession.answers.filter(
    (a) => a.status === 'correct'
  ).length;
  const progressPct = Math.round((answeredToday / DAILY_QUESTION_LIMIT) * 100);
  const streakDays = calculateStreakDays(history);

  const totalAnsweredAll = history.reduce((sum, r) => sum + r.totalQuestions, 0);
  const totalCorrectAll = history.reduce((sum, r) => sum + r.correctCount, 0);
  const overallAccuracy =
    totalAnsweredAll > 0
      ? Math.round((totalCorrectAll / totalAnsweredAll) * 100)
      : 0;

  const sortedByPoints = [...leaderboard].sort(
    (a, b) => b.totalPoints - a.totalPoints
  );
  const userRank =
    sortedByPoints.findIndex((entry) => entry.isCurrentUser) + 1;

  const categoryStats = computeCategoryAccuracy(history);
  const recentQuizzes = history.slice(0, 4);
  const topPeers = sortedByPoints.slice(0, 4);

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Primary Daily Challenge Hero Banner */}
      <section className="rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-blue-800 text-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-blue-100">
              <span>{formatISTDateDisplay()}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">{istClock}</span>
              <span aria-hidden="true">·</span>
              <span>50 Questions Daily</span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-balance">
              {dailySession.completed
                ? `Today’s 50-Question Quiz Completed`
                : answeredToday > 0
                ? `Continue Today’s Daily GK Challenge`
                : `Welcome back, ${profile.name.split(' ')[0]}`}
            </h2>

            <p className="text-sm sm:text-base text-blue-100 leading-relaxed max-w-xl">
              {dailySession.completed
                ? `You scored ${correctToday} out of ${DAILY_QUESTION_LIMIT} today. Your daily quota resets automatically at Midnight IST.`
                : `Sharpen your general awareness with 50 curated questions across 8 core subjects. Each question carries a strict 15-second timer and instant explanation.`}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              {dailySession.completed ? (
                <button
                  type="button"
                  onClick={() => onNavigate('results')}
                  className="px-5 py-3 rounded-xl bg-white text-blue-700 hover:bg-blue-50 font-semibold text-sm transition-colors flex items-center gap-2 min-h-[44px] whitespace-nowrap"
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>View Today’s Score Report</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('daily-quiz')}
                  className="px-5 py-3 rounded-xl bg-white text-blue-700 hover:bg-blue-50 font-semibold text-sm transition-colors flex items-center gap-2 min-h-[44px] whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>
                    {answeredToday > 0
                      ? `Resume Question ${answeredToday + 1}/50`
                      : 'Start 50-Question Daily Quiz'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate('categories')}
                className="px-4 py-3 rounded-xl bg-blue-500/30 hover:bg-blue-500/45 border border-blue-400/40 text-white font-medium text-sm transition-colors min-h-[44px] whitespace-nowrap"
              >
                Browse 8 Categories
              </button>
            </div>
          </div>

          {/* Right Daily Progress Summary Box */}
          <div className="lg:w-72 rounded-xl bg-white/10 backdrop-blur-xs border border-white/15 p-5 space-y-4 shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-blue-100">
                Daily Progress
              </span>
              <span className="font-mono-nums text-lg font-bold text-white">
                {answeredToday}/{DAILY_QUESTION_LIMIT}
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-blue-950/40 overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="pt-2 border-t border-white/15 flex items-center justify-between text-xs text-blue-100">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Next Reset (IST)</span>
              </span>
              <span className="font-mono-nums font-semibold text-white">
                {countdown}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Daily AI Question Sync Bar */}
      {(aiLoading || aiError || aiSyncedToday || answeredToday === 0) && (
        <section className="rounded-2xl bg-white border border-slate-200 px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm min-w-0">
            {aiLoading ? (
              <>
                <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
                <span className="text-slate-700 font-medium">
                  Generating 50 fresh AI GK questions for today ({dailySession.istDate} IST)...
                </span>
              </>
            ) : aiError ? (
              <>
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="text-slate-700 truncate" title={aiError}>
                  AI Daily Sync unavailable: {aiError}
                </span>
              </>
            ) : aiSyncedToday ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-slate-700">
                  Today’s 50 questions were freshly generated by Gemini AI for{' '}
                  <span className="font-mono-nums font-semibold text-slate-900">
                    {dailySession.istDate}
                  </span>
                </span>
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-slate-700">
                  Daily questions rotate automatically each day at Midnight IST.
                </span>
              </>
            )}
          </div>

          {answeredToday === 0 && !dailySession.completed && (
            <button
              type="button"
              disabled={aiLoading}
              onClick={onRefreshAiQuestions}
              className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 disabled:opacity-50 text-blue-700 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto min-h-[36px]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
              <span>{aiLoading ? 'Generating...' : 'Refresh AI Set'}</span>
            </button>
          )}
        </section>
      )}

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Today’s Score</span>
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 font-mono-nums text-2xl sm:text-3xl font-bold text-slate-900">
            {correctToday}
            <span className="text-base font-normal text-slate-400">
              /{DAILY_QUESTION_LIMIT}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {dailySession.completed
              ? 'Daily limit completed'
              : `${DAILY_QUESTION_LIMIT - answeredToday} remaining today`}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Daily Streak</span>
            <Flame className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 font-mono-nums text-2xl sm:text-3xl font-bold text-slate-900">
            {streakDays}
            <span className="text-base font-normal text-slate-400 ml-1">
              {streakDays === 1 ? 'day' : 'days'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Consecutive IST completions
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Overall Accuracy</span>
            <Award className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 font-mono-nums text-2xl sm:text-3xl font-bold text-slate-900">
            {overallAccuracy}%
          </div>
          <p className="mt-1 text-xs text-slate-500 font-mono-nums">
            {totalCorrectAll}/{totalAnsweredAll} correct overall
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Leaderboard Rank</span>
            <Trophy className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 font-mono-nums text-2xl sm:text-3xl font-bold text-slate-900">
            #{userRank}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Out of {leaderboard.length} active learners
          </p>
        </div>
      </section>

      {/* 8 GK Categories Explorer */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900">
              GK Categories
            </h3>
            <p className="text-xs sm:text-sm text-slate-500">
              Explore all 8 subjects or launch a focused topic drill
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('categories')}
            className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <span>All Topics</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {CATEGORY_METADATA.map((cat) => {
            const count = questions.filter((q) => q.category === cat.name).length;
            const stat = categoryStats[cat.name];
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onSelectCategory(cat.name)}
                className="group text-left rounded-2xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-xs p-4 transition-all flex flex-col justify-between min-h-[116px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-semibold text-sm sm:text-base text-slate-900 group-hover:text-blue-700 transition-colors">
                      {cat.name}
                    </span>
                    <BookOpen className="w-4 h-4 text-slate-400 group-hover:text-blue-600 shrink-0" />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500 line-clamp-2">
                    {cat.shortDesc}
                  </p>
                </div>

                <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono-nums">{count} questions</span>
                  <span className="font-mono-nums font-medium text-blue-600">
                    {stat && stat.answered > 0
                      ? `${stat.accuracy}% acc`
                      : 'Practice'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom 2-Column Split: Recent History + Leaderboard Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Quiz History */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900">
                Recent Quiz Activity
              </h3>
              <p className="text-xs text-slate-500">
                Saved locally in your browser
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs sm:text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              View History
            </button>
          </div>

          {recentQuizzes.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-slate-600">
                No completed quizzes recorded yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('daily-quiz')}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
              >
                Take Today’s Daily Quiz
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentQuizzes.map((quiz) => (
                <button
                  key={quiz.id}
                  type="button"
                  onClick={() => onInspectResult(quiz.id)}
                  className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/80 px-2 -mx-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {quiz.mode === 'daily'
                        ? 'Daily 50 GK Quiz'
                        : `${quiz.categoryLabel} Practice`}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                      <span>{formatISTStringPretty(quiz.istDate)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-nums">
                        {quiz.totalTimeSeconds}s
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-nums text-sm font-bold text-blue-700">
                      {quiz.correctCount}/{quiz.totalQuestions}
                    </div>
                    <div className="font-mono-nums text-xs text-slate-500">
                      {quiz.accuracyPercent}%
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Top Standings Preview */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900">
                Top Standings
              </h3>
              <p className="text-xs text-slate-500">
                Ranked by cumulative points
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('leaderboard')}
              className="text-xs sm:text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              Full Board
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {topPeers.map((entry, idx) => (
              <div
                key={entry.id}
                className={`py-3.5 flex items-center justify-between gap-3 px-2 -mx-2 rounded-lg ${
                  entry.isCurrentUser ? 'bg-blue-50/70' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg font-mono-nums text-xs font-bold flex items-center justify-center shrink-0 ${
                      idx === 0
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {entry.name}
                      {entry.isCurrentUser && (
                        <span className="ml-1.5 text-xs font-medium text-blue-600">
                          (You)
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {entry.city} · {entry.streakDays}d streak
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono-nums text-sm font-bold text-slate-900">
                    {entry.totalPoints.toLocaleString()} pts
                  </div>
                  <div className="font-mono-nums text-xs text-slate-500">
                    Today: {entry.todayScore}/50
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
