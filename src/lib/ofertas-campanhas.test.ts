import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CRIANCAS,
  VALORES_OFERTA,
  outrasCriancas,
  percentagemMeta,
  valorOferta,
} from "./ofertas-campanhas";

test("a pessoa nunca vê a criança da página em que está", () => {
  assert.deepEqual(outrasCriancas("shamila").map((c) => c.id), ["scarlett", "betty"]);
  assert.deepEqual(outrasCriancas("scarlett").map((c) => c.id), ["betty", "shamila"]);
  assert.deepEqual(outrasCriancas("betty").map((c) => c.id), ["scarlett", "shamila"]);
});

test("os botões do order bump são 20, 30 e 50", () => {
  assert.deepEqual(VALORES_OFERTA, [20, 30, 50]);
});

test("o valor apresentado é cobrado na moeda da pessoa", () => {
  assert.equal(valorOferta(20, "EUR"), 20);
  assert.equal(valorOferta(20, "BRL"), 120);
  assert.equal(valorOferta(20, "USD"), 20);
  assert.equal(valorOferta(20, "CAD"), 20);
});

test("cada criança tem página, foto e necessidade escritas", () => {
  for (const crianca of Object.values(CRIANCAS)) {
    const rotas = { scarlett: "/donate", betty: "/donate2", shamila: "/donate3" };
    assert.equal(crianca.url, "https://childrenwithlove.org" + rotas[crianca.id]);
    assert.ok(crianca.foto.url.length > 0);
    assert.ok(crianca.hero.url.length > 0);
    assert.ok(crianca.necessidade.pt.length > 0);
    assert.ok(crianca.necessidade.en.length > 0);
  }
});

test("a percentagem da meta não passa de 100", () => {
  assert.equal(percentagemMeta(CRIANCAS.betty), 14);
  assert.equal(percentagemMeta(CRIANCAS.scarlett), 51);
  assert.equal(percentagemMeta(CRIANCAS.shamila), 33);
});

test("a chave de cada campanha é a usada nos pedidos", () => {
  assert.equal(CRIANCAS.scarlett.chavePedido, "nepal");
  assert.equal(CRIANCAS.betty.chavePedido, "betty");
  assert.equal(CRIANCAS.shamila.chavePedido, "shamila");
});
