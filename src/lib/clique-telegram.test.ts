import { test } from "node:test";
import assert from "node:assert/strict";
import { avisarClique } from "./clique-telegram.server";

test("clique avisa sem pedido, consulta ao banco ou Stripe e filtra repetições", async (t) => {
  const anterior = process.env;
  process.env = { TELEGRAM_BOT_TOKEN: "1:fake", TELEGRAM_CHAT_ID: "1" };
  t.after(() => { process.env = anterior; });
  const textos: string[] = [];
  const api: typeof fetch = async (url, opcoes) => {
    assert.match(String(url), /telegram.org.*sendMessage$/);
    textos.push(JSON.parse(String(opcoes?.body)).text);
    return Response.json({ ok: true, result: { message_id: 1 } });
  };
  for (const campanha of ["nepal", "ayla", "betty", "shamila", "betty-oferta-upsell"]) {
    const clique = { campanha, mensal: true, moeda: "EUR", valorCentavos: 2700, pais: "BR", chaveIdempotencia: campanha };
    await avisarClique(clique, campanha, api);
    await avisarClique(clique, campanha, api);
  }
  assert.equal(textos.length, 5);
  for (const texto of textos) {
    assert.match(texto, /Checkout iniciado/);
    assert.match(texto, /pagamento não confirmado/);
    assert.match(texto, /27,00/);
    assert.doesNotMatch(texto, /APROVADA/);
  }
});
