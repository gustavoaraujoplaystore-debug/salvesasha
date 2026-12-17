import assert from "node:assert/strict";
import { test } from "node:test";
import { emailParaRecibo, estadoEmailPagamento } from "./email-pagamento";

test("pagamento sem e-mail não é bloqueado", () => {
  assert.equal(estadoEmailPagamento(""), "vazio");
  assert.equal(estadoEmailPagamento("   "), "vazio");
  assert.equal(emailParaRecibo(""), null);
});
test("e-mail válido segue para o recibo em minúsculas", () => {
  assert.equal(estadoEmailPagamento(" Maria@Exemplo.it "), "valido");
  assert.equal(emailParaRecibo(" Maria@Exemplo.it "), "maria@exemplo.it");
});
test("e-mail começado e inválido continua a ser assinalado", () => {
  assert.equal(estadoEmailPagamento("maria@"), "invalido");
  assert.equal(emailParaRecibo("maria@"), null);
});
