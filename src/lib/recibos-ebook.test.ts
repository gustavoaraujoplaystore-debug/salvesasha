import { test } from "node:test";
import assert from "node:assert/strict";
import type Stripe from "stripe";
import { emailReciboStripe } from "./recibos-ebook.server";

const pedido = { id: "123", produto: "gorjeta", status: "paid", provider_payment_id: "pi_test" };
const metadata = { pedido_id: "123" };
const email = "recibo@example.invalid";
function mock(pi: object, sub: object = {}) {
  return {
    paymentIntents: { retrieve: async () => pi },
    subscriptions: { retrieve: async () => sub },
  } as unknown as Stripe;
}

test("só usa o recibo do pagamento aprovado e vinculado ao pedido", async () => {
  const pi = { id: "pi_test", status: "succeeded", receipt_email: email, metadata };
  assert.equal(await emailReciboStripe(mock(pi), pedido), email);
  assert.equal(await emailReciboStripe(mock(pi), { ...pedido, status: "pending" }), null);
  assert.equal(await emailReciboStripe(mock({ ...pi, metadata: {} }), pedido), null);
  assert.equal(await emailReciboStripe(mock({ ...pi, status: "canceled" }), pedido), null);
  assert.equal(await emailReciboStripe(mock({ ...pi, receipt_email: null, billing_details: { email } }), pedido), null);
  const charge = { paid: true, payment_intent: pi.id, receipt_email: email };
  assert.equal(await emailReciboStripe(mock({ ...pi, receipt_email: null, latest_charge: charge }), pedido), email);
});

test("só usa o e-mail da fatura inicial da própria assinatura paga", async () => {
  const mensal = { ...pedido, provider_payment_id: "sub_test" };
  const invoice = { status: "paid", billing_reason: "subscription_create", amount_paid: 1200, customer_email: email };
  const sub = { id: "sub_test", metadata, latest_invoice: invoice };
  assert.equal(await emailReciboStripe(mock({}, sub), mensal), email);
  assert.equal(await emailReciboStripe(mock({}, { ...sub, metadata: {} }), mensal), null);
  for (const delta of [{ billing_reason: "subscription_cycle" }, { amount_paid: 0 }, { status: "open" }, { customer_email: null }]) {
    assert.equal(await emailReciboStripe(mock({}, { ...sub, latest_invoice: { ...invoice, ...delta } }), mensal), null);
  }
});
