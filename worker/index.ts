export interface Env {
  R2_PRIVATE: R2BucketLike;
  R2_PUBLIC: R2BucketLike;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_ANON_JWT: string;
  PUBLIC_APP_ORIGIN: string;
  PUBLIC_MEDIA_BASE_URL?: string;
  TURNSTILE_SECRET_KEY?: string;
}
interface R2ObjectLike {
  body: ReadableStream;
  httpMetadata?: { contentType?: string; cacheControl?: string };
  size?: number;
  etag?: string;
}
interface R2BucketLike {
  get(key: string): Promise<R2ObjectLike | null>;
  put(key: string, value: ReadableStream | ArrayBuffer | Uint8Array | string, options?: { httpMetadata?: { contentType?: string; cacheControl?: string } }): Promise<unknown>;
  delete(key: string): Promise<void>;
}
interface ExecutionContextLike { waitUntil(promise: Promise<unknown>): void; passThroughOnException?(): void; }

const json = (data: unknown, status = 200, origin?: string) => new Response(JSON.stringify(data), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-origin": origin ?? "*",
    "access-control-allow-headers": "authorization, content-type",
    "access-control-allow-methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
    "vary": "Origin",
  },
});
const corsHeaders = (origin: string | null, allowed: string) => ({
  "access-control-allow-origin": origin === allowed ? allowed : allowed,
  "access-control-allow-headers": "authorization, content-type, apikey, x-client-info",
  "access-control-allow-methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
  "access-control-max-age": "86400",
  "vary": "Origin",
});

export default {
  async fetch(request: Request, env: Env, _ctx?: ExecutionContextLike): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get("origin");
    const allowedOrigin = env.PUBLIC_APP_ORIGIN || url.origin;

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin, allowedOrigin) });
    }
    if (!url.pathname.startsWith("/api/")) return json({ error: "Not found." }, 404, allowedOrigin);

    if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_ANON_JWT) {
      return json({ error: "The academy API is not configured. Contact the website administrator." }, 503, allowedOrigin);
    }

    // Private media is deliberately denied until the metadata authorization
    // endpoint and signed R2 URL flow are enabled. A Bearer header alone is
    // never treated as proof of ownership.
    if (url.pathname.startsWith("/api/media/private/") || url.pathname.startsWith("/api/media/public/")) {
      return json({ error: "Media delivery is not enabled until its authorization route is deployed." }, 503, allowedOrigin);
    }

    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 8 * 1024 * 1024) {
      return json({ error: "Request is too large. Use the secure R2 media upload route for files." }, 413, allowedOrigin);
    }

    const upstreamUrl = new URL(env.SUPABASE_URL);
    upstreamUrl.pathname = "/functions/v1/iba-api" + url.pathname;
    upstreamUrl.search = url.search;

    const headers = new Headers();
    headers.set("apikey", env.SUPABASE_ANON_KEY);
    headers.set("authorization", request.headers.get("authorization") || `Bearer ${env.SUPABASE_ANON_JWT}`);
    headers.set("content-type", request.headers.get("content-type") || "application/json");
    headers.set("accept", request.headers.get("accept") || "application/json");
    headers.set("x-client-info", "the-inspire-student-app-cloudflare-pages-function");

    const init: RequestInit = { method: request.method, headers };
    if (request.method !== "GET" && request.method !== "HEAD") init.body = request.body;

    try {
      const upstream = await fetch(upstreamUrl.toString(), init);
      const responseHeaders = new Headers(upstream.headers);
      responseHeaders.set("cache-control", "no-store");
      responseHeaders.set("access-control-allow-origin", allowedOrigin);
      responseHeaders.set("access-control-allow-headers", "authorization, content-type, apikey, x-client-info");
      responseHeaders.set("access-control-allow-methods", "GET, POST, PATCH, PUT, DELETE, OPTIONS");
      responseHeaders.set("vary", "Origin");
      return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers: responseHeaders });
    } catch {
      return json({ error: "The academy data service could not be reached. Please try again shortly." }, 502, allowedOrigin);
    }
  },
};
