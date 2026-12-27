import { Router, Response } from 'express';
import z from 'zod';
import { authenticate, AuthRequest } from '../middleware/auth';
import { uploadLimiter } from '../lib/rateLimiters';
import { validate } from '../lib/validation';
import { asyncHandler } from '../lib/errors';
import { createLogger } from '../lib/logger';

const log = createLogger('meetiva:ai');

type GrokRole = 'system' | 'user' | 'assistant';

interface GrokMessage {
  role: GrokRole;
  content: string;
}

interface GrokChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

const grokChatSchema = z.object({
  prompt: z.string().optional(),
  messages: z.array(z.object({
    role: z.enum(['system', 'user', 'assistant']),
    content: z.string(),
  })).optional(),
  model: z.string().optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxTokens: z.number().int().min(1).max(128000).optional(),
}).refine(data => data.prompt || (Array.isArray(data.messages) && data.messages.length > 0), {
  message: 'Provide either `prompt` or a non-empty `messages` array.',
});

// Validate provider response structure before returning to client.
// This catches unexpected API changes early and prevents passing
// malformed data downstream.
const chatResponseSchema = z.object({
  choices: z.array(z.object({
    message: z.object({
      content: z.string(),
    }).optional(),
  })).optional(),
});

// Hardcoded model defaults — together with the env-configured default they
// form the allowlist of models a client may request (never arbitrary ones).
const GROK_DEFAULT_MODEL = 'grok-2-latest';
const CEREBRAS_DEFAULT_MODEL = 'gemma-4-9b-it';

const AI_FETCH_TIMEOUT_MS = 60000;

interface ChatProvider {
  name: string;
  apiKey?: string;
  baseUrl: string;
  defaultModel: string;
  allowedModels: string[];
  missingKeyMessage: string;
}

// Env is read per request so config changes are picked up without a restart.
const getProvider = (provider: 'grok' | 'cerebras'): ChatProvider => {
  if (provider === 'grok') {
    const envModel = process.env.GROK_MODEL;
    const defaultModel = envModel || GROK_DEFAULT_MODEL;
    return {
      name: 'Grok',
      apiKey: process.env.GROK_API_KEY || process.env.XAI_API_KEY,
      baseUrl: process.env.XAI_BASE_URL || 'https://api.x.ai/v1',
      defaultModel,
      allowedModels: [...new Set([defaultModel, GROK_DEFAULT_MODEL])],
      missingKeyMessage: 'Grok API key missing. Set GROK_API_KEY (or XAI_API_KEY) in backend/.env',
    };
  }
  const envModel = process.env.CEREBRAS_MODEL;
  const defaultModel = envModel || CEREBRAS_DEFAULT_MODEL;
  return {
    name: 'Cerebras',
    apiKey: process.env.CEREBRAS_API_KEY,
    baseUrl: process.env.CEREBRAS_BASE_URL || 'https://api.cerebras.ai/v1',
    defaultModel,
    allowedModels: [...new Set([defaultModel, CEREBRAS_DEFAULT_MODEL])],
    missingKeyMessage: 'Cerebras API key missing. Set CEREBRAS_API_KEY in backend/.env',
  };
};

const handleChat = (provider: 'grok' | 'cerebras') =>
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const cfg = getProvider(provider);

    if (!cfg.apiKey) {
      return res.status(500).json({ message: cfg.missingKeyMessage });
    }

    const { prompt, messages, model, temperature, maxTokens } = req.body as z.infer<typeof grokChatSchema>;

    const normalizedMessages: GrokMessage[] =
      Array.isArray(messages) && messages.length > 0
        ? messages
        : prompt
          ? [{ role: 'user', content: prompt }]
          : [];

    const response = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`
      },
      body: JSON.stringify({
        model: model && cfg.allowedModels.includes(model) ? model : cfg.defaultModel,
        messages: normalizedMessages,
        ...(typeof temperature === 'number' ? { temperature } : {}),
        ...(typeof maxTokens === 'number' ? { max_tokens: maxTokens } : {})
      }),
      signal: AbortSignal.timeout(AI_FETCH_TIMEOUT_MS),
    });

    const result = (await response.json().catch(() => null)) as GrokChatCompletionResponse | null;

    if (!response.ok) {
      // Log the full error server-side for debugging, but never expose
      // API provider details (rate limits, internal error messages, etc.) to the client.
      log.error(`${cfg.name} API error ${response.status}`, { body: JSON.stringify(result) });
      return res.status(502).json({
        message: 'The AI service returned an error. Please try again later.'
      });
    }

    const text = result?.choices?.[0]?.message?.content ?? '';

    const validation = chatResponseSchema.safeParse(result);
    if (!validation.success) {
      return res.status(502).json({
        message: 'Received an unexpected response format from the AI provider',
      });
    }

    res.json({ text });
  });

const router = Router();

router.post('/grok', uploadLimiter, authenticate, validate(grokChatSchema), handleChat('grok'));
router.post('/cerebras', uploadLimiter, authenticate, validate(grokChatSchema), handleChat('cerebras'));

export default router;
