import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  History,
  Play,
  XCircle,
} from 'lucide-react';
import { AppPage, GKCategory, QuizResult } from '../types/gk';
import { formatISTStringPretty } from '../utils/istTime';

interface ResultsPageProps {
  result: QuizResult | null;
  onNavigate: (page: AppPage) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const ResultsPage: React.FC<ResultsPageProps> = ({
  result,
  onNavigate,
}) => {
  const [filter, setFilter] = useState<'all' | 'correct' | 'incorrect' | 'timeout'>(
    'all'
  );
  const [copied, setCopied] = useState(false);

  const categoryBreakdown = useMemo(() => {
    if (!result) return [];
    const map = new Map<GKCategory, { total: number; correct: number }>();
    for (const ans of result.answers) {
      const prev = map.get(ans.category) || { total: 0, correct: 0 };
      map.set(ans.category, {
        total: prev.total + 1,
        correct: prev.correct + (ans.status === 'correct' ? 1 : 0),
      });
    }
    return Array.from(map.entries()).map(([category, data]) => ({
      category,
      ...data,
      pct: Math.round((data.correct / data.total) * 100),
    }));
  }, [result]);

  if (!result) {
    return (
      <div className="max-w-xl mx-auto rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900">
          No Quiz Results Selected Yet
        </h2>
        <p className="text-sm text-slate-600">
          Complete today’s 50-question Daily Quiz or a Category Practice quiz to
          view your detailed score breakdown and answer explanations here.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('daily-quiz')}
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 min-h-[44px]"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Daily Quiz</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold flex items-center justify-center gap-2 min-h-[44px]"
          >
            <History className="w-4 h-4" />
            <span>View Quiz History</span>
          </button>
        </div>
      </div>
    );
  }

  const filteredAnswers = result.answers.filter((a) =>
    filter === 'all' ? true : a.status === filter
  );

  const handleCopySummary = async () => {
    const title =
      result.mode === 'daily'
        ? `Daily GK Master (${result.istDate} IST)`
        : `Daily GK Master · ${result.categoryLabel} Practice`;
    const summaryText = `${title}\nScore: ${result.correctCount}/${result.totalQuestions} (${result.accuracyPercent}%)\nCorrect: ${result.correctCount} | Incorrect: ${result.incorrectCount} | Timed Out: ${result.timeoutCount}\nTotal Time: ${result.totalTimeSeconds}s`;
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary Header Card */}
      <section className="rounded-2xl bg-gradient-to-br from-blue-700 to-blue-800 text-white p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="text-xs sm:text-sm text-blue-100">
              {result.mode === 'daily'
                ? 'Daily 50 GK Assessment'
                : `${result.categoryLabel} Topic Practice`}{' '}
              · {formatISTStringPretty(result.istDate)}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold font-mono-nums">
              {result.correctCount} / {result.totalQuestions} Correct
            </h2>
            <p className="text-sm text-blue-100">
              Accuracy: <span className="font-mono-nums font-semibold text-white">{result.accuracyPercent}%</span>{' '}
              · Total Time: <span className="font-mono-nums font-semibold text-white">{result.totalTimeSeconds}s</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopySummary}
              className="px-4 py-2.5 rounded-xl bg-white text-blue-700 hover:bg-blue-50 text-xs sm:text-sm font-semibold flex items-center gap-2 min-h-[42px]"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Summary Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Share Score Summary</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="px-4 py-2.5 rounded-xl bg-blue-600/40 border border-blue-400/40 hover:bg-blue-600/60 text-white text-xs sm:text-sm font-semibold min-h-[42px]"
            >
              All Attempts
            </button>
          </div>
        </div>
      </section>

      {/* 4 Breakdown Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
          <div className="text-xs text-slate-500">Accuracy Rate</div>
          <div className="mt-1.5 font-mono-nums text-2xl font-bold text-blue-700">
            {result.accuracyPercent}%
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
          <div className="text-xs text-slate-500">Correct Answers</div>
          <div className="mt-1.5 font-mono-nums text-2xl font-bold text-emerald-600">
            {result.correctCount}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
          <div className="text-xs text-slate-500">Incorrect Answers</div>
          <div className="mt-1.5 font-mono-nums text-2xl font-bold text-red-600">
            {result.incorrectCount}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
          <div className="text-xs text-slate-500">Timed Out (15s)</div>
          <div className="mt-1.5 font-mono-nums text-2xl font-bold text-amber-600">
            {result.timeoutCount}
          </div>
        </div>
      </section>

      {/* Category Breakdown */}
      {categoryBreakdown.length > 1 && (
        <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-slate-900">
            Subject-Wise Performance
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categoryBreakdown.map((item) => (
              <div key={item.category} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    {item.category}
                  </span>
                  <span className="font-mono-nums text-slate-500">
                    {item.correct}/{item.total} ({item.pct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Question-by-Question Review */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-slate-900">
            Detailed Question Review
          </h3>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            {(
              [
                { id: 'all', label: `All (${result.answers.length})` },
                { id: 'correct', label: `Correct (${result.correctCount})` },
                { id: 'incorrect', label: `Incorrect (${result.incorrectCount})` },
                { id: 'timeout', label: `Timeout (${result.timeoutCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors min-h-[34px] ${
                  filter === tab.id
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredAnswers.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
            No questions match this filter.
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredAnswers.map((ans, index) => (
              <div
                key={`${ans.questionId}-${index}`}
                className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    {ans.category} ·{' '}
                    <span className="font-mono-nums">{ans.timeSpentSeconds}s</span>
                  </span>

                  {ans.status === 'correct' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Correct</span>
                    </span>
                  ) : ans.status === 'timeout' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>Timed Out</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Incorrect</span>
                    </span>
                  )}
                </div>

                <h4 className="font-display font-semibold text-base text-slate-900">
                  {ans.questionText}
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
                  <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-700">
                    <span className="text-slate-400 mr-1.5">Your Answer:</span>
                    <span className="font-medium">
                      {ans.selectedIndex !== null
                        ? `${OPTION_LETTERS[ans.selectedIndex]}. ${
                            ans.options[ans.selectedIndex]
                          }`
                        : 'No option selected (Time expired)'}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200 text-emerald-950">
                    <span className="text-emerald-700 mr-1.5">
                      Correct Answer:
                    </span>
                    <span className="font-semibold">
                      {OPTION_LETTERS[ans.correctIndex]}.{' '}
                      {ans.options[ans.correctIndex]}
                    </span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pt-1">
                  <span className="font-semibold text-slate-800">
                    Explanation:{' '}
                  </span>
                  {ans.explanation}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
