import { getFubConfig } from "../config/env.js";
import { logJson } from "../utils/logger.js";

const DEFAULT_HEADERS = {
  Accept: "application/json",
  "Content-Type": "application/json",
} as const;

export type FubRequestInit = Omit<RequestInit, "headers"> & {
  headers?: Record<string, string>;
  operation?: string;
};

function basicAuthHeader(apiKey: string): string {
  const token = Buffer.from(`${apiKey}:`, "utf8").toString("base64");
  return `Basic ${token}`;
}

function parseRetryAfterSeconds(res: Response): number {
  const h = res.headers.get("retry-after");
  if (!h) return 1;
  const n = parseInt(h, 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export class FubClient {
  private readonly apiKey: string;
  private readonly systemName: string;
  private readonly systemKey: string;
  private readonly baseUrl: string;

  constructor(cfg?: ReturnType<typeof getFubConfig>) {
    const c = cfg ?? getFubConfig();
    this.apiKey = c.apiKey;
    this.systemName = c.systemName;
    this.systemKey = c.systemKey;
    this.baseUrl = c.baseUrl.replace(/\/$/, "");
  }

  /** Use when webhook payloads include absolute URIs. */
  async fetchAbsolute(url: string, init?: FubRequestInit): Promise<unknown> {
    return this.doFetch(url, init);
  }

  async requestJson(method: string, pathOrUrl: string, init?: FubRequestInit): Promise<unknown> {
    const url = pathOrUrl.startsWith("http") ? pathOrUrl : `${this.baseUrl}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
    return this.doFetch(url, { ...init, method });
  }

  async get(pathWithQuery: string, init?: FubRequestInit): Promise<unknown> {
    return this.requestJson("GET", pathWithQuery, init);
  }

  private async doFetch(url: string, init?: FubRequestInit): Promise<unknown> {
    const operation = init?.operation ?? url;
    const headers: Record<string, string> = {
      ...DEFAULT_HEADERS,
      Authorization: basicAuthHeader(this.apiKey),
      "X-System": this.systemName,
      "X-System-Key": this.systemKey,
      ...(init?.headers ?? {}),
    };

    let attempt = 0;
    const maxAttempts = 8;

    while (attempt < maxAttempts) {
      const started = Date.now();
      attempt += 1;
      try {
        const res = await fetch(url, {
          ...init,
          headers,
        });

        const durationMs = Date.now() - started;
        const remaining = res.headers.get("x-ratelimit-remaining");
        const limit = res.headers.get("x-ratelimit-limit");
        const window = res.headers.get("x-ratelimit-window");
        const context = res.headers.get("x-ratelimit-context");

        if (res.status === 429) {
          const waitSec = parseRetryAfterSeconds(res);
          logJson("fub_api_call_rate_limited", {
            operation,
            url,
            status: res.status,
            durationMs,
            attempt,
            retryAfterSec: waitSec,
            rateLimitContext: context,
          });
          await sleep(waitSec * 1000);
          continue;
        }

        const text = await res.text();
        let body: unknown = text;
        try {
          body = text.length ? JSON.parse(text) : null;
        } catch {
          body = text;
        }

        if (!res.ok) {
          logJson("fub_api_call_failed", {
            operation,
            url,
            status: res.status,
            durationMs,
            attempt,
            upstreamBody:
              typeof body === "object" && body !== null ? body : String(body).slice(0, 2000),
            rateLimitRemaining: remaining,
            rateLimitLimit: limit,
            rateLimitWindow: window,
            rateLimitContext: context,
          });
          const err = new Error(`FUB HTTP ${res.status} on ${operation}`);
          (err as Error & { status?: number }).status = res.status;
          throw err;
        }

        logJson("fub_api_call_succeeded", {
          operation,
          url,
          status: res.status,
          durationMs,
          attempt,
          rateLimitRemaining: remaining,
          rateLimitLimit: limit,
          rateLimitWindow: window,
          rateLimitContext: context,
        });

        return body;
      } catch (e) {
        const durationMs = Date.now() - started;
        if ((e as Error).message?.includes("FUB HTTP")) throw e;
        logJson("fub_api_call_failed", {
          operation,
          url,
          durationMs,
          attempt,
          error: String(e),
        });
        await sleep(Math.min(30_000, 500 * 2 ** attempt));
      }
    }

    throw new Error(`FUB request exhausted retries: ${operation}`);
  }

  /** Paginates standard list endpoints using limit/offset until `_metadata.total` is reached. */
  async *paginate(
    path: string,
    collectionKeys: string[],
    extraParams?: Record<string, string | number | boolean | undefined>
  ): AsyncGenerator<unknown[], void, void> {
    const limit = 100;
    let offset = 0;
    let total = Infinity;

    while (offset < total) {
      const params = new URLSearchParams();
      params.set("limit", String(limit));
      params.set("offset", String(offset));
      if (extraParams) {
        for (const [k, v] of Object.entries(extraParams)) {
          if (v === undefined) continue;
          params.set(k, String(v));
        }
      }

      const qs = params.toString();
      const urlPath = `${path}?${qs}`;
      const body = (await this.get(urlPath, { operation: `GET ${path}` })) as Record<
        string,
        unknown
      >;

      const meta = body["_metadata"] as Record<string, unknown> | undefined;
      if (meta && typeof meta["total"] === "number") total = meta["total"] as number;

      let rows: unknown[] = [];
      for (const key of collectionKeys) {
        const v = body[key];
        if (Array.isArray(v)) {
          rows = v;
          break;
        }
      }

      yield rows;
      offset += limit;
    }
  }
}

export function pickCollection(data: unknown, keys: string[]): unknown[] {
  if (!data || typeof data !== "object") return [];
  const o = data as Record<string, unknown>;
  for (const k of keys) {
    const v = o[k];
    if (Array.isArray(v)) return v;
  }
  return [];
}
