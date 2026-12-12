import test from "node:test";
import assert from "node:assert/strict";
import { dadosCartaoReutilizavel, valoresRetentativa } from "./retentativas.utils";

test("só permite cobrança automática com autorização off_session e cartão reutilizável", () => {
  assert.equal(dadosCartaoReutilizavel({ customer: "cus_1", payment_method: "pm_1", setup_future_usage: null }), null);
  assert.deepEqual(
    dadosCartaoReutilizavel({ customer: "cus_1", payment_method: "pm_1", setup_future_usage: "off_session" }),
    { customerId: "cus_1", paymentMethodId: "pm_1" },
  );
  assert.equal(dadosCartaoReutilizavel({ customer: "cus_1", payment_method: null, setup_future_usage: "off_session" }), null);
});

test("nova tentativa de 29,99 euros mantém 29,99 euros", () => {
  const valores = valoresRetentativa({ produto: "gorjeta", total: 2999, itens: ["eur"], raw_payload: { moeda_cobranca: "EUR" } });
  assert.equal(valores.moedaCobranca, "EUR");
  assert.equal(valores.totalCobrancaCentavos, 2999);
});

test("pedido antigo de 29,99 euros cobrado em reais converte para 179,94 reais", () => {
  const valores = valoresRetentativa({ produto: "doacao", total: 2999, itens: ["eur"], raw_payload: null });
  assert.equal(valores.moedaCobranca, "BRL");
  assert.equal(valores.totalCobrancaCentavos, 17994);
});
