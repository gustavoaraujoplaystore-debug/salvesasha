import test from "node:test";
import assert from "node:assert/strict";
import { PIXEL_DOACAO, PIXEL_SHAMILA, pixelDaPagina } from "./pixels";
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
