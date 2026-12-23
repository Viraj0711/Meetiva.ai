import type { Sentiment, TaskStatus, MeetingPriority } from '../lib/shared';
import { AppError } from '../lib/errors';
import { createLogger } from '../lib/logger';
import {
  getCachedAnalysis,
  setCachedAnalysis,
  getCachedSummary,
  setCachedSummary,
} from '../lib/llmCache';
import { MEETING_SUMMARY_PROMPT, MEETING_SUMMARY_PROMPT_BRIEF, MEETING_SUMMARY_PROMPT_DETAILED, MEETING_MINUTES_PROMPT, TASK_EXTRACTION_PROMPT } from '../prompts';

const log = createLogger('groqAnalyzer');

interface ExtractedTask {
  title: string;
  description?: string;
  assignee?: string;
  dueDate?: string;
  priority?: string;
  status?: string;
  tags?: string[];
}

interface GroqAnalysisResult {
  fullSummary: string;
  minutesContent: string;
  executiveSummary: string;
  keyPoints: string[];
  decisions: string[];
  openQuestions: string[];
  sentiment: Sentiment;
  tasks: ExtractedTask[];
}

const normalizePriority = (priority?: string): MeetingPriority => {
  const value = (priority || 'medium').toLowerCase();
  if (value === 'low' || value === 'medium' || value === 'high' || value === 'urgent') {
    return value;
  }
  return 'medium';
};

const normalizeStatus = (status?: string): TaskStatus => {
  const value = (status || 'pending').toLowerCase();
  if (value === 'pending' || value === 'in_progress' || value === 'completed' || value === 'cancelled') {
    return value;
  }
  return 'pending';
};

const parseJsonResponse = (rawContent: string): GroqAnalysisResult | null => {
  const direct = rawContent.trim();
  try {
    return JSON.parse(direct) as GroqAnalysisResult;
  } catch {
    // Continue to fenced JSON fallback.
  }
  const match = direct.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (!match?.[1]) {
    return null;
  }
  try {
    return JSON.parse(match[1].trim()) as GroqAnalysisResult;
  } catch {
    return null;
  }
};

const fallbackFromTranscript = (transcript: string): GroqAnalysisResult => {
  const shortText = transcript.slice(0, 600);
  return {
    fullSummary: shortText || 'Transcript was provided but model output could not be parsed.',
    minutesContent: shortText || 'Transcript was provided but model output could not be parsed.',
    executiveSummary: shortText || 'Transcript was provided but model output could not be parsed.',
    keyPoints: shortText ? ['Transcript received and stored.'] : [],
    decisions: [],
    openQuestions: [],
    sentiment: 'neutral',
    tasks: [],
  };
};

const GROQ_API_BASE = 'https://api.groq.com/openai/v1';

const DEFAULT_MODEL = 'openai/gpt-oss-120b';

const GROQ_FETCH_TIMEOUT_MS = parseInt(process.env.GROQ_FETCH_TIMEOUT_MS || '60000', 10);

