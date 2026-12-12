import { DEFAULT_QUESTIONS } from '../data/defaultQuestions';
import {
  DailyQuizSession,
  GKCategory,
  LeaderboardEntry,
  Question,
  QuizResult,
  UserProfile,
} from '../types/gk';
import { getISTDateString, seededShuffle } from './istTime';

export const DAILY_QUESTION_LIMIT = 50;

const STORAGE_KEYS = {
  QUESTIONS: 'dgkm_questions_v1',
  DAILY_SESSION: 'dgkm_daily_session_v1',
  HISTORY: 'dgkm_history_v1',
  PROFILE: 'dgkm_profile_v1',
  AI_GENERATED_DATE: 'dgkm_ai_generated_date_v1',
} as const;

export function getLastAiGeneratedDate(): string | null {
  return localStorage.getItem(STORAGE_KEYS.AI_GENERATED_DATE);
}

export function setLastAiGeneratedDate(istDate: string): void {
  localStorage.setItem(STORAGE_KEYS.AI_GENERATED_DATE, istDate);
}

const DEFAULT_PROFILE: UserProfile = {
  name: 'Aarav Sharma',
  handle: 'aarav_gk',
  targetGoal: 'UPSC & Civil Services',
  city: 'New Delhi',
  soundEnabled: true,
  autoAdvance: false,
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadQuestions(): Question[] {
  const stored = safeParse<Question[] | null>(
    localStorage.getItem(STORAGE_KEYS.QUESTIONS),
    null
  );
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(DEFAULT_QUESTIONS));
    return DEFAULT_QUESTIONS;
  }
  return stored;
}

export function saveQuestions(questions: Question[]): void {
  localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(questions));
}

export function resetDefaultQuestions(): Question[] {
  localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(DEFAULT_QUESTIONS));
  return DEFAULT_QUESTIONS;
}

export function loadProfile(): UserProfile {
  const stored = safeParse<Partial<UserProfile> | null>(
    localStorage.getItem(STORAGE_KEYS.PROFILE),
    null
  );
  return { ...DEFAULT_PROFILE, ...(stored || {}) };
}

export function saveProfile(profile: UserProfile): void {
  localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
}

export function loadHistory(): QuizResult[] {
  const stored = safeParse<QuizResult[]>(
    localStorage.getItem(STORAGE_KEYS.HISTORY),
    []
  );
  return Array.isArray(stored) ? stored : [];
}

export function saveQuizResult(result: QuizResult): QuizResult[] {
  const history = loadHistory();
  const updated = [result, ...history.filter((r) => r.id !== result.id)];
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(updated));
  return updated;
}

export function deleteHistoryItem(resultId: string): QuizResult[] {
  const updated = loadHistory().filter((r) => r.id !== resultId);
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(updated));
  return updated;
}

export function clearAllHistory(): void {
  localStorage.removeItem(STORAGE_KEYS.HISTORY);
  localStorage.removeItem(STORAGE_KEYS.DAILY_SESSION);
}

/**
 * Builds exactly 50 unique question IDs for a given IST date.
 * Uses the active question bank first, and supplements from DEFAULT_QUESTIONS if
 * an admin reduced the active bank below 50 questions.
 */
export function buildDailyQuestionPool(questions: Question[], istDate: string): Question[] {
  const shuffledActive = seededShuffle(questions, `daily-${istDate}`);
  const picked: Question[] = [];
  const seenIds = new Set<string>();

  for (const q of shuffledActive) {
    if (picked.length >= DAILY_QUESTION_LIMIT) break;
    if (!seenIds.has(q.id)) {
      picked.push(q);
      seenIds.add(q.id);
    }
  }

  if (picked.length < DAILY_QUESTION_LIMIT) {
    const fallbackPool = seededShuffle(DEFAULT_QUESTIONS, `fallback-${istDate}`);
    for (const q of fallbackPool) {
      if (picked.length >= DAILY_QUESTION_LIMIT) break;
      if (!seenIds.has(q.id)) {
        picked.push(q);
        seenIds.add(q.id);
      }
    }
  }

  return picked.slice(0, DAILY_QUESTION_LIMIT);
}

