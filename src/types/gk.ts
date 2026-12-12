export const GK_CATEGORIES = [
  'History',
  'Geography',
  'Science',
  'Indian Polity',
  'Sports',
  'Current Affairs',
  'World GK',
  'Computer Knowledge',
] as const;

export type GKCategory = (typeof GK_CATEGORIES)[number];

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface Question {
  id: string;
  category: GKCategory;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  difficulty: Difficulty;
  createdAt?: string;
}

export type AnswerStatus = 'correct' | 'incorrect' | 'timeout';

export interface QuizAnswerRecord {
  questionId: string;
  questionText: string;
  category: GKCategory;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  selectedIndex: number | null;
  status: AnswerStatus;
  timeSpentSeconds: number;
  explanation: string;
}

export interface QuizResult {
  id: string;
  mode: 'daily' | 'category';
  categoryLabel?: GKCategory;
  istDate: string; // YYYY-MM-DD in Asia/Kolkata
  completedAt: string; // ISO timestamp
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  timeoutCount: number;
  accuracyPercent: number;
  totalTimeSeconds: number;
  answers: QuizAnswerRecord[];
}

export interface DailyQuizSession {
  istDate: string; // YYYY-MM-DD in Asia/Kolkata
  questionIds: string[]; // Always length 50
  currentIndex: number; // 0..49
  answers: QuizAnswerRecord[];
  startedAt: string;
  completed: boolean;
  resultId?: string;
}

export interface UserProfile {
  name: string;
  handle: string;
  targetGoal: string;
  city: string;
  soundEnabled: boolean;
  autoAdvance: boolean;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  handle: string;
  city: string;
  todayScore: number; // out of 50
  totalPoints: number;
  quizzesCompleted: number;
  bestAccuracy: number;
  streakDays: number;
  isCurrentUser?: boolean;
}

export type AppPage =
  | 'home'
  | 'daily-quiz'
  | 'categories'
  | 'results'
  | 'history'
  | 'leaderboard'
  | 'profile'
  | 'admin';
