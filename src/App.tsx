import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Layout } from './components/Layout';
import { AdminPage } from './pages/AdminPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { DailyQuizPage } from './pages/DailyQuizPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { ResultsPage } from './pages/ResultsPage';
import {
  AppPage,
  DailyQuizSession,
  GKCategory,
  Question,
  QuizResult,
  UserProfile,
} from './types/gk';
import { fetchAiStatus, generateDailyQuestionsFromApi } from './utils/aiClient';
import { getISTDateString } from './utils/istTime';
import {
  buildDailyQuestionPool,
  buildLeaderboardEntries,
  clearAllHistory,
  deleteHistoryItem,
  getLastAiGeneratedDate,
  loadDailySession,
  loadHistory,
  loadProfile,
  loadQuestions,
  resetDefaultQuestions,
  resetTodayDailySession,
  saveDailySession,
  saveProfile,
  saveQuestions,
  saveQuizResult,
  setLastAiGeneratedDate,
} from './utils/storage';

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [questions, setQuestions] = useState<Question[]>(() => loadQuestions());
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [history, setHistory] = useState<QuizResult[]>(() => loadHistory());
  const [dailySession, setDailySession] = useState<DailyQuizSession>(() =>
    loadDailySession(loadQuestions())
  );
  const [selectedCategory, setSelectedCategory] = useState<GKCategory | null>(
    null
  );
  const [activeResultId, setActiveResultId] = useState<string | null>(() => {
    const initialHistory = loadHistory();
    return initialHistory[0]?.id || null;
  });

  // AI Daily Question Sync State
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiLastDate, setAiLastDate] = useState<string | null>(() =>
    getLastAiGeneratedDate()
  );

  const isFetchingAiRef = useRef(false);

  const syncDailyAiQuestions = useCallback(
    async (targetIstDate: string, forceRefresh = false) => {
      if (isFetchingAiRef.current) return;
      isFetchingAiRef.current = true;
      setAiLoading(true);
      setAiError(null);

      try {
        const result = await generateDailyQuestionsFromApi(
          targetIstDate,
          forceRefresh
        );
        const generated = result.questions;
        if (generated && generated.length > 0) {
          // Ensure pool has 50 questions (buildDailyQuestionPool pads from defaults if < 50)
          const pool = buildDailyQuestionPool(generated, targetIstDate);
          saveQuestions(generated);
          setQuestions(generated);
          setLastAiGeneratedDate(targetIstDate);
          setAiLastDate(targetIstDate);
          setAiConfigured(true);

          setDailySession((prev) => {
            // Only replace today's question IDs if quiz hasn't started yet or user explicitly forced reset
            if (prev.answers.length === 0 && !prev.completed) {
              const updatedSession: DailyQuizSession = {
                ...prev,
                istDate: targetIstDate,
                questionIds: pool.map((q) => q.id),
                currentIndex: 0,
              };
              saveDailySession(updatedSession);
              return updatedSession;
            }
            return prev;
          });
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to fetch daily AI questions.';
        setAiError(msg);
      } finally {
        setAiLoading(false);
        isFetchingAiRef.current = false;
      }
    },
    []
  );

  // On initial mount: check AI status & auto-generate today's 50 questions if new IST day
  useEffect(() => {
    let active = true;
    const initAi = async () => {
      try {
        const status = await fetchAiStatus();
        if (!active) return;
        setAiConfigured(status.configured);

        const todayIST = getISTDateString();
        const lastAi = getLastAiGeneratedDate();
        if (
          status.configured &&
          lastAi !== todayIST &&
          dailySession.answers.length === 0 &&
          !dailySession.completed
        ) {
          await syncDailyAiQuestions(todayIST, false);
        }
      } catch {
        if (active) {
          setAiConfigured(false);
        }
      }
    };
    initAi();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Automatically reset the daily 50-question quota & rotate AI questions at Midnight IST
  useEffect(() => {
    const checkMidnightIST = () => {
      const currentISTDate = getISTDateString();
      if (dailySession.istDate !== currentISTDate) {
        const refreshed = loadDailySession(questions);
        setDailySession(refreshed);
        if (aiConfigured && getLastAiGeneratedDate() !== currentISTDate) {
          syncDailyAiQuestions(currentISTDate, false);
        }
      }
    };
    const interval = window.setInterval(checkMidnightIST, 5000);
    return () => window.clearInterval(interval);
  }, [dailySession.istDate, questions, aiConfigured, syncDailyAiQuestions]);

  const leaderboard = useMemo(
    () => buildLeaderboardEntries(history, profile, dailySession),
    [history, profile, dailySession]
  );

  const activeResult = useMemo(() => {
    if (activeResultId) {
      const found = history.find((r) => r.id === activeResultId);
      if (found) return found;
    }
    const todayIST = getISTDateString();
    return (
      history.find((r) => r.mode === 'daily' && r.istDate === todayIST) ||
      history[0] ||
      null
    );
  }, [history, activeResultId]);

  const handleNavigate = (page: AppPage) => {
    if (page !== 'categories') {
      setSelectedCategory(null);
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateSession = (updated: DailyQuizSession) => {
    setDailySession(updated);
    saveDailySession(updated);
  };

  const handleCompleteDailyQuiz = (result: QuizResult) => {
    const nextHistory = saveQuizResult(result);
    setHistory(nextHistory);
    setActiveResultId(result.id);
    setCurrentPage('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveCategoryResult = (result: QuizResult) => {
    const nextHistory = saveQuizResult(result);
    setHistory(nextHistory);
    setActiveResultId(result.id);
    setCurrentPage('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInspectResult = (resultId: string) => {
    setActiveResultId(resultId);
    setCurrentPage('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteHistoryResult = (resultId: string) => {
    const next = deleteHistoryItem(resultId);
    setHistory(next);
    if (activeResultId === resultId) {
      setActiveResultId(next[0]?.id || null);
    }
  };

  const handleSaveProfile = (updated: UserProfile) => {
    setProfile(updated);
    saveProfile(updated);
  };

  const handleClearHistory = () => {
    clearAllHistory();
    setHistory([]);
    setActiveResultId(null);
    setDailySession(loadDailySession(questions));
  };

  const handleAddQuestion = (q: Question) => {
    const next = [q, ...questions];
    setQuestions(next);
    saveQuestions(next);
  };

  const handleUpdateQuestion = (q: Question) => {
    const next = questions.map((item) => (item.id === q.id ? q : item));
    setQuestions(next);
    saveQuestions(next);
  };

  const handleDeleteQuestion = (id: string) => {
    const next = questions.filter((item) => item.id !== id);
    setQuestions(next);
    saveQuestions(next);
  };

  const handleImportQuestions = (imported: Question[]) => {
    setQuestions(imported);
    saveQuestions(imported);
  };

  const handleRestoreDefaults = () => {
    const restored = resetDefaultQuestions();
    setQuestions(restored);
  };

  const handleResetTodayLimit = () => {
    const fresh = resetTodayDailySession(questions);
    setDailySession(fresh);
    setHistory(loadHistory());
  };

  const handleManualAiRefresh = async () => {
    const todayIST = getISTDateString();
    await syncDailyAiQuestions(todayIST, true);
  };

  return (
    <Layout
      currentPage={currentPage}
      onNavigate={handleNavigate}
      dailyAnsweredCount={dailySession.answers.length}
      dailyCompleted={dailySession.completed}
      userName={profile.name}
    >
      {currentPage === 'home' && (
        <HomePage
          questions={questions}
          dailySession={dailySession}
          history={history}
          profile={profile}
          leaderboard={leaderboard}
          aiLoading={aiLoading}
          aiError={aiError}
          aiSyncedToday={aiLastDate === getISTDateString()}
          onRefreshAiQuestions={handleManualAiRefresh}
          onNavigate={handleNavigate}
          onSelectCategory={(category) => {
            setSelectedCategory(category);
            setCurrentPage('categories');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onInspectResult={handleInspectResult}
        />
      )}

      {currentPage === 'daily-quiz' && (
        <DailyQuizPage
          questions={questions}
          dailySession={dailySession}
          profile={profile}
          aiLoading={aiLoading}
          aiError={aiError}
          aiSyncedToday={aiLastDate === getISTDateString()}
          onRefreshAiQuestions={handleManualAiRefresh}
          onUpdateSession={handleUpdateSession}
          onCompleteDailyQuiz={handleCompleteDailyQuiz}
          onToggleSound={() =>
            handleSaveProfile({
              ...profile,
              soundEnabled: !profile.soundEnabled,
            })
          }
          onNavigate={handleNavigate}
        />
      )}

      {currentPage === 'categories' && (
        <CategoriesPage
          questions={questions}
          history={history}
          profile={profile}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onSaveCategoryResult={handleSaveCategoryResult}
        />
      )}

      {currentPage === 'results' && (
        <ResultsPage result={activeResult} onNavigate={handleNavigate} />
      )}

      {currentPage === 'history' && (
        <HistoryPage
          history={history}
          onInspectResult={handleInspectResult}
          onDeleteResult={handleDeleteHistoryResult}
          onNavigate={handleNavigate}
        />
      )}

      {currentPage === 'leaderboard' && (
        <LeaderboardPage entries={leaderboard} onNavigate={handleNavigate} />
      )}

      {currentPage === 'profile' && (
        <ProfilePage
          profile={profile}
          history={history}
          onSaveProfile={handleSaveProfile}
          onClearHistory={handleClearHistory}
        />
      )}

      {currentPage === 'admin' && (
        <AdminPage
          questions={questions}
          dailySession={dailySession}
          aiConfigured={aiConfigured}
          aiLoading={aiLoading}
          aiError={aiError}
          aiLastDate={aiLastDate}
          onGenerateAiQuestions={handleManualAiRefresh}
          onAddQuestion={handleAddQuestion}
          onUpdateQuestion={handleUpdateQuestion}
          onDeleteQuestion={handleDeleteQuestion}
          onImportQuestions={handleImportQuestions}
          onRestoreDefaults={handleRestoreDefaults}
          onResetTodayDailyLimit={handleResetTodayLimit}
        />
      )}
    </Layout>
  );
}
