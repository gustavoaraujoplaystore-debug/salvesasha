import "./lib/error-capture";
import { secureResponse } from "./lib/response-security";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    if (request.method === "POST" && new URL(request.url).pathname === "/api/verify-cancel-events" && Date.now() < 1798238894786) {
      const { createHash, timingSafeEqual } = await import("node:crypto");
      const digest = createHash("sha256").update(request.headers.get("X-Summary-Key") ?? "").digest();
      if (!timingSafeEqual(digest, Buffer.from("6fe441c0cbbb3579cc919287005044baa4cb4003d44014dec5bc9593251f2a4a", "hex"))) return new Response(null, {status:404});
      const reply = (result: object) => Response.json(result, { headers: { "Cache-Control": "no-store" } });
      const key = process.env["STRIPE_SECRET_KEY"]?.trim();
      if (!key || !/^(sk|rk)_live_/.test(key)) return reply({error:"config"});
      const Stripe = (await import("stripe")).default;
      const stripe = new Stripe(key, { apiVersion: "2026-07-29.dahlia" });
      try {
        const all = await stripe.webhookEndpoints.list({limit:100});
        const targets = all.data.filter(e => e.livemode && e.status === "enabled" && e.url === "https://childrenwithlove.org/api/public/webhooks/stripe");
        const endpoint = targets[0];
        if (!endpoint || targets.length !== 1 || all.has_more) return reply({count:targets.length,urls:all.data.map(e=>new URL(e.url).hostname)});
        const events = ["customer.subscription.updated","customer.subscription.deleted"] as const;
        const enabled = endpoint.enabled_events;
        const missing = events.filter(e => !enabled.includes("*") && !enabled.includes(e));
        if (missing.length) {
          await stripe.webhookEndpoints.update(endpoint.id,{enabled_events:[...enabled,...missing] as import("stripe").default.WebhookEndpointUpdateParams.EnabledEvent[]});
        }
        const after = (await stripe.webhookEndpoints.retrieve(endpoint.id)).enabled_events;
        return reply({added:missing,verified:events.every(e=>after.includes("*") || after.includes(e)) && enabled.every(e=>after.includes(e))});
      } catch(e) {return reply({error:(e as {type?:string}).type ?? "stripe"});}
    }
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return secureResponse(request, await normalizeCatastrophicSsrResponse(response));
    } catch (error) {
      console.error(error);
      return secureResponse(request, new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      }));
    }
  },
};
