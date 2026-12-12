import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DailyQuizSession,
  Difficulty,
  GK_CATEGORIES,
  GKCategory,
  Question,
} from '../types/gk';
import { formatCountdown, getMsUntilMidnightIST } from '../utils/istTime';
import { DAILY_QUESTION_LIMIT } from '../utils/storage';

interface AdminPageProps {
  questions: Question[];
  dailySession: DailyQuizSession;
  aiConfigured: boolean | null;
  aiLoading: boolean;
  aiError: string | null;
  aiLastDate: string | null;
  onGenerateAiQuestions: () => Promise<void>;
  onAddQuestion: (q: Question) => void;
  onUpdateQuestion: (q: Question) => void;
  onDeleteQuestion: (id: string) => void;
  onImportQuestions: (qs: Question[]) => void;
  onRestoreDefaults: () => void;
  onResetTodayDailyLimit: () => void;
}

interface QuestionDraft {
  id?: string;
  category: GKCategory;
  difficulty: Difficulty;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

const EMPTY_DRAFT: QuestionDraft = {
  category: 'History',
  difficulty: 'Medium',
  question: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctIndex: 0,
  explanation: '',
};

export const AdminPage: React.FC<AdminPageProps> = ({
  questions,
  dailySession,
  aiConfigured,
  aiLoading,
  aiError,
  aiLastDate,
  onGenerateAiQuestions,
  onAddQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
  onImportQuestions,
  onRestoreDefaults,
  onResetTodayDailyLimit,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [draft, setDraft] = useState<QuestionDraft>(EMPTY_DRAFT);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(null), 3000);
  };

