import assert from "node:assert/strict";
import { test } from "node:test";
import { deveMostrarUpsellNoRegresso, podeMostrarUpsell, TEMPO_UPSELL_INATIVIDADE_MS } from "./gatilhos-upsell";

const estado = { pago: false, mostrado: false, checkoutIniciado: false, decorridoMs: 40_000 };
test("regresso após saída real permite a oferta sem usar o botão", () => {
  assert.equal(deveMostrarUpsellNoRegresso(true, false, false), true);
});
test("focar a página após escrever nos campos Stripe não é abandono", () => {
  assert.equal(deveMostrarUpsellNoRegresso(false, false, false), false);
});
test("o regresso após aprovação nunca oferece abandono", () => {
  assert.equal(deveMostrarUpsellNoRegresso(true, true, false), false);
  assert.equal(deveMostrarUpsellNoRegresso(false, true, false), false);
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
test("voltar com o pagamento aberto nunca mostra a oferta por cima", () => {
  assert.equal(deveMostrarUpsellNoRegresso(true, false, true), false);
});
