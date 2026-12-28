import test from "node:test";
import assert from "node:assert/strict";
import { PIXEL_DOACAO, PIXEL_SHAMILA, moedaDoEvento, paginaDaCampanha, pixelDaCampanha, pixelDaPagina } from "./pixels";
import { campanhaDoPedido } from "./tracking.server";

test("a página da Shamila usa sempre o pixel próprio", () => {
  assert.equal(pixelDaPagina("/donate3", "999"), PIXEL_SHAMILA);
});

test("Scarlett e Betty usam o pixel das doações", () => {
  assert.equal(pixelDaPagina("/donate", "999"), PIXEL_DOACAO);
  assert.equal(pixelDaPagina("/donate2", "999"), PIXEL_DOACAO);
});

test("fora das páginas de donativo usa o pixel principal", () => {
  assert.equal(pixelDaPagina("/", "999"), "999");
  assert.equal(pixelDaPagina("/checkout", "999"), "999");
  assert.equal(pixelDaPagina("/checkout", null), null);
});

test("a campanha do pedido é lida do payload guardado", () => {
  assert.equal(campanhaDoPedido({ raw_payload: { campanha: "shamila" } } as never), "shamila");
  assert.equal(campanhaDoPedido({ raw_payload: null } as never), "");
  assert.equal(campanhaDoPedido({} as never), "");
});

test("a compra vai para o mesmo pixel que a página da campanha abriu", () => {
  assert.equal(pixelDaCampanha("betty"), pixelDaPagina("/donate2", "999"));
  assert.equal(pixelDaCampanha("betty-oferta-upsell"), pixelDaPagina("/donate2", "999"));
  assert.equal(pixelDaCampanha("nepal"), pixelDaPagina("/donate", "999"));
  assert.equal(pixelDaCampanha("shamila-oferta-order-bump"), pixelDaPagina("/donate3", "999"));
  assert.equal(pixelDaCampanha(null), PIXEL_DOACAO);
});

test("a página de origem ignora o sufixo da oferta", () => {
  assert.equal(paginaDaCampanha("shamila-oferta-upsell"), "/donate3");
  assert.equal(paginaDaCampanha("betty"), "/betty");
  assert.equal(pixelDaPagina("/betty", "999"), PIXEL_DOACAO);
  assert.equal(paginaDaCampanha("nepal"), "/donate");
});

test("a moeda do evento é a moeda cobrada, incluindo dólar canadiano", () => {
  assert.equal(moedaDoEvento(true, ["cad"]), "CAD");
  assert.equal(moedaDoEvento(true, ["eur"], "USD"), "USD");
  assert.equal(moedaDoEvento(true, [], undefined), "BRL");
  assert.equal(moedaDoEvento(false, ["eur"], "EUR"), "BRL");
});

test("Ayla usa o pixel de campanhas e volta à sua própria página", () => {
  assert.equal(pixelDaPagina("/ayla"), PIXEL_DOACAO);
  assert.equal(pixelDaCampanha("ayla"), PIXEL_DOACAO);
  assert.equal(paginaDaCampanha("ayla"), "/ayla");
});
