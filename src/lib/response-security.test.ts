import { test } from "node:test";
import assert from "node:assert/strict";
import { secureResponse } from "./response-security";

function page(path: string) {
  return secureResponse(new Request("https://example.org" + path), new Response("ok", {
    headers: { "Content-Type": "text/html", "Set-Cookie": "a=b" },
  }));
}

test("admin pages are private and protected against framing", () => {
  const h = page("/admin/ebooks").headers;
  assert.equal(h.get("content-security-policy"), "frame-ancestors 'self'");
  assert.equal(h.get("cache-control"), "private, no-store");
  assert.equal(h.get("referrer-policy"), "no-referrer");
});

test("payment links stay private without limiting embedded payment providers", () => {
  for (const path of ["/checkout", "/retentar?token=test", "/obrigado"]) {
    const h = page(path).headers;
    assert.equal(h.get("cache-control"), "private, no-store");
    assert.equal(h.get("referrer-policy"), "strict-origin");
    assert.equal(h.get("content-security-policy"), null);
  }
});

test("campaigns keep cookies and caching behavior", async () => {
  for (const path of ["/donate", "/donate2", "/betty", "/donate3"]) {
    const r = page(path);
    assert.equal(r.headers.get("set-cookie"), "a=b");
    assert.equal(r.headers.get("cache-control"), null);
    assert.equal(r.headers.get("x-content-type-options"), "nosniff");
    assert.equal(await r.text(), "ok");
  }
});

test("webhook response status and body are unchanged", async () => {
  const r = secureResponse(new Request("https://example.org/api/public/webhooks/stripe", { method: "POST" }),
    Response.json({ received: true }, { status: 202 }));
  assert.equal(r.status, 202);
  assert.deepEqual(await r.json(), { received: true });
  assert.equal(r.headers.get("cache-control"), "private, no-store");
});
