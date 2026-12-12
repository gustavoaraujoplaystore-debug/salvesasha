import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { campanhaDoUtm, ehEmailDeReserva, ehGorjeta, nomeProduto, utmDaCampanha } from "./produto-gorjeta";

test("a regra dos pedidos aceita gorjeta sem bloquear os produtos anteriores", () => {
  const sql = readFileSync(new URL("../../drizzle/migrations/0004_permitir_gorjeta_em_pedidos.sql", import.meta.url), "utf8");
  const valores = sql.match(/ARRAY\[([^\]]+)\]/)?.[1];
  assert.ok(valores, "a regra deve declarar os produtos permitidos");
  const produtos = [...valores.matchAll(/'([^']+)'/g)].map((valor) => valor[1]);
  assert.deepEqual(produtos, ["21dias", "oracao30", "bonus7", "diario", "doacao", "gorjeta"]);
});

test("registos antigos e novos contam como gorjeta", () => {
  assert.equal(ehGorjeta("gorjeta"), true);
  assert.equal(ehGorjeta("doacao"), true);
  assert.equal(ehGorjeta("21dias"), false);
});

test("o nome gravado ou mostrado é sempre gorjeta", () => {
  assert.equal(nomeProduto("doacao"), "gorjeta");
  assert.equal(nomeProduto("gorjeta"), "gorjeta");
  assert.equal(nomeProduto("diario"), "diario");
});

test("campanha por omissão usa gorjeta e lê o formato antigo", () => {
  assert.equal(utmDaCampanha("betty"), "gorjeta-betty");
  assert.equal(campanhaDoUtm("gorjeta-betty"), "betty");
  assert.equal(campanhaDoUtm("doacao-shamila-oferta"), "shamila-oferta");
  assert.equal(campanhaDoUtm("120252244473750026"), null);
});

test("reconhece o endereço de reserva antigo e novo", () => {
  assert.equal(ehEmailDeReserva("anonimo-1@gorjeta.sem-email"), true);
  assert.equal(ehEmailDeReserva("anonimo-1@doacao.sem-email"), true);
  assert.equal(ehEmailDeReserva("maria@example.com"), false);
});
