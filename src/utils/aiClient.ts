import { Question } from '../types/gk';

export interface AiStatusResponse {
  configured: boolean;
  model: string;
  istDate: string;
}

export interface AiGenerateResponse {
  istDate: string;
  model: string;
  cached: boolean;
  questions: Question[];
}

export async function fetchAiStatus(): Promise<AiStatusResponse> {
  const res = await fetch('/api/ai/status');
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to check AI status.');
  }
  return data as AiStatusResponse;
}

export async function generateDailyQuestionsFromApi(
  istDate: string,
  forceRefresh = false
): Promise<AiGenerateResponse> {
  const res = await fetch('/api/daily-questions/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ istDate, forceRefresh }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to generate daily AI questions.');
  }
  return data as AiGenerateResponse;
}
