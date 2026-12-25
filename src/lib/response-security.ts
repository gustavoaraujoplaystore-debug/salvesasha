// Keep the payment frames, scripts and campaign attribution unchanged.
export function secureResponse(request: Request, response: Response): Response {
  const path = new URL(request.url).pathname;
  const html = response.headers.get("content-type")?.toLowerCase().startsWith("text/html");
  const account = /^\/(admin|app|entrar|cadastrar|atualizar-senha|redefinir-senha)(\/|$)/i.test(path);
  const payment = /^\/(checkout|retentar|obrigado|upsell-1|upsell-2)(\/|$)/i.test(path);
  const sensitive = account || payment || /^\/(api|_serverFn|lovable)(\/|$)/i.test(path);
  if (response.status === 101 || (!html && !sensitive && request.method === "GET")) return response;

  const headers = new Headers(response.headers);
  if (html || headers.get("content-type")?.includes("application/json")) {
    headers.set("X-Content-Type-Options", "nosniff");
  }
  if (sensitive || request.method === "POST" || response.status >= 500) {
    headers.set("Cache-Control", "private, no-store");
  }
  if (html) {
    if (!headers.has("Referrer-Policy")) {
      headers.set("Referrer-Policy", payment ? "strict-origin" : sensitive ? "no-referrer" : "strict-origin-when-cross-origin");
    }
    if (account) {
      headers.append("Content-Security-Policy", "frame-ancestors 'self'");
      headers.set("X-Robots-Tag", "noindex, nofollow");
    }
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
