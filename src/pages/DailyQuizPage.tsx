import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  Play,
  RefreshCw,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  AppPage,
  DailyQuizSession,
  Question,
  QuizAnswerRecord,
  QuizResult,
  UserProfile,
} from '../types/gk';
import {
  formatCountdown,
  formatISTDateDisplay,
  getISTDateString,
  getMsUntilMidnightIST,
} from '../utils/istTime';
import { playFeedbackSound } from '../utils/sound';
import { DAILY_QUESTION_LIMIT } from '../utils/storage';

interface DailyQuizPageProps {
  questions: Question[];
  dailySession: DailyQuizSession;
  profile: UserProfile;
  aiLoading: boolean;
  aiError: string | null;
  aiSyncedToday: boolean;
  onRefreshAiQuestions: () => void;
  onUpdateSession: (session: DailyQuizSession) => void;
  onCompleteDailyQuiz: (result: QuizResult) => void;
  onToggleSound: () => void;
  onNavigate: (page: AppPage) => void;
}

const QUESTION_DURATION_SECONDS = 15;
const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const DailyQuizPage: React.FC<DailyQuizPageProps> = ({
  questions,
  dailySession,
  profile,
  aiLoading,
  aiError,
  aiSyncedToday,
  onRefreshAiQuestions,
  onUpdateSession,
  onCompleteDailyQuiz,
  onToggleSound,
  onNavigate,
}) => {
  const [hasEnteredQuiz, setHasEnteredQuiz] = useState<boolean>(
    dailySession.answers.length > 0 && !dailySession.completed
  );
  const [timeLeft, setTimeLeft] = useState<number>(QUESTION_DURATION_SECONDS);
  const [revealedRecord, setRevealedRecord] = useState<QuizAnswerRecord | null>(
    null
  );
  const [midnightCountdown, setMidnightCountdown] = useState<string>(() =>
    formatCountdown(getMsUntilMidnightIST())
  );

  const sessionQuestions = useMemo(() => {
    const qMap = new Map(questions.map((q) => [q.id, q]));
    return dailySession.questionIds
      .map((id) => qMap.get(id))
      .filter((q): q is Question => Boolean(q))
      .slice(0, DAILY_QUESTION_LIMIT);
  }, [questions, dailySession.questionIds]);

  const currentQuestionIndex = dailySession.answers.length;
  const activeQuestion =
    currentQuestionIndex < sessionQuestions.length
      ? sessionQuestions[currentQuestionIndex]
      : null;

  const isDailyLimitReached =
    dailySession.completed ||
    dailySession.answers.length >= DAILY_QUESTION_LIMIT;

  // Live Midnight IST countdown ticker
  useEffect(() => {
    const id = window.setInterval(() => {
      setMidnightCountdown(formatCountdown(getMsUntilMidnightIST()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Refs to avoid stale closures inside timer & keyboard handlers
  const activeQuestionRef = useRef(activeQuestion);
  activeQuestionRef.current = activeQuestion;
  const revealedRef = useRef(revealedRecord);
  revealedRef.current = revealedRecord;
  const dailySessionRef = useRef(dailySession);
  dailySessionRef.current = dailySession;

  const commitAnswer = useCallback(
    (selectedIndex: number | null, spentSeconds: number) => {
      const q = activeQuestionRef.current;
      if (!q || revealedRef.current) return;

      // Enforce strict 50-question daily limit
      if (dailySessionRef.current.answers.length >= DAILY_QUESTION_LIMIT) {
        return;
      }

      const isTimeout = selectedIndex === null;
      const isCorrect = selectedIndex === q.correctIndex;
      const status = isTimeout
        ? 'timeout'
        : isCorrect
        ? 'correct'
        : 'incorrect';

      playFeedbackSound(
        isCorrect ? 'correct' : 'incorrect',
        profile.soundEnabled
      );

      const record: QuizAnswerRecord = {
        questionId: q.id,
        questionText: q.question,
        category: q.category,
        options: q.options,
        correctIndex: q.correctIndex,
        selectedIndex,
        status,
        timeSpentSeconds: Math.min(QUESTION_DURATION_SECONDS, Math.max(1, spentSeconds)),
        explanation: q.explanation,
      };

      setRevealedRecord(record);
    },
    [profile.soundEnabled]
  );

  // 15-second per-question countdown
  useEffect(() => {
    if (!hasEnteredQuiz || isDailyLimitReached || revealedRecord || !activeQuestion) {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          commitAnswer(null, QUESTION_DURATION_SECONDS);
          return 0;
        }
        if (prev <= 4) {
          playFeedbackSound('tick', profile.soundEnabled);
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    hasEnteredQuiz,
    isDailyLimitReached,
    revealedRecord,
    activeQuestion,
    commitAnswer,
    profile.soundEnabled,
  ]);

  const handleAdvance = useCallback(() => {
    if (!revealedRecord) return;

    const updatedAnswers = [...dailySession.answers, revealedRecord].slice(
      0,
      DAILY_QUESTION_LIMIT
    );
    const totalNeeded = Math.min(DAILY_QUESTION_LIMIT, sessionQuestions.length);
    const finished = updatedAnswers.length >= totalNeeded;

    if (finished) {
      playFeedbackSound('complete', profile.soundEnabled);
      const correctCount = updatedAnswers.filter(
        (a) => a.status === 'correct'
      ).length;
      const incorrectCount = updatedAnswers.filter(
        (a) => a.status === 'incorrect'
      ).length;
      const timeoutCount = updatedAnswers.filter(
        (a) => a.status === 'timeout'
      ).length;
      const totalTimeSeconds = updatedAnswers.reduce(
        (sum, a) => sum + a.timeSpentSeconds,
        0
      );
      const resultId = `daily-${dailySession.istDate}-${Date.now()}`;

      const finalResult: QuizResult = {
        id: resultId,
        mode: 'daily',
        istDate: dailySession.istDate || getISTDateString(),
        completedAt: new Date().toISOString(),
        totalQuestions: updatedAnswers.length,
        correctCount,
        incorrectCount,
        timeoutCount,
        accuracyPercent: Math.round((correctCount / updatedAnswers.length) * 100),
        totalTimeSeconds,
        answers: updatedAnswers,
      };

      const completedSession: DailyQuizSession = {
        ...dailySession,
        answers: updatedAnswers,
        currentIndex: updatedAnswers.length - 1,
        completed: true,
        resultId,
      };

      setRevealedRecord(null);
      onUpdateSession(completedSession);
      onCompleteDailyQuiz(finalResult);
      return;
    }

    const nextSession: DailyQuizSession = {
      ...dailySession,
      answers: updatedAnswers,
      currentIndex: updatedAnswers.length,
      completed: false,
    };

    setRevealedRecord(null);
    setTimeLeft(QUESTION_DURATION_SECONDS);
    onUpdateSession(nextSession);
  }, [
    revealedRecord,
    dailySession,
    sessionQuestions.length,
    profile.soundEnabled,
    onUpdateSession,
    onCompleteDailyQuiz,
  ]);

  // Optional auto-advance after explanation reveal if enabled in Profile
  useEffect(() => {
    if (!revealedRecord || !profile.autoAdvance) return;
    const timeout = window.setTimeout(() => {
      handleAdvance();
    }, 2400);
    return () => window.clearTimeout(timeout);
  }, [revealedRecord, profile.autoAdvance, handleAdvance]);

  // Keyboard shortcuts: 1-4 / A-D to answer, Enter/Space to advance
  useEffect(() => {
    if (!hasEnteredQuiz || isDailyLimitReached) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (!revealedRef.current) {
        const keyMap: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
          a: 0,
          b: 1,
          c: 2,
          d: 3,
        };
        const idx = keyMap[e.key.toLowerCase()];
        if (idx !== undefined) {
          e.preventDefault();
          commitAnswer(idx, QUESTION_DURATION_SECONDS - timeLeft);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasEnteredQuiz, isDailyLimitReached, commitAnswer, handleAdvance, timeLeft]);

  // 1. Daily Limit Completed Screen (Prevents > 50 questions/day)
  if (isDailyLimitReached) {
    const correctCount = dailySession.answers.filter(
      (a) => a.status === 'correct'
    ).length;
    const incorrectCount = dailySession.answers.filter(
      (a) => a.status === 'incorrect'
    ).length;
    const timeoutCount = dailySession.answers.filter(
      (a) => a.status === 'timeout'
    ).length;
    const accuracy =
      dailySession.answers.length > 0
        ? Math.round((correctCount / dailySession.answers.length) * 100)
        : 0;

    return (
      <div className="max-w-2xl mx-auto">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 text-center space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-blue-700">
              Daily Quota Complete · {formatISTDateDisplay()}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              50/50 Daily Questions Completed
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              To keep daily streaks fair and focused, Daily GK Master allows a
              maximum of 50 Daily Quiz questions per IST calendar day.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 py-4 border-y border-slate-100">
            <div>
              <div className="text-xs text-slate-500">Score</div>
              <div className="font-mono-nums text-xl font-bold text-blue-700 mt-0.5">
                {correctCount}/50
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Accuracy</div>
              <div className="font-mono-nums text-xl font-bold text-slate-900 mt-0.5">
                {accuracy}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Wrong / Timeout</div>
              <div className="font-mono-nums text-xl font-bold text-slate-900 mt-0.5">
                {incorrectCount + timeoutCount}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-4 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span className="text-xs sm:text-sm text-slate-700 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              <span>Next 50 questions unlock at Midnight IST</span>
            </span>
            <span className="font-mono-nums text-base font-bold text-blue-700">
              {midnightCountdown}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('results')}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 min-h-[44px]"
            >
              <BarChart3 className="w-4 h-4" />
              <span>Review Today’s Answers</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('categories')}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold transition-colors min-h-[44px]"
            >
              Practice by Category
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. Pre-Start Briefing Screen (before entering active timer)
  if (!hasEnteredQuiz) {
    const answered = dailySession.answers.length;
    return (
      <div className="max-w-2xl mx-auto">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-blue-600">
              {formatISTDateDisplay()} · Daily Assessment
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Daily 50-Question GK Quiz
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Test your knowledge across History, Geography, Science, Indian
              Polity, Sports, Current Affairs, World GK, and Computer Knowledge.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 py-4 border-y border-slate-100">
            <div className="p-3.5 rounded-xl bg-slate-50">
              <div className="text-xs text-slate-500">Total Questions</div>
              <div className="font-mono-nums text-lg font-bold text-slate-900 mt-1">
                50 Questions
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50">
              <div className="text-xs text-slate-500">Timer Per Question</div>
              <div className="font-mono-nums text-lg font-bold text-slate-900 mt-1">
                15 Seconds
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50">
              <div className="text-xs text-slate-500">Your Progress</div>
              <div className="font-mono-nums text-lg font-bold text-blue-700 mt-1">
                {answered}/50 Done
              </div>
            </div>
          </div>

          <ul className="space-y-2 text-sm text-slate-600">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
              <span>
                Each question has 4 options and one correct answer with an
                immediate explanation.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
              <span>
                Progress is saved automatically after every question; daily limits
                and AI question sets rotate at 00:00 IST.
              </span>
            </li>
          </ul>

          {aiLoading && (
            <div className="rounded-xl bg-blue-50 border border-blue-100 p-3.5 flex items-center gap-2.5 text-xs sm:text-sm text-blue-900">
              <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
              <span>Generating today’s fresh 50 AI questions...</span>
            </div>
          )}

          {aiError && !aiLoading && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-amber-900">
              <span>AI sync note: {aiError}</span>
              <button
                type="button"
                onClick={onRefreshAiQuestions}
                className="font-semibold text-blue-700 hover:underline whitespace-nowrap self-start sm:self-auto"
              >
                Retry AI Sync
              </button>
            </div>
          )}

          {aiSyncedToday && !aiLoading && (
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 flex items-center justify-between gap-2 text-xs sm:text-sm text-emerald-900">
              <span>AI-generated 50-question set active for today ({dailySession.istDate} IST).</span>
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => {
                setTimeLeft(QUESTION_DURATION_SECONDS);
                setHasEnteredQuiz(true);
              }}
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 active:scale-[0.99] text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 min-h-[48px]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {answered > 0
                  ? `Resume from Question ${answered + 1}/50`
                  : 'Begin Question 1/50'}
              </span>
            </button>
            {answered === 0 && (
              <button
                type="button"
                disabled={aiLoading}
                onClick={onRefreshAiQuestions}
                className="w-full sm:w-auto px-4 py-3.5 rounded-xl bg-blue-50 hover:bg-blue-100 disabled:opacity-50 text-blue-700 font-semibold text-sm transition-colors flex items-center justify-center gap-2 min-h-[48px]"
              >
                <RefreshCw className={`w-4 h-4 ${aiLoading ? 'animate-spin' : ''}`} />
                <span>New AI Set</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="w-full sm:w-auto px-5 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-sm transition-colors min-h-[48px]"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!activeQuestion) return null;

  const displayNumber = currentQuestionIndex + 1;
  const totalQuestions = Math.min(DAILY_QUESTION_LIMIT, sessionQuestions.length);
  const progressWidth = Math.round((displayNumber / totalQuestions) * 100);

  // SVG countdown ring calculations
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference * (1 - timeLeft / QUESTION_DURATION_SECONDS);
  const timerColor =
    timeLeft <= 3
      ? 'text-red-600 stroke-red-600'
      : timeLeft <= 5
      ? 'text-amber-600 stroke-amber-500'
      : 'text-blue-600 stroke-blue-600';

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Top Progress & Timer Strip */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{activeQuestion.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeQuestion.difficulty}</span>
            </div>
            <div className="font-display text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono-nums">
              Question {displayNumber} / {totalQuestions}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={profile.soundEnabled ? 'Mute quiz sounds' : 'Enable quiz sounds'}
              className="min-w-[44px] min-h-[44px] rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-600 transition-colors"
            >
              {profile.soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {/* 15s Timer Ring */}
            <div className="flex items-center gap-2">
              <div className="relative w-12 h-12 flex items-center justify-center">
                <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                  <circle
                    cx="24"
                    cy="24"
                    r={radius}
                    fill="none"
                    strokeWidth="3.5"
                    className="stroke-slate-100"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r={radius}
                    fill="none"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={
                      revealedRecord ? 0 : strokeDashoffset
                    }
                    className={`transition-all duration-500 ${
                      revealedRecord ? 'stroke-slate-300' : timerColor
                    }`}
                  />
                </svg>
                <span
                  className={`absolute font-mono-nums text-sm font-bold ${
                    revealedRecord
                      ? 'text-slate-500'
                      : timeLeft <= 3
                      ? 'text-red-600'
                      : timeLeft <= 5
                      ? 'text-amber-600'
                      : 'text-slate-900'
                  }`}
                >
                  {revealedRecord ? `${revealedRecord.timeSpentSeconds}s` : `${timeLeft}s`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Linear 1/50 -> 50/50 Progress Bar */}
        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-blue-600 rounded-full transition-all duration-300"
            style={{ width: `${progressWidth}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-8 space-y-6">
        <h2 className="font-display text-lg sm:text-2xl font-bold text-slate-900 leading-snug">
          {activeQuestion.question}
        </h2>

        {/* 4 Options */}
        <div className="space-y-3">
          {activeQuestion.options.map((optionText, idx) => {
            const isRevealed = Boolean(revealedRecord);
            const isCorrectOption = idx === activeQuestion.correctIndex;
            const isUserSelected = revealedRecord?.selectedIndex === idx;

            let cardStyle =
              'border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/40 text-slate-800';
            let badgeStyle = 'bg-slate-100 text-slate-700';

            if (isRevealed) {
              if (isCorrectOption) {
                cardStyle =
                  'border-emerald-500 bg-emerald-50/70 text-emerald-950';
                badgeStyle = 'bg-emerald-600 text-white';
              } else if (isUserSelected && !isCorrectOption) {
                cardStyle = 'border-red-400 bg-red-50/70 text-red-950';
                badgeStyle = 'bg-red-600 text-white';
              } else {
                cardStyle = 'border-slate-200 bg-slate-50/60 text-slate-400';
                badgeStyle = 'bg-slate-100 text-slate-400';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isRevealed}
                onClick={() =>
                  commitAnswer(idx, QUESTION_DURATION_SECONDS - timeLeft)
                }
                className={`w-full min-h-[54px] px-4 py-3.5 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${cardStyle} ${
                  !isRevealed ? 'active:scale-[0.99] cursor-pointer' : 'cursor-default'
                }`}
              >
                <span className="flex items-center gap-3.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-lg font-mono-nums text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${badgeStyle}`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="text-sm sm:text-base font-medium leading-snug">
                    {optionText}
                  </span>
                </span>

                {isRevealed && isCorrectOption && (
                  <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Correct</span>
                  </span>
                )}
                {isRevealed && isUserSelected && !isCorrectOption && (
                  <span className="flex items-center gap-1 text-xs font-semibold text-red-700 shrink-0">
                    <XCircle className="w-4 h-4" />
                    <span className="hidden sm:inline">Your Choice</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate Explanation & Next Question Controls */}
        {revealedRecord && (
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div
              className={`rounded-xl p-4 border ${
                revealedRecord.status === 'correct'
                  ? 'bg-emerald-50/60 border-emerald-200'
                  : revealedRecord.status === 'timeout'
                  ? 'bg-amber-50/70 border-amber-200'
                  : 'bg-red-50/60 border-red-200'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-bold">
                {revealedRecord.status === 'correct' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="text-emerald-800">
                      Correct Answer ({OPTION_LETTERS[activeQuestion.correctIndex]})
                    </span>
                  </>
                ) : revealedRecord.status === 'timeout' ? (
                  <>
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="text-amber-900">
                      Time Expired · Correct Answer:{' '}
                      {OPTION_LETTERS[activeQuestion.correctIndex]}
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                    <span className="text-red-800">
                      Incorrect · Correct Answer:{' '}
                      {OPTION_LETTERS[activeQuestion.correctIndex]}
                    </span>
                  </>
                )}
              </div>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                {activeQuestion.explanation}
              </p>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-xs text-slate-400 hidden sm:inline">
                Tip: Press Enter to continue
              </span>
              <button
                type="button"
                onClick={handleAdvance}
                className="w-full sm:w-auto sm:ml-auto px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 min-h-[46px]"
              >
                <span>
                  {displayNumber >= totalQuestions
                    ? 'Finish & Save Quiz Results'
                    : `Next Question (${displayNumber + 1}/${totalQuestions})`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
