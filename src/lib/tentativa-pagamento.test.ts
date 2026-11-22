import test from "node:test";
import assert from "node:assert/strict";
import { manterChaveDaTentativa } from "./tentativa-pagamento";

test("repetir a mesma compra de R$ 19,90 mantém a chave da tentativa", () => {
  const assinatura = JSON.stringify({ email: "pessoa@example.com", itens: ["21dias"], total: 1990 });
  const primeira = manterChaveDaTentativa(null, assinatura, "11111111-1111-4111-8111-111111111111");
  const repetida = manterChaveDaTentativa(primeira, assinatura, "22222222-2222-4222-8222-222222222222");
  assert.equal(repetida.chave, "11111111-1111-4111-8111-111111111111");
});

test("mudar o total de R$ 19,90 para R$ 31,80 exige uma nova tentativa", () => {
  const primeira = manterChaveDaTentativa(
    null,
    JSON.stringify({ itens: ["21dias"], total: 1990 }),
    "11111111-1111-4111-8111-111111111111",
  );
  const alterada = manterChaveDaTentativa(
    primeira,
    JSON.stringify({ itens: ["21dias", "caixinha"], total: 3180 }),
    "22222222-2222-4222-8222-222222222222",
  );
  assert.equal(alterada.chave, "22222222-2222-4222-8222-222222222222");
});
