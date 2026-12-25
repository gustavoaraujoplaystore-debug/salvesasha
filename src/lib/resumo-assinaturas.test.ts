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
    if (url.hostname === "api.frankfurter.dev") return Response.json({base:"BRL",rates:{USD:0.2,EUR:0.16,CAD:0.25}});
    assert.equal(url.searchParams.get("status"), "active");
    if (++chamadas === 1) return Response.json({ data: [a, sub("b", "usd", 700)], has_more: true });
    assert.equal(url.searchParams.get("starting_after"), "b");
    return Response.json({data: [a, sub("c","brl", 550), sub("d","brl", 50000,1,"year"),
      {...a, id:"e", status:"canceled"}, {...a,id:"f",status:"past_due"},sub("g","eur",160),sub("h","cad",250)], has_more:false});
  });
  assert.equal(chamadas,2);
  assert.equal(linhas.length, 2);
  assert.match(linhas[0]!, /Stripe: 6$/);
  assert.match(linhas[1]!, /R\$\s122,17$/);
});

test("dispensa câmbio para reais e preserva contagem sem divulgar total parcial", async () => {
  const brl = sub("a","brl",1234);
  const resumo = await resumoAssinaturas("mock", async () => Response.json({data:[brl],has_more:false}));
  assert.match(resumo[1]!, /R\$\s12,34$/);
  for (const item of [sub("b","usd",1000),sub("b","brl",null)]) {
    const r = await resumoAssinaturas("mock", async input => String(input).includes("stripe.com")
      ? Response.json({data:[brl,item],has_more:false}) : new Response(null,{status:503}));
    assert.match(r[0]!, /Stripe: 2$/);
    assert.match(r[1]!, /indisponível/);
  }
});

test("distingue zero assinaturas de uma falha da Stripe e não publica somas parciais", async () => {
  assert.match((await resumoAssinaturas("mock", async () => Response.json({data:[],has_more:false})))[0]!, /Stripe: 0$/);
  let n=0;
  const falha = await resumoAssinaturas("mock", async () => ++n === 1 ?
    Response.json({ data:[sub("a","brl",1000)],has_more:true }) : new Response(null,{status:429}));
  assert.equal(falha.length,1);
  assert.match(falha[0]!, /indisponível/);
});
