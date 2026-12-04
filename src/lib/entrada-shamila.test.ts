import test from "node:test";
import assert from "node:assert/strict";
import { agendarEntradaShamila, TEMPO_LEMBRETE_SHAMILA_MS } from "./entrada-shamila";

test("o lembrete de navegação da Shamila espera 10 segundos", () => {
  assert.equal(TEMPO_LEMBRETE_SHAMILA_MS, 10_000);
});

test("a entrada da Shamila aguarda 2 milissegundos antes de trocar a página principal", () => {
  let campanhaVisivel = false;
  let concluir: (() => void) | undefined;
  agendarEntradaShamila(() => { campanhaVisivel = true; }, (callback, demora) => {
    assert.equal(demora, 2);
    concluir = callback;
    return setTimeout(() => {}, 0);
  });
  assert.equal(campanhaVisivel, false);
  assert.ok(concluir);
  concluir();
  assert.equal(campanhaVisivel, true);
});