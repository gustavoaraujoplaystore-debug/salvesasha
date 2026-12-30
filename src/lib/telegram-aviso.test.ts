import { test } from "node:test";
import assert from "node:assert/strict";
import { notificarTransacao, type PedidoAviso } from "./notificacoes.server";

test("Telegram envia o aviso antes do resumo e edita apenas a mensagem aprovada", async (t) => {
  const original = process.env;
  process.env = { TELEGRAM_BOT_TOKEN: "1:fake", TELEGRAM_CHAT_ID: "1", STRIPE_SECRET_KEY: "fake" };
  t.after(() => { process.env = original; });
  const chamadas: string[] = [];
  const textos: { text: string; message_id?: number }[] = [];
  let liberar!: () => void;
  const espera = new Promise<void>((resolve) => { liberar = resolve; });
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    chamadas.push(new URL(url).pathname.split("/").at(-1)!);
    if (url.startsWith("https://api.stripe.com/")) {
      await espera;
      return Response.json({ data: [], has_more: false });
    }
    textos.push(JSON.parse(String(init.body)));
    return Response.json({ ok: true, result: { message_id: textos.length } });
  });
  const pedido: PedidoAviso = { id: "mock", email: "mock@example.com", nome: null, produto: "teste",
    upsell: null, metodo: "stripe", total: 2700, itens: [], raw_payload: { mensal: true, moeda_cobranca: "EUR" },
    utm_campaign: null, gateway_session_id: "sub_mock" };
  await notificarTransacao(pedido.id, "pendente", pedido);
  assert.deepEqual(chamadas, ["sendMessage"]);
  const envio = notificarTransacao(pedido.id, "aprovada", pedido);
  await new Promise(resolve => setImmediate(resolve));
  liberar();
  assert.deepEqual(chamadas, ["sendMessage", "sendMessage", "subscriptions"]);
  await envio;
  assert.equal(chamadas.at(-1), "editMessageText");
  assert.equal(textos.length, 3);
  assert.equal(textos[2]?.message_id, 2);
  assert.ok(textos[2]?.text.startsWith(textos[1]!.text));
  assert.match(textos[2]!.text, /Assinaturas ativas/);
});
