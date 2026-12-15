import { fetchJson, HttpError, retryAfterMs } from '../src/services/net/fetchJson';

const reply = (status: number, body: unknown = {}, retryAfter?: string) =>
  ({ ok: status < 300, status, headers: { get: (k: string) => (k === 'Retry-After' ? retryAfter ?? null : null) }, json: async () => body }) as unknown as Response;
const run = (responses: Array<Response | Error>, extra = {}) => {
  const waits: number[] = [];
  const fetchImpl = jest.fn(async () => {
    const next = responses.shift()!;
    if (next instanceof Error) throw next;
    return next;
  });
  const options = { fetchImpl: fetchImpl as unknown as typeof fetch, sleep: async (ms: number) => { waits.push(ms); }, random: () => 1, ...extra };
  return { fetchImpl, waits, call: () => fetchJson('https://x.test/a.json', options) };
};

describe('fetchJson', () => {
  it('returns the body on success without retrying', async () => {
    const t = run([reply(200, { a: 1 })]);
    await expect(t.call()).resolves.toEqual({ a: 1 });
    expect(t.fetchImpl).toHaveBeenCalledTimes(1);
  });
  it('retries transient statuses with exponential backoff and then succeeds', async () => {
    const t = run([reply(503), reply(500), reply(200, { ok: true })]);
    await expect(t.call()).resolves.toEqual({ ok: true });
    expect(t.waits).toEqual([800, 1600]);
  });
  it('respects Retry-After on 429 and caps it', async () => {
    const t = run([reply(429, {}, '2'), reply(429, {}, '600'), reply(200, { ok: 1 })]);
    await t.call();
    expect(t.waits).toEqual([2000, 6000]);
  });
  it('gives up after the bounded number of attempts', async () => {
    const t = run([reply(503), reply(503), reply(503)]);
    await expect(t.call()).rejects.toMatchObject({ status: 503 });
    expect(t.fetchImpl).toHaveBeenCalledTimes(3);
  });
  it('never retries permanent failures', async () => {
    const t = run([reply(404)]);
    await expect(t.call()).rejects.toBeInstanceOf(HttpError);
    expect(t.fetchImpl).toHaveBeenCalledTimes(1);
  });
  it('retries network errors such as DNS failure or timeout', async () => {
    const t = run([new Error('Unable to resolve host'), reply(200, { ok: 1 })]);
    await expect(t.call()).resolves.toEqual({ ok: 1 });
  });
  it('stops at once when the caller aborts', async () => {
    const controller = new AbortController();
    controller.abort();
    const t = run([reply(200)], { signal: controller.signal });
    await expect(t.call()).rejects.toThrow('aborted');
    expect(t.fetchImpl).not.toHaveBeenCalled();
  });
  it('parses Retry-After seconds and dates', () => {
    expect(retryAfterMs('3')).toBe(3000);
    expect(retryAfterMs(new Date(10_000).toUTCString(), 4000)).toBe(6000);
    expect(retryAfterMs('nonsense')).toBeUndefined();
  });
});
