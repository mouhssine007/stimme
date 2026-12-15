/**
 * Shared JSON download for remote content (R2). One place for the timeout and retry policy:
 * - transient failures (network error, timeout, 408, 429, 5xx) are retried a bounded number of times
 *   with exponential backoff and full jitter, and `Retry-After` is respected (capped);
 * - permanent failures (other 4xx) are never retried;
 * - a caller's AbortSignal cancels the request and any pending wait.
 */
export class HttpError extends Error {
  constructor(readonly status: number) {
    super('HTTP ' + status);
  }
}
export type FetchOptions = {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  attempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  signal?: AbortSignal;
  headers?: Record<string, string>;
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  random?: () => number;
};
const transient = (status: number) => status === 408 || status === 429 || status >= 500;
export function retryAfterMs(value: string | null | undefined, now = Date.now()) {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - now) : undefined;
}
const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new Error('aborted'));
    const timer = setTimeout(() => { signal?.removeEventListener('abort', stop); resolve(); }, ms);
    const stop = () => { clearTimeout(timer); reject(new Error('aborted')); };
    signal?.addEventListener('abort', stop, { once: true });
  });

export async function fetchJson(url: string, options: FetchOptions = {}): Promise<unknown> {
  const {
    fetchImpl = fetch, timeoutMs = 10_000, attempts = 3, baseDelayMs = 400, maxDelayMs = 6_000,
    signal, headers, sleep = wait, random = Math.random,
  } = options;
  for (let attempt = 1; ; attempt++) {
    if (signal?.aborted) throw new Error('aborted');
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal?.addEventListener('abort', cancel, { once: true });
    const timer = setTimeout(cancel, timeoutMs);
    let delay: number | undefined;
    try {
      const res = await fetchImpl(url, { signal: controller.signal, headers });
      if (res.ok) return await res.json();
      if (!transient(res.status)) throw new HttpError(res.status);
      delay = retryAfterMs(res.headers?.get?.('Retry-After'));
      if (attempt >= attempts) throw new HttpError(res.status);
    } catch (error) {
      if (signal?.aborted || attempt >= attempts || error instanceof HttpError) throw error;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
    }
    await sleep(Math.min(maxDelayMs, delay ?? random() * baseDelayMs * 2 ** attempt), signal);
  }
}
