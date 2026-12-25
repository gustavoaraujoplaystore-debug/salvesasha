import {test} from "node:test";
import assert from "node:assert/strict";
import type Stripe from "stripe";
import {tituloCancelamento} from "./cancelamento.server";

function updated(object: object, previous_attributes: object) {
  return tituloCancelamento({type:"customer.subscription.updated",data:{object,previous_attributes}} as Stripe.Event);
}
test("avisa ao agendar e ao encerrar a assinatura", () => {
  assert.match(updated({cancel_at_period_end:true},{cancel_at_period_end:false})!,/fim do período/);
  assert.match(updated({cancel_at:Date.UTC(2027,0,10,12)/1000},{cancel_at:null})!,/10\/01\/2027/);
  assert.match(tituloCancelamento({type:"customer.subscription.deleted"} as Stripe.Event)!,/encerrada/);
});
test("renovação, reversão e atualização comum não disparam novo aviso", () => {
  assert.equal(updated({cancel_at_period_end:true},{description:"old"}),null);
  assert.equal(updated({cancel_at_period_end:false,cancel_at:null},{cancel_at_period_end:true,cancel_at:123}),null);
  assert.equal(updated({status:"canceled",cancel_at:123},{cancel_at:null}),null);
  assert.equal(tituloCancelamento({type:"invoice.paid"} as Stripe.Event),null);
});
