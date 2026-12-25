import test from "node:test";
import assert from "node:assert/strict";
import { paisExigeConsentimento, tracePermiteZuptos } from "./zuptos-consent";

test("bloqueia países com consentimento sem uma escolha de cookies", () => {
  for (const pais of ["PT", "ES", "FR", "DE", "IT", "CA"]) {
    assert.equal(paisExigeConsentimento(pais), true, pais);
  }
});

test("permite Brasil e Estados Unidos na rota sem banner", () => {
  assert.equal(paisExigeConsentimento("BR"), false);
  assert.equal(paisExigeConsentimento("US"), false);
});

test("bloqueia país ausente ou desconhecido", () => {
  assert.equal(paisExigeConsentimento(null), true);
  assert.equal(paisExigeConsentimento("XX"), true);
  assert.equal(paisExigeConsentimento("T1"), true);
});

test("aceita apenas a resposta de localização do próprio site", () => {
  assert.equal(tracePermiteZuptos("h=childrenwithlove.org\nloc=BR", "childrenwithlove.org"), true);
  assert.equal(tracePermiteZuptos("h=outro.dominio\nloc=BR", "childrenwithlove.org"), false);
  assert.equal(tracePermiteZuptos("h=childrenwithlove.org\nloc=PT", "childrenwithlove.org"), false);
});
