import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

const VALID_CATEGORIES = new Set([
  'History',
  'Geography',
  'Science',
  'Indian Polity',
  'Sports',
  'Current Affairs',
  'World GK',
  'Computer Knowledge',
]);

const VALID_DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard']);

interface GeneratedQuestion {
  id: string;
  category: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  createdAt: string;
}

// Server-side per-IST-date cache so all requests on the same IST day share the generated set
const dailyQuestionCache = new Map<string, GeneratedQuestion[]>();

function getISTDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return key;
}

function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
    }
  }
  throw lastError;
}

async function generateBatch(
  ai: GoogleGenAI,
  istDate: string,
  batchLabel: string,
  categoryDistribution: string,
  expectedCount: number,
  seedOffset: number
): Promise<GeneratedQuestion[]> {
  const prompt = `Generate exactly ${expectedCount} unique, factually accurate, high-quality multiple-choice General Knowledge questions for the Daily GK Master quiz on IST date ${istDate} (${batchLabel}).

Required category breakdown:
${categoryDistribution}

Strict quality rules:
1. Every question must be self-contained, unambiguous, and factually verifiable.
2. Provide exactly 4 distinct answer options in the "options" array.
3. "correctIndex" must be an integer 0, 1, 2, or 3 pointing to the single correct option.
4. Provide a concise 1-2 sentence educational explanation for the correct answer.
5. Vary difficulty across "Easy", "Medium", and "Hard".
6. Make this set fresh and varied specifically for ${istDate} (variation seed ${seedOffset}).`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are an expert General Knowledge and competitive-exam question author (UPSC, SSC, Banking, World GK). Return strictly valid JSON matching the schema.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              category: {
                type: Type.STRING,
                description:
                  'One of: History, Geography, Science, Indian Polity, Sports, Current Affairs, World GK, Computer Knowledge',
              },
              question: {
                type: Type.STRING,
                description: 'The GK question prompt.',
              },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Exactly 4 distinct answer choices.',
              },
              correctIndex: {
                type: Type.INTEGER,
                description: 'Zero-based index (0, 1, 2, or 3) of the correct option.',
              },
              explanation: {
                type: Type.STRING,
                description: 'Short factual explanation of the answer.',
              },
              difficulty: {
                type: Type.STRING,
                description: 'Easy, Medium, or Hard',
              },
            },
            required: [
              'category',
              'question',
              'options',
              'correctIndex',
              'explanation',
              'difficulty',
            ],
          },
        },
      },
    })
  );

  const rawText = (response.text ?? '[]').trim();
  const parsed = JSON.parse(rawText) as Array<Record<string, unknown>>;
  if (!Array.isArray(parsed)) {
    throw new Error('Model returned non-array JSON payload.');
  }

  const nowIso = new Date().toISOString();
  const validItems: GeneratedQuestion[] = [];

  for (let i = 0; i < parsed.length; i++) {
    const item = parsed[i];
    const cat = String(item.category || '').trim();
    const qText = String(item.question || '').trim();
    const opts = Array.isArray(item.options)
      ? item.options.map((o) => String(o || '').trim()).filter(Boolean)
      : [];
    const correctIdx = Number(item.correctIndex);
    const exp = String(item.explanation || '').trim();
    const diff = String(item.difficulty || 'Medium').trim();

    if (
      !VALID_CATEGORIES.has(cat) ||
      !qText ||
      opts.length !== 4 ||
      !Number.isInteger(correctIdx) ||
      correctIdx < 0 ||
      correctIdx > 3 ||
      !exp
    ) {
      continue;
    }

    validItems.push({
      id: `ai-${istDate}-${batchLabel}-${i + 1}-${Date.now()}`,
      category: cat,
      question: qText,
      options: [opts[0], opts[1], opts[2], opts[3]],
      correctIndex: correctIdx as 0 | 1 | 2 | 3,
      explanation: exp,
      difficulty: VALID_DIFFICULTIES.has(diff)
        ? (diff as 'Easy' | 'Medium' | 'Hard')
        : 'Medium',
      createdAt: nowIso,
    });
  }

  return validItems;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health & AI configuration check (never exposes key value)
  app.get('/api/ai/status', (_req, res) => {
    const apiKey = getConfiguredApiKey();
    res.json({
      configured: Boolean(apiKey),
      model: MODEL_NAME,
      istDate: getISTDateString(),
    });
  });

  // Generate 50 fresh AI GK questions for the current IST day
  app.post('/api/daily-questions/generate', async (req, res) => {
    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      res.status(503).json({
        error:
          'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const requestedDate =
      typeof req.body?.istDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.istDate)
        ? req.body.istDate
        : getISTDateString();
    const forceRefresh = Boolean(req.body?.forceRefresh);

    if (!forceRefresh && dailyQuestionCache.has(requestedDate)) {
      res.json({
        istDate: requestedDate,
        model: MODEL_NAME,
        cached: true,
        questions: dailyQuestionCache.get(requestedDate),
      });
      return;
    }

    try {
      const ai = createGeminiClient(apiKey);
      const seedOffset = forceRefresh ? Math.floor(Date.now() / 1000) : 1;

      const [batchA, batchB] = await Promise.all([
        generateBatch(
          ai,
          requestedDate,
          'batchA',
          '- History: 7 questions\n- Geography: 6 questions\n- Science: 6 questions\n- Indian Polity: 6 questions',
          25,
          seedOffset
        ),
        generateBatch(
          ai,
          requestedDate,
          'batchB',
          '- Sports: 6 questions\n- Current Affairs: 7 questions\n- World GK: 6 questions\n- Computer Knowledge: 6 questions',
          25,
          seedOffset + 97
        ),
      ]);

      // Deduplicate by normalized question text and ensure up to 50 clean items
      const combined: GeneratedQuestion[] = [];
      const seenQuestions = new Set<string>();
      for (const q of [...batchA, ...batchB]) {
        const key = q.question.toLowerCase();
        if (!seenQuestions.has(key)) {
          seenQuestions.add(key);
          combined.push(q);
        }
        if (combined.length >= 50) break;
      }

      if (combined.length < 30) {
        throw new Error(
          `Generated only ${combined.length} valid questions. Please retry.`
        );
      }

      dailyQuestionCache.set(requestedDate, combined);

      res.json({
        istDate: requestedDate,
        model: MODEL_NAME,
        cached: false,
        questions: combined,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate AI questions.';
      const status =
        message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      res.status(status).json({
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Daily GK Master server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
