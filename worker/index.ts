export interface Env {
  R2_PRIVATE: R2BucketLike;
  R2_PUBLIC: R2BucketLike;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_ANON_JWT: string;
  PUBLIC_APP_ORIGIN: string;
  PUBLIC_MEDIA_BASE_URL?: string;
  TURNSTILE_SECRET_KEY?: string;
  IBA_WORKER_SHARED_SECRET?: string;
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

async function callEdge(env: Env, path: string, method: string, authorization: string | null, body?: unknown, workerSecret?: string): Promise<Response> {
  const headers = new Headers({
    apikey: env.SUPABASE_ANON_KEY,
    authorization: authorization || `Bearer ${env.SUPABASE_ANON_JWT}`,
    accept: "application/json",
  });
  if (body !== undefined) headers.set("content-type", "application/json");
  if (workerSecret) headers.set("x-iba-worker-secret", workerSecret);
  return fetch(env.SUPABASE_URL + "/functions/v1/iba-api" + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function validMagic(bytes: Uint8Array, mime: string): boolean {
  const ascii = (start: number, end: number) => new TextDecoder().decode(bytes.slice(start, end));
  if (mime === "image/webp") return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
  if (mime === "application/pdf") return ascii(0, 5) === "%PDF-";
  if (mime.startsWith("application/vnd.openxmlformats-officedocument.")) return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  if (mime === "text/plain") {
    try { return !new TextDecoder("utf-8", { fatal: true }).decode(bytes).includes("\\0"); } catch { return false; }
  }
  return false;
}
function forwardError(response: Response, origin: string): Promise<Response> {
  return response.json().catch(() => ({ error: "The media authorization service returned an invalid response." }))
    .then((body) => json(body, response.status, origin));
}
async function uploadMedia(request: Request, env: Env, origin: string): Promise<Response> {
  if (!env.IBA_WORKER_SHARED_SECRET) return json({ error: "Media service is not configured." }, 503, origin);
  let form: FormData;
  try { form = await request.formData(); } catch { return json({ error: "Upload form is invalid." }, 400, origin); }
  const file = form.get("file");
  if (!(file instanceof File)) return json({ error: "Choose a file to upload." }, 400, origin);
  const purpose = String(form.get("purpose") || "");
  const authorization = request.headers.get("authorization");
  const authResponse = await callEdge(env, "/api/media/authorize-upload", "POST", authorization, {
    purpose, filename: file.name, mimeType: file.type, size: file.size, visibility: String(form.get("visibility") || "private"),
  });
  if (!authResponse.ok) return forwardError(authResponse, origin);
  const plan = await authResponse.json() as { mediaObjectId: string; objectKey: string; bucketScope: "private" | "public"; mimeType: string; maxBytes: number };
  if (file.size > plan.maxBytes || file.type !== plan.mimeType) return json({ error: "File size or type does not match the upload authorization." }, 413, origin);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!validMagic(bytes, plan.mimeType)) return json({ error: "File contents do not match the declared file type." }, 415, origin);
  const checksum = await sha256Hex(bytes);
  const bucket = plan.bucketScope === "public" ? env.R2_PUBLIC : env.R2_PRIVATE;
  await bucket.put(plan.objectKey, bytes, {
    httpMetadata: {
      contentType: plan.mimeType,
      cacheControl: plan.bucketScope === "public" ? "public, max-age=300" : "private, no-store",
    },
  });
  const complete = await callEdge(env, "/api/media/complete-upload", "POST", authorization, {
    mediaObjectId: plan.mediaObjectId, objectKey: plan.objectKey, fileSizeBytes: bytes.byteLength, checksumSha256: checksum,
  }, env.IBA_WORKER_SHARED_SECRET);
  if (!complete.ok) {
    await bucket.delete(plan.objectKey);
    return forwardError(complete, origin);
  }
  return json({ mediaObjectId: plan.mediaObjectId, fileName: file.name, mimeType: plan.mimeType, size: bytes.byteLength }, 201, origin);
}
async function serveMedia(request: Request, env: Env, id: string, origin: string): Promise<Response> {
  const authResponse = await callEdge(env, "/api/media/authorize-download?id=" + encodeURIComponent(id), "GET", request.headers.get("authorization"));
  if (!authResponse.ok) return forwardError(authResponse, origin);
  const plan = await authResponse.json() as { objectKey: string; bucketScope: "private" | "public"; mimeType: string; filename: string; visibility: string };
  const bucket = plan.bucketScope === "public" ? env.R2_PUBLIC : env.R2_PRIVATE;
  const object = await bucket.get(plan.objectKey);
  if (!object) return json({ error: "Media object is missing from storage." }, 404, origin);
  const headers = new Headers({
    "content-type": plan.mimeType,
    "content-disposition": ["image/webp", "application/pdf"].includes(plan.mimeType) ? "inline" : "attachment; filename=\"" + plan.filename.replace(/["\\r\\n]/g, "_") + "\"",
    "cache-control": plan.visibility === "public" ? "public, max-age=300" : "private, no-store",
    "x-content-type-options": "nosniff",
    "access-control-allow-origin": origin,
    "vary": "Origin",
  });
  return new Response(object.body, { status: 200, headers });
}
async function deleteMedia(request: Request, env: Env, id: string, origin: string): Promise<Response> {
  if (!env.IBA_WORKER_SHARED_SECRET) return json({ error: "Media service is not configured." }, 503, origin);
  const authorization = request.headers.get("authorization");
  const authResponse = await callEdge(env, "/api/media/authorize-delete", "POST", authorization, { mediaObjectId: id });
  if (!authResponse.ok) return forwardError(authResponse, origin);
  const plan = await authResponse.json() as { objectKey: string; bucketScope: "private" | "public" };
  const bucket = plan.bucketScope === "public" ? env.R2_PUBLIC : env.R2_PRIVATE;
  await bucket.delete(plan.objectKey);
  const complete = await callEdge(env, "/api/media/complete-delete", "POST", authorization, { mediaObjectId: id }, env.IBA_WORKER_SHARED_SECRET);
  if (!complete.ok) return forwardError(complete, origin);
  return json({ ok: true }, 200, origin);
}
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

    if (url.pathname === "/api/media/upload" && request.method === "POST") {
      try { return await uploadMedia(request, env, allowedOrigin); }
      catch { return json({ error: "Media upload failed. Please try again." }, 500, allowedOrigin); }
    }
    const mediaMatch = url.pathname.match(/^\\/api\\/media\\/([0-9a-f-]{36})$/i);
    if (mediaMatch && request.method === "GET") {
      try { return await serveMedia(request, env, mediaMatch[1], allowedOrigin); }
      catch { return json({ error: "Media file could not be retrieved." }, 500, allowedOrigin); }
    }
    if (mediaMatch && request.method === "DELETE") {
      try { return await deleteMedia(request, env, mediaMatch[1], allowedOrigin); }
      catch { return json({ error: "Media file could not be deleted." }, 500, allowedOrigin); }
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

    if (url.pathname === "/api/inquiries" && request.method === "POST") {
      if (!env.TURNSTILE_SECRET_KEY || !env.IBA_WORKER_SHARED_SECRET) {
        return json({ error: "Admissions security verification is not configured." }, 503, allowedOrigin);
      }
      const submitted = await request.clone().json().catch(() => ({})) as { turnstileToken?: string };
      const token = String(submitted.turnstileToken || "");
      if (!token) return json({ error: "Please complete the human verification check." }, 400, allowedOrigin);
      const form = new FormData();
      form.set("secret", env.TURNSTILE_SECRET_KEY);
      form.set("response", token);
      const ip = request.headers.get("cf-connecting-ip");
      if (ip) form.set("remoteip", ip);
      const verifyResponse = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        body: form,
      });
      const verification = await verifyResponse.json() as { success?: boolean };
      if (!verification.success) return json({ error: "Human verification failed. Please try again." }, 400, allowedOrigin);
      headers.set("x-iba-worker-secret", env.IBA_WORKER_SHARED_SECRET);
      headers.set("x-iba-turnstile-verified", "true");
    }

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