/** Auto-generate Summary only (called on upload). Single Groq call. */
export const generateSummaryOnly = async (transcript: string, summaryMode?: string): Promise<string> => {
  const apiKey = process.env.GROQ_API_KEY || process.env.WHISPER_API_KEY;
  if (!apiKey) return '';

  const model = process.env.LLM_MODEL || DEFAULT_MODEL;

  // ponytail: map frontend pref to prompt; default = standard
  const promptMap: Record<string, string> = {
    brief: MEETING_SUMMARY_PROMPT_BRIEF,
    standard: MEETING_SUMMARY_PROMPT,
    detailed: MEETING_SUMMARY_PROMPT_DETAILED,
  };
  const resolvedMode = summaryMode || 'standard';
  console.log('[generateSummaryOnly] summaryMode:', summaryMode, '→ resolved:', resolvedMode);

  // ── Cache: skip Groq if we already summarized this transcript + mode ──
  const cachedSummary = await getCachedSummary(transcript, summaryMode);
  if (cachedSummary !== null) return cachedSummary;

  const summaryPrompt = `${promptMap[resolvedMode] || MEETING_SUMMARY_PROMPT}

Transcript:

${transcript}`;

  const systemMsg = summaryMode === 'brief'
    ? 'You are a SUMMARY writer. Your ONLY task is to write a SHORT meeting summary. Output a Meeting Snapshot and 5-7 plain sentences in Markdown. Do NOT generate minutes. Do NOT use ## section headings. Do NOT use bullet points. Write a short prose paragraph.'
    : 'You are a SUMMARY writer. Your ONLY task is to write a SHORT meeting summary. Output a Meeting Snapshot and 4-6 plain sentences in Markdown. Do NOT generate minutes. Do NOT use ## section headings. Do NOT use bullet points.';

  try {
    const response = await fetch(`${GROQ_API_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemMsg },
          { role: 'user', content: summaryPrompt },
        ],
        temperature: summaryMode === 'brief' ? 0.1 : 0.3,
      }),
    });
    if (!response.ok) return '';
    const data = await response.json() as { choices: { message: { content: string } }[] };
    const summary = data.choices?.[0]?.message?.content || '';
    await setCachedSummary(transcript, summaryMode, summary);
    return summary;
  } catch {
    return '';
  }
};

export const analyzeTranscriptWithGroq = async (transcript: string): Promise<GroqAnalysisResult> => {
  const apiKey = process.env.GROQ_API_KEY || process.env.WHISPER_API_KEY;

  if (!apiKey) {
    throw new AppError(502, 'Missing GROQ_API_KEY or WHISPER_API_KEY in environment');
  }

  const model = process.env.LLM_MODEL || DEFAULT_MODEL;

  // ── Cache: skip Groq entirely if we already analyzed this transcript ──
  const cachedAnalysis = await getCachedAnalysis(transcript);
  if (cachedAnalysis !== null) {
    try {
      const parsed = JSON.parse(cachedAnalysis);
      return parsed as GroqAnalysisResult;
    } catch {
      // fall through and re-run
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GROQ_FETCH_TIMEOUT_MS);

  try {
    // Single Groq call that returns everything: tasks, summary, minutes,
    // sentiment, key points, decisions, open questions — in one JSON object.
    const response = await fetch(`${GROQ_API_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: 'You are an expert meeting analyst. Analyze the transcript and output a single JSON object with exactly these keys: fullSummary (string), minutesContent (string in Markdown with ## headings and - bullet points), executiveSummary (string), keyPoints (string[]), decisions (string[]), openQuestions (string[]), sentiment (one of "positive","neutral","negative"), tasks (array of {title, description?, assignee?, dueDate?, priority?, status?, tags?[]}). Do not include any text outside the JSON object.' },
          { role: 'user', content: `Analyze this meeting transcript and produce structured output:\n\n${transcript}` },
        ],
        temperature: 0.2,
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      if (response.status === 429 || body.includes('rate_limit') || body.includes('quota')) {
        throw new AppError(429, `Groq LLM quota exceeded (${model}). Free tier allows ~200 requests/day. Try again later or check your plan at https://console.groq.com/usage.`);
      }
      throw new AppError(502, `Groq LLM API error ${response.status}: ${body.slice(0, 500)}`);
    }

    const data = await response.json() as { choices: { message: { content: string } }[] };
    const content = data.choices?.[0]?.message?.content || '';

    if (!content || content.trim().length === 0) {
      return fallbackFromTranscript(transcript);
    }

    const parsed = parseJsonResponse(content) || fallbackFromTranscript(transcript);

    const result: GroqAnalysisResult = {
      fullSummary: parsed.fullSummary || parsed.executiveSummary || '',
      minutesContent: parsed.minutesContent || parsed.executiveSummary || '',
      executiveSummary: parsed.executiveSummary || '',
      keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints.filter(Boolean) : [],
      decisions: Array.isArray(parsed.decisions) ? parsed.decisions.filter(Boolean) : [],
      openQuestions: Array.isArray(parsed.openQuestions) ? parsed.openQuestions.filter(Boolean) : [],
      sentiment:
        parsed.sentiment === 'positive' || parsed.sentiment === 'neutral' || parsed.sentiment === 'negative'
          ? parsed.sentiment
          : 'neutral',
      tasks: Array.isArray(parsed.tasks)
        ? parsed.tasks.map((task) => ({
            title: task.title || 'Untitled task',
            description: task.description,
            assignee: task.assignee,
            dueDate: task.dueDate,
            priority: normalizePriority(task.priority),
            status: normalizeStatus(task.status),
            tags: Array.isArray(task.tags) ? task.tags.filter(Boolean) : [],
          }))
        : [],
    };

    await setCachedAnalysis(transcript, JSON.stringify(result));
    return result;
  } catch (error: any) {
    if (error instanceof AppError) throw error;
    if (error?.message?.includes('AbortError') || error?.name === 'AbortError') {
      throw new AppError(504, `Groq LLM request timed out after ${GROQ_FETCH_TIMEOUT_MS / 1000}s`);
    }
    const errorMessage = error instanceof Error ? error.message : 'Unknown Groq LLM API error';
    log.error('Groq LLM API error', { error: errorMessage });
    throw new AppError(502, `Groq LLM API error: ${errorMessage}`);
  } finally {
    clearTimeout(timeoutId);
  }
};
