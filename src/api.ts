import { QuizQuestion } from './types';
import { fallbackQuiz } from './data/quizFallback';

export interface HintRequest {
  level: number;
  /** parts still missing from the board */
  missing: string[];
  /** parts the trainee recently misplaced */
  wrong: string[];
}

/** topics offered in the AI Quiz menu */
export const QUIZ_TOPICS: { id: string; label: string; emoji: string }[] = [
  { id: 'hardware', label: 'HARDWARE', emoji: '🖥️' },
  { id: 'network', label: 'NETWORK', emoji: '📶' },
  { id: 'web', label: 'WEB', emoji: '🌐' },
  { id: 'mixed', label: 'MIXED', emoji: '🎲' },
];

function validQuestions(list: unknown, count: number): QuizQuestion[] | null {
  if (!Array.isArray(list)) return null;
  const clean: QuizQuestion[] = [];
  for (const q of list) {
    const c = q as Partial<QuizQuestion>;
    if (
      typeof c.question === 'string' && c.question.length > 3 &&
      Array.isArray(c.choices) && c.choices.length >= 2 && c.choices.every((x) => typeof x === 'string') &&
      typeof c.answer === 'number' && Number.isInteger(c.answer) && c.answer >= 0 && c.answer < c.choices.length &&
      typeof c.explain === 'string'
    ) {
      clean.push({ question: c.question, choices: c.choices, answer: c.answer, explain: c.explain });
    }
  }
  return clean.length >= Math.min(3, count) ? clean.slice(0, count) : null;
}

/** AI-generated quiz questions (GLM on the server) with a full offline fallback */
export async function getQuiz(topic: string, count = 5): Promise<{ questions: QuizQuestion[]; source: 'glm' | 'fallback' }> {
  try {
    const r = await fetch('api/quiz', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, count }),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = (await r.json()) as { questions?: unknown; source?: string };
    const qs = validQuestions(j.questions, count);
    if (qs) return { questions: qs, source: j.source === 'glm' ? 'glm' : 'fallback' };
    throw new Error('invalid questions');
  } catch {
    return { questions: fallbackQuiz(topic, count), source: 'fallback' };
  }
}

export async function getHint(req: HintRequest): Promise<string> {
  try {
    // relative → works on the Node server AND on static hosting (404 → fallback)
    const r = await fetch('api/hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = (await r.json()) as { hint?: string };
    if (j.hint) return j.hint;
    throw new Error('empty hint');
  } catch {
    return 'Re-check the numbered slots — they follow the real install sequence.';
  }
}
