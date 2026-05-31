export class HttpTimeoutError extends Error {
  constructor(url: string, timeoutMs: number) {
    super(`Request to ${url} timed out after ${timeoutMs}ms`);
    this.name = 'HttpTimeoutError';
  }
}

export class HttpStatusError extends Error {
  constructor(
    url: string,
    public readonly status: number,
  ) {
    super(`Request to ${url} failed with HTTP ${status}`);
    this.name = 'HttpStatusError';
  }
}

export class HttpNetworkError extends Error {
  constructor(url: string, cause: unknown) {
    super(`Network error fetching ${url}: ${cause instanceof Error ? cause.message : String(cause)}`);
    this.name = 'HttpNetworkError';
  }
}

interface GetJsonOptions {
  timeoutMs?: number;
  retries?: number;
}

const RETRY_DELAYS_MS = [500, 1500];

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Plain class — no NestJS coupling, easy to test in isolation.
export class HttpService {
  async getJson<T>(url: string, opts: GetJsonOptions = {}): Promise<T> {
    const { timeoutMs = 30_000, retries = 2 } = opts;
    let lastError: Error = new HttpNetworkError(url, 'no attempts made');

    for (let attempt = 0; attempt <= retries; attempt++) {
      if (attempt > 0) {
        await sleep(RETRY_DELAYS_MS[attempt - 1] ?? 1500);
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      let res: Response;
      try {
        res = await fetch(url, { signal: controller.signal });
      } catch (err) {
        clearTimeout(timer);
        if (controller.signal.aborted) {
          lastError = new HttpTimeoutError(url, timeoutMs);
        } else {
          lastError = new HttpNetworkError(url, err);
        }
        continue;
      }
      clearTimeout(timer);

      if (res.ok) {
        return res.json() as Promise<T>;
      }

      // 4xx: bug in caller, never retry
      if (res.status >= 400 && res.status < 500) {
        throw new HttpStatusError(url, res.status);
      }

      // 5xx: retry
      lastError = new HttpStatusError(url, res.status);
    }

    throw lastError;
  }
}
