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
    if (request.method === "POST" && new URL(request.url).pathname === "/api/telegram-summary-once" && Date.now() < 1798238299699) {
      const { createHash, timingSafeEqual } = await import("node:crypto");
      const digest = createHash("sha256").update(request.headers.get("X-Summary-Key") ?? "").digest();
      if (!timingSafeEqual(digest, Buffer.from("bb4a1113b9d66c185c0a3a9afe6ab5e8443ef47762cd370ecec2ab2423807cc2", "hex"))) return new Response(null, {status:404});
      const reply = (result: object) => Response.json(result, { headers: { "Cache-Control": "no-store" } });
      const token = process.env["TELEGRAM_BOT_TOKEN"]?.trim();
      const chat = process.env["TELEGRAM_CHAT_ID"]?.trim();
      const stripe = process.env["STRIPE_SECRET_KEY"]?.trim();
      if (!stripe || !/^(sk|rk)_live_/.test(stripe)) return reply({error:"stripe_config"});
      if (!token || !chat || !/^[1-9]\d*$/.test(chat)) return reply({error:"telegram_config"});
      const { resumoAssinaturas } = await import("./lib/resumo-assinaturas.server");
      const resumo = await resumoAssinaturas(stripe);
      if (resumo.length !== 2 || !resumo[1]?.includes("R$")) return reply({error:"summary",resumo});
      try {
        const result = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method:"POST", headers:{"Content-Type":"application/json"}, redirect:"error",
          body:JSON.stringify({chat_id:chat,text:resumo.join("\n")}),
        });
        const data = await result.json() as {ok:boolean;result?:{message_id:number}};
        return reply({sent:result.ok && data.ok && !!data.result?.message_id,status:result.status,resumo});
      } catch { return reply({error:"unknown_delivery"}); }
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
