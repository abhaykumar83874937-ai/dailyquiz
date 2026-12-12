import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Play,
  Search,
  Trash2,
} from 'lucide-react';
import { AppPage, QuizResult } from '../types/gk';
import { formatISTStringPretty } from '../utils/istTime';

interface HistoryPageProps {
  history: QuizResult[];
  onInspectResult: (resultId: string) => void;
  onDeleteResult: (resultId: string) => void;
  onNavigate: (page: AppPage) => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({
  history,
  onInspectResult,
  onDeleteResult,
  onNavigate,
}) => {
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | 'daily' | 'category'>(
    'all'
  );
  const [sortBy, setSortBy] = useState<'newest' | 'highest'>('newest');

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = history.filter((item) => {
      if (modeFilter !== 'all' && item.mode !== modeFilter) return false;
      if (!q) return true;
      const label =
        item.mode === 'daily'
          ? 'daily 50 gk quiz'
          : `${item.categoryLabel || ''} practice`;
      return (
        label.toLowerCase().includes(q) || item.istDate.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'highest') {
      return [...list].sort((a, b) => b.accuracyPercent - a.accuracyPercent);
    }
    return [...list].sort(
      (a, b) =>
        new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
    );
  }, [history, search, modeFilter, sortBy]);

  const totalAttempts = history.length;
  const avgAccuracy =
    totalAttempts > 0
      ? Math.round(
          history.reduce((sum, r) => sum + r.accuracyPercent, 0) / totalAttempts
        )
      : 0;
  const bestDaily = history
    .filter((r) => r.mode === 'daily')
    .reduce((max, r) => Math.max(max, r.correctCount), 0);

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Total Completed Quizzes</div>
          <div className="mt-1.5 font-mono-nums text-2xl font-bold text-slate-900">
            {totalAttempts}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Average Accuracy</div>
          <div className="mt-1.5 font-mono-nums text-2xl font-bold text-blue-700">
            {avgAccuracy}%
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Best Daily Quiz Score</div>
          <div className="mt-1.5 font-mono-nums text-2xl font-bold text-slate-900">
            {bestDaily}
            <span className="text-sm font-normal text-slate-400">/50</span>
          </div>
        </div>
      </section>

      {/* Filters Toolbar */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by date (YYYY-MM-DD) or category..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'daily', label: 'Daily 50' },
                { id: 'category', label: 'Topic Practice' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setModeFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  modeFilter === tab.id
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Sort quiz history"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'highest')}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="newest">Newest First</option>
            <option value="highest">Highest Accuracy</option>
          </select>
        </div>
      </section>

      {/* History List */}
      {filteredHistory.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-4">
          <Calendar className="w-8 h-8 text-blue-600 mx-auto" />
          <div className="space-y-1">
            <h3 className="font-display text-lg font-bold text-slate-900">
              {history.length === 0
                ? 'No Quiz Attempts Yet'
                : 'No Matching Attempts Found'}
            </h3>
            <p className="text-sm text-slate-500">
              {history.length === 0
                ? 'Your completed Daily Quizzes and Topic Practice sessions are automatically saved here.'
                : 'Try clearing your search or changing the mode filter.'}
            </p>
          </div>
          {history.length === 0 && (
            <button
              type="button"
              onClick={() => onNavigate('daily-quiz')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Daily Quiz</span>
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {filteredHistory.map((item) => (
            <div
              key={item.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="font-display font-bold text-base text-slate-900 truncate">
                    {item.mode === 'daily'
                      ? 'Daily 50-Question GK Quiz'
                      : `${item.categoryLabel} Practice`}
                  </span>
                </div>
                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                  <span>{formatISTStringPretty(item.istDate)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-nums">
                    {item.totalTimeSeconds}s elapsed
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-nums">
                    {item.correctCount} correct, {item.incorrectCount} wrong,{' '}
                    {item.timeoutCount} timed out
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                <div className="text-left sm:text-right">
                  <div className="font-mono-nums text-lg font-bold text-blue-700">
                    {item.correctCount}/{item.totalQuestions}
                  </div>
                  <div className="font-mono-nums text-xs text-slate-500">
                    {item.accuracyPercent}% accuracy
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectResult(item.id)}
                    className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold flex items-center gap-1.5 min-h-[40px]"
                  >
                    <span>Review</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteResult(item.id)}
                    aria-label="Delete quiz history entry"
                    className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 hover:bg-red-50 hover:border-red-200 hover:text-red-600 text-slate-400 flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