/**
 * Loads today's IST Daily Quiz session. If the stored session belongs to an
 * earlier IST date (midnight IST rollover occurred), it resets cleanly for today.
 */
export function loadDailySession(questions: Question[]): DailyQuizSession {
  const todayIST = getISTDateString();
  const stored = safeParse<DailyQuizSession | null>(
    localStorage.getItem(STORAGE_KEYS.DAILY_SESSION),
    null
  );

  if (stored && stored.istDate === todayIST && Array.isArray(stored.questionIds)) {
    const validIds = stored.questionIds.slice(0, DAILY_QUESTION_LIMIT);
    const completed = stored.completed || stored.answers.length >= DAILY_QUESTION_LIMIT;
    return {
      ...stored,
      questionIds: validIds,
      completed,
      currentIndex: Math.min(stored.currentIndex, Math.max(0, validIds.length - 1)),
    };
  }

  // Also check if a daily quiz result already exists for todayIST in history
  const todayResult = loadHistory().find(
    (r) => r.mode === 'daily' && r.istDate === todayIST
  );

  const pool = buildDailyQuestionPool(questions, todayIST);
  const freshSession: DailyQuizSession = {
    istDate: todayIST,
    questionIds: pool.map((q) => q.id),
    currentIndex: todayResult ? Math.max(0, DAILY_QUESTION_LIMIT - 1) : 0,
    answers: todayResult ? todayResult.answers : [],
    startedAt: new Date().toISOString(),
    completed: Boolean(todayResult),
    resultId: todayResult?.id,
  };

  localStorage.setItem(STORAGE_KEYS.DAILY_SESSION, JSON.stringify(freshSession));
  return freshSession;
}

export function saveDailySession(session: DailyQuizSession): void {
  localStorage.setItem(STORAGE_KEYS.DAILY_SESSION, JSON.stringify(session));
}

export function resetTodayDailySession(questions: Question[]): DailyQuizSession {
  const todayIST = getISTDateString();
  const pool = buildDailyQuestionPool(questions, `${todayIST}-${Date.now()}`);
  const fresh: DailyQuizSession = {
    istDate: todayIST,
    questionIds: pool.map((q) => q.id),
    currentIndex: 0,
    answers: [],
    startedAt: new Date().toISOString(),
    completed: false,
  };
  localStorage.setItem(STORAGE_KEYS.DAILY_SESSION, JSON.stringify(fresh));

  // Remove today's completed daily entry so the user can re-test the 50/50 flow
  const filteredHistory = loadHistory().filter(
    (r) => !(r.mode === 'daily' && r.istDate === todayIST)
  );
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(filteredHistory));
  return fresh;
}

export function calculateStreakDays(history: QuizResult[]): number {
  const completedDailyDates = new Set(
    history.filter((r) => r.mode === 'daily').map((r) => r.istDate)
  );
  if (completedDailyDates.size === 0) return 0;

  const DAY_MS = 24 * 60 * 60 * 1000;
  const now = new Date();
  const todayIST = getISTDateString(now);
  const yesterdayIST = getISTDateString(new Date(now.getTime() - DAY_MS));

  let cursorOffset = completedDailyDates.has(todayIST)
    ? 0
    : completedDailyDates.has(yesterdayIST)
    ? 1
    : -1;

  if (cursorOffset === -1) return 0;

  let streak = 0;
  while (true) {
    const checkDate = getISTDateString(new Date(now.getTime() - cursorOffset * DAY_MS));
    if (completedDailyDates.has(checkDate)) {
      streak++;
      cursorOffset++;
    } else {
      break;
    }
  }
  return streak;
}

