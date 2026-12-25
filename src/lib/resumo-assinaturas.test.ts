import { test } from "node:test";
import assert from "node:assert/strict";
import { resumoAssinaturas } from "./resumo-assinaturas.server";

function sub(id: string, currency: string, unit_amount: number | null, quantity = 1, interval = "month") {
  return { id, status: "active", items: { data: [{ quantity, price: { currency, unit_amount, recurring: { interval, interval_count: 1 } } }] } };
}

test("soma todas as páginas por moeda e período sem duplicar assinaturas", async () => {
  const a = sub("a", "brl", 1000, 2);
  let chamadas = 0;
  const linhas = await resumoAssinaturas("mock", async (input) => {
    const url = new URL(String(input));
    assert.equal(url.searchParams.get("status"), "active");
    if (++chamadas === 1) return Response.json({ data: [a, sub("b", "usd", 700)], has_more: true });
    assert.equal(url.searchParams.get("starting_after"), "b");
    return Response.json({data: [a, sub("c","brl", 550), sub("d","brl", 50000,1,"year"),
      {...a, id:"e", status:"canceled"}, {...a,id:"f",status:"past_due"},sub("g","eur",null)], has_more:false});
  });
  assert.equal(chamadas,2);
  assert.match(linhas[0]!, /Stripe: 5$/);
  assert.match(linhas.join(" "), /BRL\s25,50 \/ mês/);
  assert.match(linhas.join(" "), /USD\s7,00 \/ mês/);
  assert.match(linhas.join(" "), /BRL\s500,00 \/ ano/);
  assert.match(linhas.at(-1)!, /Fora da soma.*1$/);
});

test("distingue zero assinaturas de uma falha da Stripe e não publica somas parciais", async () => {
  assert.match((await resumoAssinaturas("mock", async () => Response.json({data:[],has_more:false})))[0]!, /Stripe: 0$/);
  let n=0;
  const falha = await resumoAssinaturas("mock", async () => ++n === 1 ?
    Response.json({ data:[sub("a","brl",1000)],has_more:true }) : new Response(null,{status:429}));
  assert.equal(falha.length,1);
  assert.match(falha[0]!, /indisponível/);
});
