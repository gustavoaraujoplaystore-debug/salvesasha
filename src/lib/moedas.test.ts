import test from "node:test";
import assert from "node:assert/strict";
import { euroCentavosParaRealCentavos, eurosNaMoedaCampanha, formatarCentavosCampanha } from "./moedas";

test("29,99 euros são cobrados como 179,94 reais", () => {
  assert.equal(euroCentavosParaRealCentavos(2999), 17994);
});

test("Portugal mantém os valores em euros", () => {
  assert.equal(eurosNaMoedaCampanha(29.99, "EUR"), 29.99);
  assert.equal(formatarCentavosCampanha(2999, "EUR").replace(/\u00a0/g, " "), "29,99 €");
});

test("Brasil apresenta e cobra o equivalente em reais", () => {
  assert.equal(eurosNaMoedaCampanha(25, "BRL"), 150);
  assert.equal(formatarCentavosCampanha(17994, "BRL").replace(/\u00a0/g, " "), "R$ 179,94");
});
