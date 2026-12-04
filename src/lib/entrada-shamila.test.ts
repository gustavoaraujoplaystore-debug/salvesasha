import test from "node:test";
import assert from "node:assert/strict";
import { TEMPO_LEMBRETE_SHAMILA_MS } from "./entrada-shamila";

test("o lembrete de navegação da Shamila espera 10 segundos", () => {
  assert.equal(TEMPO_LEMBRETE_SHAMILA_MS, 10_000);
});
