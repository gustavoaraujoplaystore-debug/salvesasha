import test from "node:test";
import assert from "node:assert/strict";
import { dadosCartaoReutilizavel } from "./retentativas.utils";

test("só permite cobrança automática com autorização off_session e cartão reutilizável", () => {
  assert.equal(dadosCartaoReutilizavel({ customer: "cus_1", payment_method: "pm_1", setup_future_usage: null }), null);
  assert.deepEqual(
    dadosCartaoReutilizavel({ customer: "cus_1", payment_method: "pm_1", setup_future_usage: "off_session" }),
    { customerId: "cus_1", paymentMethodId: "pm_1" },
  );
  assert.equal(dadosCartaoReutilizavel({ customer: "cus_1", payment_method: null, setup_future_usage: "off_session" }), null);
});
