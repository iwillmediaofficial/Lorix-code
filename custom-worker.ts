// Wraps the OpenNext worker to add a daily Cron Trigger that pings Supabase,
// redirect www.lorixenergy.com to lorixenergy.com, and keep workers.dev out of search results.
// @ts-expect-error: generated at build time by `opennextjs-cloudflare build`
import handler from './.open-next/worker.js';
import { hostAction } from './lib/canonical-host';

type Env = { CRON_SECRET?: string; NEXT_PUBLIC_SITE_URL?: string };
type Ctx = { waitUntil(p: Promise<unknown>): void };

export default {
  async fetch(request: Request, env: Env, ctx: Ctx): Promise<Response> {
    const action = hostAction(new URL(request.url));
    if (action && 'redirect' in action) return Response.redirect(action.redirect, 301);
    const res: Response = await handler.fetch(request, env, ctx);
    if (!action) return res;
    const out = new Response(res.body, res);
    out.headers.set('X-Robots-Tag', 'noindex');
    return out;
  },
  async scheduled(_event: unknown, env: Env, ctx: Ctx) {
    const req = new Request(`${env.NEXT_PUBLIC_SITE_URL ?? 'https://lorixenergy.com'}/api/keepalive`, {
      headers: { authorization: `Bearer ${env.CRON_SECRET ?? ''}` },
    });
    ctx.waitUntil(handler.fetch(req, env, ctx));
  },
};
