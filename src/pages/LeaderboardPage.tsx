import React, { useMemo, useState } from 'react';
import { Award, Flame, Medal, Trophy } from 'lucide-react';
import { AppPage, LeaderboardEntry } from '../types/gk';
import { formatISTDateDisplay } from '../utils/istTime';

interface LeaderboardPageProps {
  entries: LeaderboardEntry[];
  onNavigate: (page: AppPage) => void;
}

export const LeaderboardPage: React.FC<LeaderboardPageProps> = ({
  entries,
  onNavigate,
}) => {
  const [metric, setMetric] = useState<'points' | 'today' | 'streak'>('points');

  const sortedEntries = useMemo(() => {
    return [...entries].sort((a, b) => {
      if (metric === 'today') {
        if (b.todayScore !== a.todayScore) return b.todayScore - a.todayScore;
        return b.totalPoints - a.totalPoints;
      }
      if (metric === 'streak') {
        if (b.streakDays !== a.streakDays) return b.streakDays - a.streakDays;
        return b.totalPoints - a.totalPoints;
      }
      return b.totalPoints - a.totalPoints;
    });
  }, [entries, metric]);

  const currentUserRank =
    sortedEntries.findIndex((e) => e.isCurrentUser) + 1;
  const currentUser = sortedEntries.find((e) => e.isCurrentUser);
  const topThree = sortedEntries.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Header & Metric Tabs */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            GK Master Leaderboard
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {formatISTDateDisplay()} · Your current rank is{' '}
            <span className="font-mono-nums font-bold text-blue-700">
              #{currentUserRank}
            </span>{' '}
            with{' '}
            <span className="font-mono-nums font-semibold text-slate-800">
              {currentUser?.totalPoints.toLocaleString() || 0} pts
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start md:self-auto">
          {(
            [
              { id: 'points', label: 'All-Time Points' },
              { id: 'today', label: 'Today (IST)' },
              { id: 'streak', label: 'Daily Streak' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMetric(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors min-h-[36px] ${
                metric === tab.id
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Top 3 Podium Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {topThree.map((entry, idx) => (
          <div
            key={entry.id}
            className={`rounded-2xl border p-5 flex flex-col justify-between space-y-4 ${
              entry.isCurrentUser
                ? 'bg-blue-50/70 border-blue-300'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`w-9 h-9 rounded-xl font-mono-nums text-sm font-bold flex items-center justify-center ${
                  idx === 0
                    ? 'bg-blue-600 text-white'
                    : idx === 1
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                #{idx + 1}
              </span>
              {idx === 0 ? (
                <Trophy className="w-5 h-5 text-blue-600" />
              ) : idx === 1 ? (
                <Medal className="w-5 h-5 text-blue-500" />
              ) : (
                <Award className="w-5 h-5 text-slate-400" />
              )}
            </div>

            <div>
              <div className="font-display text-lg font-bold text-slate-900 truncate">
                {entry.name}
                {entry.isCurrentUser && (
                  <span className="ml-1.5 text-xs font-semibold text-blue-600">
                    (You)
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                @{entry.handle} · {entry.city}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-xs">
              <div>
                <span className="text-slate-400 block">Points</span>
                <span className="font-mono-nums font-bold text-slate-900">
                  {entry.totalPoints.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Today</span>
                <span className="font-mono-nums font-bold text-blue-700">
                  {entry.todayScore}/50
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Streak</span>
                <span className="font-mono-nums font-bold text-slate-900">
                  {entry.streakDays}d
                </span>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Full Rankings Table */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                <th className="py-3.5 px-4 sm:px-6">Rank</th>
                <th className="py-3.5 px-4">Learner</th>
                <th className="py-3.5 px-4 text-right">Today (IST)</th>
                <th className="py-3.5 px-4 text-right hidden sm:table-cell">
                  Best Acc
                </th>
                <th className="py-3.5 px-4 text-right hidden md:table-cell">
                  Streak
                </th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Total Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {sortedEntries.map((entry, idx) => (
                <tr
                  key={entry.id}
                  className={
                    entry.isCurrentUser
                      ? 'bg-blue-50/80 font-medium'
                      : 'hover:bg-slate-50/60'
                  }
                >
                  <td className="py-3.5 px-4 sm:px-6 font-mono-nums font-bold text-slate-700">
                    #{idx + 1}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900">
                      {entry.name}
                      {entry.isCurrentUser && (
                        <span className="ml-2 text-xs font-semibold text-blue-600">
                          You
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      {entry.city} · {entry.quizzesCompleted} quizzes
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-nums font-semibold text-blue-700">
                    {entry.todayScore}/50
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-nums text-slate-700 hidden sm:table-cell">
                    {entry.bestAccuracy}%
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-nums text-slate-700 hidden md:table-cell">
                    <span className="inline-flex items-center gap-1 justify-end">
                      <Flame className="w-3.5 h-3.5 text-blue-600" />
                      {entry.streakDays}d
                    </span>
                  </td>
                  <td className="py-3.5 px-4 sm:px-6 text-right font-mono-nums font-bold text-slate-900">
                    {entry.totalPoints.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-4 bg-slate-50/60 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            Earn 10 points per correct answer plus 25 bonus points for every
            completed 50-question Daily Quiz.
          </span>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="text-blue-600 hover:text-blue-700 font-semibold self-start sm:self-auto whitespace-nowrap"
          >
            Update Display Name in Profile
          </button>
        </div>
      </section>
    </div>
  );
};
