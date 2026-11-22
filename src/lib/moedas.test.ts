import test from "node:test";
import assert from "node:assert/strict";
import { euroCentavosParaRealCentavos } from "./moedas";

test("29,99 euros são cobrados como 179,94 reais", () => {
  assert.equal(euroCentavosParaRealCentavos(2999), 17994);
});