  const filteredQuestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.explanation.toLowerCase().includes(q) ||
        item.options.some((o) => o.toLowerCase().includes(q))
      );
    });
  }, [questions, search, categoryFilter]);

  const openAddModal = () => {
    setDraft(EMPTY_DRAFT);
    setIsEditorOpen(true);
  };

  const openEditModal = (q: Question) => {
    setDraft({
      id: q.id,
      category: q.category,
      difficulty: q.difficulty,
      question: q.question,
      optionA: q.options[0],
      optionB: q.options[1],
      optionC: q.options[2],
      optionD: q.options[3],
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    });
    setIsEditorOpen(true);
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedQuestion = draft.question.trim();
    const opts: [string, string, string, string] = [
      draft.optionA.trim(),
      draft.optionB.trim(),
      draft.optionC.trim(),
      draft.optionD.trim(),
    ];
    const trimmedExp = draft.explanation.trim();

    if (!trimmedQuestion || opts.some((o) => !o) || !trimmedExp) {
      showToast('Please fill in the question, all 4 options, and explanation.');
      return;
    }

    const questionObj: Question = {
      id: draft.id || `custom-${Date.now()}`,
      category: draft.category,
      difficulty: draft.difficulty,
      question: trimmedQuestion,
      options: opts,
      correctIndex: draft.correctIndex,
      explanation: trimmedExp,
      createdAt: new Date().toISOString(),
    };

    if (draft.id) {
      onUpdateQuestion(questionObj);
      showToast('Question updated successfully.');
    } else {
      onAddQuestion(questionObj);
      showToast('New question added to the bank.');
    }
    setIsEditorOpen(false);
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(questions, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daily-gk-master-questions-${dailySession.istDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${questions.length} questions as JSON.`);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed) || parsed.length === 0) {
          showToast('Invalid JSON: expected a non-empty array of questions.');
          return;
        }
        const valid: Question[] = parsed.filter(
          (item) =>
            item &&
            typeof item.question === 'string' &&
            Array.isArray(item.options) &&
            item.options.length === 4 &&
            typeof item.correctIndex === 'number' &&
            GK_CATEGORIES.includes(item.category)
        );
        if (valid.length === 0) {
          showToast('No valid GK questions found in the uploaded JSON.');
          return;
        }
        onImportQuestions(valid);
        showToast(`Imported ${valid.length} valid GK questions.`);
      } catch {
        showToast('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Status Toast */}
      {statusMsg && (
        <div className="rounded-xl bg-blue-600 text-white px-4 py-3 text-sm font-medium flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="text-blue-100 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Admin Overview & IST Daily Quota Controls */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-1">
          <div className="text-xs text-slate-500">Question Bank Size</div>
          <div className="font-mono-nums text-2xl font-bold text-slate-900">
            {questions.length} Questions
          </div>
          <p className="text-xs text-slate-500">
            {questions.length < DAILY_QUESTION_LIMIT
              ? `Below 50: Daily Quiz supplements from default bank`
              : `Ready for 50-question Daily Quiz draws`}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-1">
          <div className="text-xs text-slate-500">Active IST Date & Quota</div>
          <div className="font-mono-nums text-xl font-bold text-blue-700">
            {dailySession.istDate} · {dailySession.answers.length}/50
          </div>
          <p className="text-xs text-slate-500 font-mono-nums">
            Next Midnight Reset: {formatCountdown(getMsUntilMidnightIST())}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-700">
              Admin Quota Utility
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Reset today’s 50/50 lock for testing or re-running today’s quiz.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onResetTodayDailyLimit();
              showToast('Today’s 50-question IST daily limit has been reset.');
            }}
            className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-colors min-h-[40px]"
          >
            Reset Today’s Daily Limit
          </button>
        </div>
      </section>

      {/* AI Daily Question Generator */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-800">
              Gemini AI Daily Rotation
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Server Key:{' '}
              <strong
                className={
                  aiConfigured === true
                    ? 'text-emerald-700'
                    : aiConfigured === false
                    ? 'text-amber-700'
                    : 'text-slate-600'
                }
              >
                {aiConfigured === true
                  ? 'Connected'
                  : aiConfigured === false
                  ? 'Not Configured (Add GEMINI_API_KEY in Settings > Secrets)'
                  : 'Checking...'}
              </strong>
            </span>
            {aiLastDate && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-nums">
                  Last AI Sync: {aiLastDate} IST
                </span>
              </>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            Automatically generates 50 fresh GK questions across all 8
            categories each IST day at Midnight.
          </p>
          {aiError && (
            <p className="text-xs text-red-600 font-medium pt-0.5">
              Error: {aiError}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={aiLoading}
          onClick={async () => {
            await onGenerateAiQuestions();
            showToast('Requested fresh 50-question AI generation.');
          }}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 min-h-[42px]"
        >
          {aiLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Generating 50 Questions...</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4" />
              <span>Generate Fresh 50 AI Questions</span>
            </>
          )}
        </button>
      </section>

      {/* Action Toolbar */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search question text, options, or explanation..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <select
              aria-label="Filter questions by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">All Categories ({questions.length})</option>
              {GK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat} ({questions.filter((q) => q.category === cat).length})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openAddModal}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 min-h-[42px]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Question</span>
            </button>

            <button
              type="button"
              onClick={handleExportJSON}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium flex items-center gap-1.5 min-h-[42px]"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
            </button>

            <label className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium flex items-center gap-1.5 min-h-[42px] cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Import</span>
              <input
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                onRestoreDefaults();
                showToast('Restored default 50 GK questions.');
              }}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium flex items-center gap-1.5 min-h-[42px]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restore 50</span>
            </button>
          </div>
        </div>
      </section>

      {/* Question Bank List */}
      <section className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100">
        {filteredQuestions.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No questions match your current filter.
          </div>
        ) : (
          filteredQuestions.map((q, idx) => (
            <div
              key={q.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-slate-50/60"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono-nums font-semibold text-blue-700">
                    #{idx + 1}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-700">
                    {q.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{q.difficulty}</span>
                </div>
                <h3 className="font-display font-semibold text-sm sm:text-base text-slate-900">
                  {q.question}
                </h3>
                <p className="text-xs text-slate-600">
                  <span className="font-semibold text-emerald-700">
                    Answer: {q.options[q.correctIndex]}
                  </span>{' '}
                  · {q.explanation}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditModal(q)}
                  aria-label="Edit question"
                  className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 text-slate-600 text-xs font-semibold flex items-center gap-1.5 min-h-[38px]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteQuestion(q.id);
                    showToast('Question removed from bank.');
                  }}
                  aria-label="Delete question"
                  className="min-w-[38px] min-h-[38px] rounded-xl border border-slate-200 hover:bg-red-50 hover:border-red-200 hover:text-red-600 text-slate-400 flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Add / Edit Question Modal */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-5 sm:p-7 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {draft.id ? 'Edit GK Question' : 'Add New GK Question'}
              </h3>
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDraft} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">
                    Category
                  </span>
                  <select
                    value={draft.category}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        category: e.target.value as GKCategory,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {GK_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">
                    Difficulty
                  </span>
                  <select
                    value={draft.difficulty}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        difficulty: e.target.value as Difficulty,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">
                  Question Prompt
                </span>
                <textarea
                  required
                  rows={2}
                  value={draft.question}
                  onChange={(e) =>
                    setDraft({ ...draft, question: e.target.value })
                  }
                  placeholder="Enter the general knowledge question..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    { key: 'optionA', label: 'Option A' },
                    { key: 'optionB', label: 'Option B' },
                    { key: 'optionC', label: 'Option C' },
                    { key: 'optionD', label: 'Option D' },
                  ] as const
                ).map((item) => (
                  <label key={item.key} className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {item.label}
                    </span>
                    <input
                      type="text"
                      required
                      value={draft[item.key]}
                      onChange={(e) =>
                        setDraft({ ...draft, [item.key]: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </label>
                ))}
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">
                  Correct Option
                </span>
                <select
                  value={draft.correctIndex}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      correctIndex: Number(e.target.value) as 0 | 1 | 2 | 3,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value={0}>Option A</option>
                  <option value={1}>Option B</option>
                  <option value={2}>Option C</option>
                  <option value={3}>Option D</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">
                  Explanation
                </span>
                <textarea
                  required
                  rows={2}
                  value={draft.explanation}
                  onChange={(e) =>
                    setDraft({ ...draft, explanation: e.target.value })
                  }
                  placeholder="Provide a clear explanation shown after answering..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </label>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium min-h-[42px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold min-h-[42px]"
                >
                  {draft.id ? 'Update Question' : 'Save Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
