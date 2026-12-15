import { ProviderError } from "./types";

/**
 * fetch wrapper for connectors: timeout, JSON, retry with exponential backoff
 * on 429/5xx, honours Retry-After (capped). Non-retryable errors surface fast.
 */
export async function httpJson<T = unknown>(url: string, init: RequestInit & { retries?: number; timeoutMs?: number } = {}): Promise<T> {
  const retries = init.retries ?? 3;
  let attempt = 0;
  for (;;) {
    attempt++;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), init.timeoutMs ?? 15_000);
    try {
      const res = await fetch(url, { ...init, signal: ctrl.signal, headers: { accept: "application/json", "user-agent": "builders-club-sync/1.0", ...(init.headers ?? {}) } });
      if (res.ok) return (await res.json()) as T;
      const retryable = res.status === 429 || res.status >= 500;
      const body = (await res.text()).slice(0, 300);
      if (!retryable || attempt > retries) throw new ProviderError(`HTTP ${res.status} from ${new URL(url).host}: ${body}`, retryable, res.status);
      const ra = Number(res.headers.get("retry-after"));
      await sleep(Number.isFinite(ra) && ra > 0 ? Math.min(ra * 1000, 30_000) : backoff(attempt));
    } catch (e) {
      if (e instanceof ProviderError) throw e;
      if (attempt > retries) throw new ProviderError(`Network error: ${(e as Error).message}`, true);
      await sleep(backoff(attempt));
    } finally {
      clearTimeout(timer);
    }
  }
}

const backoff = (attempt: number) => Math.min(500 * 2 ** (attempt - 1), 8_000) + Math.floor(Math.random() * 250);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
