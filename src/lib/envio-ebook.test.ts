import test from "node:test";
import assert from "node:assert/strict";
import { emailParaEbook, dataEnvioEbook, estadoEnvioEbook, recebeEbook } from "./envio-ebook";

test("só as gorjetas das campanhas recebem o ebook", () => {
  assert.equal(recebeEbook("gorjeta"), true);
  assert.equal(recebeEbook("doacao"), true);
  assert.equal(recebeEbook("21dias"), false);
  assert.equal(recebeEbook("caixinha"), false);
});

test("agenda o envio para dois dias depois do pagamento", () => {
  assert.equal(dataEnvioEbook(new Date("2026-12-11T21:33:48.000Z")).toISOString(), "2026-12-13T21:33:48.000Z");
});

test("só passa a «a enviar» quando os dois dias terminam", () => {
  const enviarEm = new Date("2026-12-13T21:33:48.000Z");
  assert.equal(estadoEnvioEbook("agendado", enviarEm, new Date("2026-12-13T21:33:47.000Z")), "agendado");
  assert.equal(estadoEnvioEbook("agendado", enviarEm, new Date("2026-12-13T21:33:48.000Z")), "a_enviar");
  assert.equal(estadoEnvioEbook("enviado", enviarEm, new Date("2026-12-12T00:00:00.000Z")), "enviado");
});

test("ignora endereços provisórios e normaliza e-mails para o ebook", () => {
  assert.equal(emailParaEbook("  Teste@Example.org  "), "teste@example.org");
  for (const email of [null, undefined, "", "sem-email", "teste@anonimo.INVALID ", "teste@outro.sem-email", "anonimo@gorjeta.sem-email", "teste@DOACAO.sem-email"]) {
    assert.equal(emailParaEbook(email), null);
  }
});
