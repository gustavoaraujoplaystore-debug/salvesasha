import test from "node:test";
import assert from "node:assert/strict";
import { VALORES_SUGERIDOS_BETTY, calcularDonativoShamila, euroCentavosParaRealCentavos, eurosNaMoedaCampanha, formatarCentavosCampanha, interpretarValorMonetario, metodosPagamentoCampanha, valorSugeridoNaMoedaCampanha } from "./moedas";

test("o primeiro donativo sugerido da Betty é 25 euros, sem valores repetidos", () => {
  assert.equal(valorSugeridoNaMoedaCampanha(VALORES_SUGERIDOS_BETTY[0], "EUR"), 25);
  assert.equal(new Set(VALORES_SUGERIDOS_BETTY).size, VALORES_SUGERIDOS_BETTY.length);
});

test("a Betty mantém quatro sugestões de donativo", () => {
  assert.deepEqual(VALORES_SUGERIDOS_BETTY, [25, 30, 50, 100]);
});

test("Shamila adiciona automaticamente 8% ao valor escolhido na moeda local", () => {
  assert.deepEqual(calcularDonativoShamila(30, true), { taxaCentavos: 240, totalCentavos: 3240 });
  assert.deepEqual(calcularDonativoShamila(50, true), { taxaCentavos: 400, totalCentavos: 5400 });
  assert.deepEqual(calcularDonativoShamila(180, true), { taxaCentavos: 1440, totalCentavos: 19440 });
  assert.deepEqual(calcularDonativoShamila(12.34, true), { taxaCentavos: 99, totalCentavos: 1333 });
});

test("desmarcar a taxa da Shamila cobra somente o donativo", () => {
  assert.deepEqual(calcularDonativoShamila(50, false), { taxaCentavos: 400, totalCentavos: 5000 });
});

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

test("valor personalizado aceita separador decimal e de milhar", () => {
  assert.equal(interpretarValorMonetario("29,99"), 29.99);
  assert.equal(interpretarValorMonetario("1.234,56"), 1234.56);
  assert.equal(interpretarValorMonetario("1,234.56"), 1234.56);
  assert.equal(interpretarValorMonetario("1.234"), 1234);
  assert.ok(Number.isNaN(interpretarValorMonetario("12,34,56")));
});

import { idiomaDaMoeda } from "./moedas";
test("25 € aparecem como 28,75 USD", () => assert.equal(eurosNaMoedaCampanha(25, "USD").toFixed(2), "28.75"));
test("25 € aparecem como 40 CAD", () => assert.equal(eurosNaMoedaCampanha(25, "CAD").toFixed(2), "40.00"));
test("sugestões mantêm números redondos em USD e CAD", () => {
  assert.equal(valorSugeridoNaMoedaCampanha(15, "USD"), 15);
  assert.equal(valorSugeridoNaMoedaCampanha(25, "USD"), 25);
  assert.equal(valorSugeridoNaMoedaCampanha(50, "CAD"), 50);
  assert.equal(valorSugeridoNaMoedaCampanha(100, "CAD"), 100);
});
test("sugestões em EUR e BRL preservam as regras anteriores", () => {
  assert.equal(valorSugeridoNaMoedaCampanha(25, "EUR"), 25);
  assert.equal(valorSugeridoNaMoedaCampanha(25, "BRL"), 150);
});
test("USD e CAD usam inglês", () => {
  assert.equal(idiomaDaMoeda("USD"), "en");
  assert.equal(idiomaDaMoeda("CAD"), "en");
  assert.equal(idiomaDaMoeda("EUR"), "pt-PT");
});

test("Pix só é disponibilizado em donativos únicos no Brasil", () => {
  assert.deepEqual(metodosPagamentoCampanha("BRL"), ["card", "pix"]);
  assert.deepEqual(metodosPagamentoCampanha("BRL", true), ["card"]);
  assert.deepEqual(metodosPagamentoCampanha("EUR"), ["card"]);
  assert.deepEqual(metodosPagamentoCampanha("USD"), ["card"]);
  assert.deepEqual(metodosPagamentoCampanha("CAD"), ["card"]);
});
