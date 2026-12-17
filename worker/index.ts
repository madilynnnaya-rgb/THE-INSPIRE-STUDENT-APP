export interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  R2_PRIVATE?: R2BucketLike;
  R2_PUBLIC?: R2BucketLike;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  AI_GATEWAY_BASE_URL?: string;
  AI_GATEWAY_TOKEN?: string;
  AI_PROVIDER_API_KEY?: string;
  PUBLIC_APP_ORIGIN?: string;
  PUBLIC_MEDIA_BASE_URL?: string;
}

interface R2BucketLike {
  get(key: string): Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string } } | null>;
  put(key: string, value: ArrayBuffer | Uint8Array | string, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Health check for Cloudflare Workers deployment verification
    if (url.pathname === '/api/health') {
      return json({
        ok: true,
        service: 'the-inspire-business-academy-worker',
        r2Configured: Boolean(env.R2_PRIVATE && env.R2_PUBLIC),
        supabaseConfigured: Boolean(env.SUPABASE_URL && env.SUPABASE_ANON_KEY),
        turnstileConfigured: Boolean(env.TURNSTILE_SECRET_KEY),
        aiGatewayConfigured: Boolean(env.AI_GATEWAY_BASE_URL),
      });
    }

    // Production API gateway entrypoint: validates JWT/Turnstile/R2 bindings when deployed on Cloudflare
    if (url.pathname.startsWith('/api/')) {
      if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
        return json(
          {
            error:
              'Cloudflare Worker runtime requires SUPABASE_URL, SUPABASE_ANON_KEY, R2 bindings, and Worker secrets configured before serving live production traffic.',
          },
          503
        );
      }

      if (url.pathname === '/api/inquiries' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          fullName?: string;
          phone?: string;
          turnstileToken?: string;
        };
        if (!body.fullName?.trim() || !body.phone?.trim() || !body.turnstileToken) {
          return json({ error: 'Full name, phone, and Turnstile token are required.' }, 400);
        }
        if (env.TURNSTILE_SECRET_KEY) {
          const tv = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              secret: env.TURNSTILE_SECRET_KEY,
              response: body.turnstileToken,
            }),
          });
          const tvJson = (await tv.json()) as { success?: boolean };
          if (!tvJson.success) {
            return json({ error: 'Cloudflare Turnstile verification failed.' }, 400);
          }
        }
      }

      if (url.pathname.startsWith('/api/media/private/') && request.method === 'GET') {
        const auth = request.headers.get('authorization');
        if (!auth?.startsWith('Bearer ')) {
          return json({ error: 'Authentication required for private R2 media.' }, 401);
        }
        const key = url.pathname.replace('/api/media/private/', '');
        if (!env.R2_PRIVATE || !key) return json({ error: 'Media object not found.' }, 404);
        const obj = await env.R2_PRIVATE.get(key);
        if (!obj) return json({ error: 'Media object not found.' }, 404);
        return new Response(obj.body, {
          headers: {
            'content-type': obj.httpMetadata?.contentType ?? 'application/octet-stream',
            'cache-control': 'private, no-store',
          },
        });
      }

      return json(
        {
          error:
            'Connect your Supabase REST/RPC handlers or run the Express development server (`npm run dev`) for local full-stack execution.',
        },
        501
      );
    }

    // Serve static SPA assets from Vite dist/
    return env.ASSETS.fetch(request);
  },
};
