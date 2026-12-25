import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
process.env.RESEND_API_KEY = "mock";
process.env.SUPABASE_URL = "https://mock.invalid";
process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_mock";
const pdf = Buffer.from("%PDF-1.7 test");
let sends = 0,
  version = 0,
  status = "agendado",
  providerStatus = 403;
const stamp = () => new Date(1000 * version).toISOString();
global.fetch = async (input, init) => {
  const req = new Request(input, init);
  const u = new URL(req.url);
  console.log(req.method, u.pathname);
  if (u.hostname === "mock.invalid" && u.pathname.includes("envios_ebook")) {
    if (req.method === "GET") {
      assert.match(u.searchParams.get("or"), /a_enviar,updated_at.lt/);
      assert.ok(u.searchParams.has("enviar_em"));
      return Response.json(
        status === "enviado"
          ? []
          : [
              {
                id: "row",
                email: "test@example.org",
                tentativas: 0,
                nome: "Teste",
                updated_at: stamp(),
              },
            ],
      );
    }
    if (req.method === "PATCH") {
      const body = await req.json();
      if (u.searchParams.get("updated_at") !== "eq." + stamp()) return Response.json([]);
      if (body.status === "a_enviar") {
        assert.match(body.versao, /^[a-f0-9]{64}$/);
        assert.equal(body.arquivo, "21-days-closer-to-god.pdf");
      }
      if (body.status === "enviado") assert.equal(body.resend_id, "ok");
      version++;
      status = body.status;
      if (status === "a_enviar") return Response.json([{ updated_at: stamp() }]);
      return Response.json({ id: "row" });
    }
  }
  if (u.hostname === "mock.invalid" && u.pathname.endsWith("21-days-closer-to-god.pdf"))
    return new Response(pdf, { headers: { "content-type": "application/pdf" } });
  if (u.hostname === "api.resend.com") {
    assert.equal(req.headers.get("Idempotency-Key"), "ebook-doador-row");
    const msg = await req.json();
    assert.equal(msg.subject, "21 Days Closer to God");
    assert.match(msg.text, /Open the attached PDF/);
    assert.equal(msg.attachments[0].filename, "21-days-closer-to-god.pdf");
    assert.deepEqual(Buffer.from(msg.attachments[0].content, "base64"), pdf);
    assert.deepEqual(msg.to, ["test@example.org"]);
    if (providerStatus === 403) return new Response("", { status: 403 });
    sends++;
    return Response.json({ id: "ok" });
  }
  throw Error("unexpected request");
};
const { default: worker } = await import("../.output/server/index.mjs");
const config = JSON.parse(readFileSync(".output/server/wrangler.json"));
assert.deepEqual(config.triggers.crons, ["*/15 * * * *"]);
async function run(cron = config.triggers.crons[0]) {
  const tasks = [];
  await worker.scheduled({ cron }, process.env, { waitUntil: (t) => tasks.push(t) });
  await Promise.all(tasks);
}
await run("0 0 * * *");
assert.equal(version, 0);
await run();
assert.equal(status, "agendado");
assert.equal(version, 2);
providerStatus = 200;
status = "a_enviar";
await Promise.all([run(), run()]);
assert.equal(status, "enviado");
await run();
assert.equal(sends, 1);
console.log("OK");
