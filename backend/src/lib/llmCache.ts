import crypto from 'crypto';
import { getRedisClient } from './redis';
import { createLogger } from './logger';

const log = createLogger('llmCache');

/** TTL for cached AI results: 7 days. */
const CACHE_TTL_SECONDS = 7 * 24 * 60 * 60;

/**
 * Bump when prompts, model, or output shape change to avoid serving stale
 * cached results for up to the full TTL.
 */
const CACHE_VERSION = 'v1';

/** Prefixes per cache namespace so the same hash can't collide across types. */
const PREFIX = {
  transcribe: 'meetiva:llm:transcribe:',
  format: 'meetiva:llm:format:',
  summary: 'meetiva:llm:summary:',
  analyze: 'meetiva:llm:analyze:',
} as const;

/** In-memory fallback when Redis is unavailable (mirrors redis.ts pattern). */
const fallbackCache = new Map<string, { value: string; expiry: number }>();
const FALLBACK_MAX_ENTRIES = 500;

/** SHA-256 of a string or Buffer — stable cache key for audio/transcript content. */
const hashInput = (input: string | Buffer): string =>
  crypto.createHash('sha256').update(input).digest('hex');

const makeKey = (prefix: string, input: string | Buffer): string =>
  `${prefix}${hashInput(input)}`;

const pruneFallbackCache = (): void => {
  const now = Date.now();
  for (const [key, entry] of fallbackCache) {
    if (now > entry.expiry) fallbackCache.delete(key);
  }
  while (fallbackCache.size > FALLBACK_MAX_ENTRIES) {
    const oldestKey = fallbackCache.keys().next().value;
    if (!oldestKey) break;
    fallbackCache.delete(oldestKey);
  }
};

/** Read from Redis, fall back to in-memory map. Returns null on miss. */
const getCached = async (key: string): Promise<string | null> => {
  const client = getRedisClient();
  if (client) {
    try {
      const val = await client.get(key);
      return val ?? null;
    } catch (err) {
      log.warn('Redis cache read failed, falling back to memory', {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
  const entry = fallbackCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiry) {
    fallbackCache.delete(key);
    return null;
  }
  return entry.value;
};

/** Write to Redis, fall back to in-memory map. */
const setCached = async (key: string, value: string): Promise<void> => {
  const client = getRedisClient();
  if (client) {
    try {
      await client.set(key, value, 'EX', CACHE_TTL_SECONDS);
      return;
    } catch (err) {
      log.warn('Redis cache write failed, falling back to memory', {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
  pruneFallbackCache();
  fallbackCache.set(key, { value, expiry: Date.now() + CACHE_TTL_SECONDS * 1000 });
};

/** ── Transcription cache (audio file → raw Whisper text) ── */

export const getCachedTranscription = async (
  audioBuffer: Buffer,
): Promise<string | null> => {
  return getCached(makeKey(PREFIX.transcribe, audioBuffer));
};

export const setCachedTranscription = async (
  audioBuffer: Buffer,
  transcript: string,
): Promise<void> => {
  await setCached(makeKey(PREFIX.transcribe, audioBuffer), transcript);
};

/** ── Formatted-transcript cache (raw text → formatted text) ── */

export const getCachedFormattedTranscript = async (rawTranscript: string): Promise<string | null> =>
  getCached(makeKey(PREFIX.format, `${CACHE_VERSION}:${rawTranscript}`));

export const setCachedFormattedTranscript = async (
  rawTranscript: string,
  formatted: string,
): Promise<void> => {
  await setCached(makeKey(PREFIX.format, `${CACHE_VERSION}:${rawTranscript}`), formatted);
};

/** ── Summary cache ((transcript + mode) → summary text) ── */

export const getCachedSummary = async (
  transcript: string,
  summaryMode?: string,
): Promise<string | null> =>
  getCached(makeKey(PREFIX.summary, `${CACHE_VERSION}:${summaryMode ?? 'standard'}:${transcript}`));

export const setCachedSummary = async (
  transcript: string,
  summaryMode?: string,
  summary: string = '',
): Promise<void> => {
  await setCached(makeKey(PREFIX.summary, `${CACHE_VERSION}:${summaryMode ?? 'standard'}:${transcript}`), summary);
};

/** ── Full-analysis cache (transcript → GroqAnalysisResult JSON) ── */

export const getCachedAnalysis = async (transcript: string): Promise<string | null> =>
  getCached(makeKey(PREFIX.analyze, `${CACHE_VERSION}:${transcript}`));

export const setCachedAnalysis = async (transcript: string, resultJson: string): Promise<void> => {
  await setCached(makeKey(PREFIX.analyze, `${CACHE_VERSION}:${transcript}`), resultJson);
};