export function computeCategoryAccuracy(
  history: QuizResult[]
): Record<GKCategory, { answered: number; correct: number; accuracy: number }> {
  const stats = {} as Record<
    GKCategory,
    { answered: number; correct: number; accuracy: number }
  >;
  const categories: GKCategory[] = [
    'History',
    'Geography',
    'Science',
    'Indian Polity',
    'Sports',
    'Current Affairs',
    'World GK',
    'Computer Knowledge',
  ];
  for (const cat of categories) {
    stats[cat] = { answered: 0, correct: 0, accuracy: 0 };
  }
  for (const quiz of history) {
    for (const ans of quiz.answers) {
      if (stats[ans.category]) {
        stats[ans.category].answered += 1;
        if (ans.status === 'correct') {
          stats[ans.category].correct += 1;
        }
      }
    }
  }
  for (const cat of categories) {
    const { answered, correct } = stats[cat];
    stats[cat].accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;
  }
  return stats;
}

const PEER_COMPETITORS: Omit<LeaderboardEntry, 'isCurrentUser'>[] = [
  {
    id: 'peer-1',
    name: 'Ananya Deshmukh',
    handle: 'ananya_ias',
    city: 'Pune',
    todayScore: 46,
    totalPoints: 2840,
    quizzesCompleted: 7,
    bestAccuracy: 94,
    streakDays: 14,
  },
  {
    id: 'peer-2',
    name: 'Rohan Kulkarni',
    handle: 'rohan_gkpro',
    city: 'Bengaluru',
    todayScore: 44,
    totalPoints: 2510,
    quizzesCompleted: 6,
    bestAccuracy: 90,
    streakDays: 11,
  },
  {
    id: 'peer-3',
    name: 'Priya Nair',
    handle: 'priya_civils',
    city: 'Kochi',
    todayScore: 42,
    totalPoints: 2190,
    quizzesCompleted: 6,
    bestAccuracy: 88,
    streakDays: 9,
  },
  {
    id: 'peer-4',
    name: 'Vikramaditya Singh',
    handle: 'vikram_ssc',
    city: 'Jaipur',
    todayScore: 39,
    totalPoints: 1860,
    quizzesCompleted: 5,
    bestAccuracy: 84,
    streakDays: 7,
  },
  {
    id: 'peer-5',
    name: 'Meera Krishnan',
    handle: 'meera_quiz',
    city: 'Chennai',
    todayScore: 37,
    totalPoints: 1420,
    quizzesCompleted: 4,
    bestAccuracy: 82,
    streakDays: 5,
  },
  {
    id: 'peer-6',
    name: 'Kabir Malhotra',
    handle: 'kabir_bankpo',
    city: 'Chandigarh',
    todayScore: 34,
    totalPoints: 980,
    quizzesCompleted: 3,
    bestAccuracy: 76,
    streakDays: 3,
  },
  {
    id: 'peer-7',
    name: 'Sneha Chatterjee',
    handle: 'sneha_edu',
    city: 'Kolkata',
    todayScore: 29,
    totalPoints: 620,
    quizzesCompleted: 2,
    bestAccuracy: 70,
    streakDays: 2,
  },
];

export function buildLeaderboardEntries(
  history: QuizResult[],
  profile: UserProfile,
  dailySession: DailyQuizSession
): LeaderboardEntry[] {
  const todayIST = getISTDateString();
  const todayDailyResult = history.find(
    (r) => r.mode === 'daily' && r.istDate === todayIST
  );
  const todayCorrect = todayDailyResult
    ? todayDailyResult.correctCount
    : dailySession.istDate === todayIST
    ? dailySession.answers.filter((a) => a.status === 'correct').length
    : 0;

  const dailyResults = history.filter((r) => r.mode === 'daily');
  const totalCorrectAll = history.reduce((acc, r) => acc + r.correctCount, 0);
  const totalPoints = totalCorrectAll * 10 + dailyResults.length * 25;
  const bestAccuracy =
    history.length > 0
      ? Math.max(...history.map((r) => r.accuracyPercent))
      : 0;

  const userEntry: LeaderboardEntry = {
    id: 'current-user',
    name: profile.name || 'You',
    handle: profile.handle || 'gk_learner',
    city: profile.city || 'India',
    todayScore: todayCorrect,
    totalPoints,
    quizzesCompleted: history.length,
    bestAccuracy,
    streakDays: calculateStreakDays(history),
    isCurrentUser: true,
  };

  return [...PEER_COMPETITORS, userEntry];
}
