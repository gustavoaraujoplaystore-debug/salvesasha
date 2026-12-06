import assert from "node:assert/strict";
import { test } from "node:test";
import { deveMostrarUpsellNoRegresso, podeMostrarUpsell, TEMPO_UPSELL_INATIVIDADE_MS } from "./gatilhos-upsell";

const estado = { pago: false, mostrado: false, checkoutIniciado: false, decorridoMs: 40_000 };
test("regressar ao checkout sem usar o botão também permite a oferta", () => {
  assert.equal(deveMostrarUpsellNoRegresso(true, false, false), true);
  assert.equal(deveMostrarUpsellNoRegresso(false, true, false), true);
});
test("o regresso não oferece um abandono após aprovação ou sem checkout anterior", () => {
  assert.equal(deveMostrarUpsellNoRegresso(true, true, true), false);
  assert.equal(deveMostrarUpsellNoRegresso(false, false, false), false);
});
test("a oferta de inatividade só aparece aos 40 segundos", () => {
  assert.equal(TEMPO_UPSELL_INATIVIDADE_MS, 40_000);
  assert.equal(podeMostrarUpsell("inatividade", { ...estado, decorridoMs: 39_999 }), false);
  assert.equal(podeMostrarUpsell("inatividade", estado), true);
});
test("iniciar o checkout cancela a oferta de inatividade", () => {
  assert.equal(podeMostrarUpsell("inatividade", { ...estado, checkoutIniciado: true }), false);
});
test("fechar o checkout permite a oferta imediatamente", () => {
  assert.equal(podeMostrarUpsell("abandono", { ...estado, checkoutIniciado: true, decorridoMs: 0 }), true);
});
test("não interrompe pagamentos aprovados nem repete o mesmo gatilho", () => {
  for (const tipo of ["inatividade", "abandono"] as const) {
    assert.equal(podeMostrarUpsell(tipo, { ...estado, pago: true }), false);
    assert.equal(podeMostrarUpsell(tipo, { ...estado, mostrado: true }), false);
  }
});