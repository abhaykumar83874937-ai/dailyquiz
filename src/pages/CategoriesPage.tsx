import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Play,
  XCircle,
} from 'lucide-react';
import { CATEGORY_METADATA } from '../data/defaultQuestions';
import {
  GKCategory,
  Question,
  QuizAnswerRecord,
  QuizResult,
  UserProfile,
} from '../types/gk';
import { getISTDateString } from '../utils/istTime';
import { playFeedbackSound } from '../utils/sound';
import { computeCategoryAccuracy } from '../utils/storage';

interface CategoriesPageProps {
  questions: Question[];
  history: QuizResult[];
  profile: UserProfile;
  selectedCategory: GKCategory | null;
  onSelectCategory: (category: GKCategory | null) => void;
  onSaveCategoryResult: (result: QuizResult) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const CategoriesPage: React.FC<CategoriesPageProps> = ({
  questions,
  history,
  profile,
  selectedCategory,
  onSelectCategory,
  onSaveCategoryResult,
}) => {
  const [viewMode, setViewMode] = useState<'browse' | 'practice'>('browse');
  const [revealedMap, setRevealedMap] = useState<Record<string, boolean>>({});
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [practiceAnswers, setPracticeAnswers] = useState<QuizAnswerRecord[]>([]);
  const [currentFeedback, setCurrentFeedback] =
    useState<QuizAnswerRecord | null>(null);

  const categoryAccuracy = useMemo(
    () => computeCategoryAccuracy(history),
    [history]
  );

  const categoryQuestions = useMemo(() => {
    if (!selectedCategory) return [];
    return questions.filter((q) => q.category === selectedCategory);
  }, [questions, selectedCategory]);

  const startPractice = () => {
    if (categoryQuestions.length === 0) return;
    setPracticeIndex(0);
    setPracticeAnswers([]);
    setCurrentFeedback(null);
    setViewMode('practice');
  };

  const handlePracticeSelect = (optionIdx: number) => {
    if (currentFeedback) return;
    const q = categoryQuestions[practiceIndex];
    if (!q) return;

    const isCorrect = optionIdx === q.correctIndex;
    playFeedbackSound(isCorrect ? 'correct' : 'incorrect', profile.soundEnabled);

    const record: QuizAnswerRecord = {
      questionId: q.id,
      questionText: q.question,
      category: q.category,
      options: q.options,
      correctIndex: q.correctIndex,
      selectedIndex: optionIdx,
      status: isCorrect ? 'correct' : 'incorrect',
      timeSpentSeconds: 5,
      explanation: q.explanation,
    };
    setCurrentFeedback(record);
  };

  const handlePracticeNext = () => {
    if (!currentFeedback) return;
    const nextAnswers = [...practiceAnswers, currentFeedback];
    if (practiceIndex + 1 >= categoryQuestions.length) {
      playFeedbackSound('complete', profile.soundEnabled);
      const correctCount = nextAnswers.filter(
        (a) => a.status === 'correct'
      ).length;
      const result: QuizResult = {
        id: `cat-${Date.now()}`,
        mode: 'category',
        categoryLabel: selectedCategory || undefined,
        istDate: getISTDateString(),
        completedAt: new Date().toISOString(),
        totalQuestions: nextAnswers.length,
        correctCount,
        incorrectCount: nextAnswers.length - correctCount,
        timeoutCount: 0,
        accuracyPercent: Math.round((correctCount / nextAnswers.length) * 100),
        totalTimeSeconds: nextAnswers.reduce((s, a) => s + a.timeSpentSeconds, 0),
        answers: nextAnswers,
      };
      setCurrentFeedback(null);
      setViewMode('browse');
      onSaveCategoryResult(result);
      return;
    }

    setPracticeAnswers(nextAnswers);
    setPracticeIndex((i) => i + 1);
    setCurrentFeedback(null);
  };

  // Category Grid Overview
  if (!selectedCategory) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              All 8 GK Categories
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Study questions with explanations or run a topic practice drill
              without affecting your Daily 50/50 quota.
            </p>
          </div>
          <div className="font-mono-nums text-sm font-semibold text-blue-700 shrink-0">
            {questions.length} Total Questions
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CATEGORY_METADATA.map((cat) => {
            const count = questions.filter((q) => q.category === cat.name).length;
            const stat = categoryAccuracy[cat.name];
            return (
              <div
                key={cat.name}
                className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between space-y-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-9 h-9 rounded-xl ${cat.accentBg} ${cat.accentText} flex items-center justify-center`}
                    >
                      <BookOpen className="w-4 h-4" />
                    </span>
                    <span className="font-mono-nums text-xs text-slate-500">
                      {count} Qs
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-900 mt-3.5">
                    {cat.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
                    {cat.shortDesc}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Your Accuracy</span>
                    <span className="font-mono-nums font-semibold text-slate-900">
                      {stat.answered > 0
                        ? `${stat.accuracy}% (${stat.correct}/${stat.answered})`
                        : 'Not attempted'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('browse');
                      setRevealedMap({});
                      onSelectCategory(cat.name);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors min-h-[42px]"
                  >
                    Open {cat.name}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Active Category Practice Mode
  if (viewMode === 'practice') {
    const q = categoryQuestions[practiceIndex];
    if (!q) return null;

    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setViewMode('browse')}
            className="flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Exit {selectedCategory} Practice</span>
          </button>
          <span className="font-mono-nums text-sm font-semibold text-blue-700">
            {practiceIndex + 1} / {categoryQuestions.length}
          </span>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-8 space-y-6">
          <div className="text-xs font-medium text-slate-500">
            {selectedCategory} · {q.difficulty} · Topic Practice
          </div>

          <h2 className="font-display text-lg sm:text-2xl font-bold text-slate-900 leading-snug">
            {q.question}
          </h2>

          <div className="space-y-3">
            {q.options.map((opt, idx) => {
              const revealed = Boolean(currentFeedback);
              const isCorrect = idx === q.correctIndex;
              const isSelected = currentFeedback?.selectedIndex === idx;

              let style =
                'border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/40 text-slate-800';
              if (revealed) {
                if (isCorrect) {
                  style = 'border-emerald-500 bg-emerald-50/70 text-emerald-950';
                } else if (isSelected) {
                  style = 'border-red-400 bg-red-50/70 text-red-950';
                } else {
                  style = 'border-slate-200 bg-slate-50 text-slate-400';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={revealed}
                  onClick={() => handlePracticeSelect(idx)}
                  className={`w-full min-h-[52px] px-4 py-3 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${style}`}
                >
                  <span className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 font-mono-nums text-xs font-bold flex items-center justify-center shrink-0">
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="text-sm sm:text-base font-medium">{opt}</span>
                  </span>
                  {revealed && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                  {revealed && isSelected && !isCorrect && (
                    <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {currentFeedback && (
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-4 text-sm text-slate-700">
                <span className="font-semibold text-blue-900">Explanation: </span>
                {q.explanation}
              </div>
              <button
                type="button"
                onClick={handlePracticeNext}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 min-h-[46px]"
              >
                <span>
                  {practiceIndex + 1 >= categoryQuestions.length
                    ? 'Finish Practice & View Score'
                    : 'Next Question'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Category Detail & Study Browser
  const stat = categoryAccuracy[selectedCategory];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <button
          type="button"
          onClick={() => onSelectCategory(null)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 min-h-[40px] self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All 8 Categories</span>
        </button>

        {categoryQuestions.length > 0 && (
          <button
            type="button"
            onClick={startPractice}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 min-h-[44px]"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>
              Practice {selectedCategory} ({categoryQuestions.length} Qs)
            </span>
          </button>
        )}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            {selectedCategory}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {categoryQuestions.length} curated questions · Accuracy:{' '}
            <span className="font-mono-nums font-semibold text-slate-800">
              {stat.answered > 0 ? `${stat.accuracy}%` : 'No attempts yet'}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const allOpen = categoryQuestions.every((q) => revealedMap[q.id]);
            const next: Record<string, boolean> = {};
            if (!allOpen) {
              categoryQuestions.forEach((q) => {
                next[q.id] = true;
              });
            }
            setRevealedMap(next);
          }}
          className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-medium text-slate-700 min-h-[40px] self-start sm:self-auto"
        >
          {categoryQuestions.every((q) => revealedMap[q.id])
            ? 'Hide All Answers'
            : 'Reveal All Answers'}
        </button>
      </div>

      {categoryQuestions.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-600">
          No questions found in this category. Add questions from the Admin Panel.
        </div>
      ) : (
        <div className="space-y-4">
          {categoryQuestions.map((q, idx) => {
            const isOpen = Boolean(revealedMap[q.id]);
            return (
              <div
                key={q.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs text-slate-500 font-mono-nums">
                      #{idx + 1} · {q.difficulty}
                    </div>
                    <h3 className="font-display font-semibold text-base text-slate-900">
                      {q.question}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setRevealedMap((prev) => ({
                        ...prev,
                        [q.id]: !prev[q.id],
                      }))
                    }
                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 shrink-0 min-h-[38px]"
                  >
                    {isOpen ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Answer</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                  {q.options.map((opt, optIdx) => {
                    const isCorrect = isOpen && optIdx === q.correctIndex;
                    return (
                      <div
                        key={optIdx}
                        className={`px-3.5 py-2.5 rounded-xl border ${
                          isCorrect
                            ? 'border-emerald-400 bg-emerald-50/70 text-emerald-950 font-semibold'
                            : 'border-slate-100 bg-slate-50/70 text-slate-700'
                        }`}
                      >
                        <span className="font-mono-nums text-xs text-slate-400 mr-2">
                          {OPTION_LETTERS[optIdx]}.
                        </span>
                        {opt}
                      </div>
                    );
                  })}
                </div>

                {isOpen && (
                  <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-3.5 text-sm text-slate-700">
                    <span className="font-semibold text-blue-900">
                      Explanation:{' '}
                    </span>
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
