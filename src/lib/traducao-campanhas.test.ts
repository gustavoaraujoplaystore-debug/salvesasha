import test from 'node:test';
import assert from 'node:assert/strict';
import { CLAVES_ESPANOL, PATRONES_ESPANOL } from './espanol-campanas';
import { CLES_FRANCAIS, MODELES_FRANCAIS } from './francais-campagnes';
import { traduzirCampanha } from './traducao-campanhas';

test('o francês cobre todos os textos e padrões que o espanhol cobre', () => {
  const frances = new Set(CLES_FRANCAIS);
  // A chave espanhola de "euros" contém um carácter invisível e nunca é usada.
  assert.deepEqual(CLAVES_ESPANOL.filter(c => !frances.has(c) && !c.includes('\u200b')), []);
  assert.deepEqual(PATRONES_ESPANOL.filter(p => !MODELES_FRANCAIS.includes(p)), []);
});
test('francês traduz textos fixos e textos com valores sem alterar o valor', () => {
  assert.equal(traduzirCampanha('fr', 'Donate'), 'Faire un don');
  assert.equal(traduzirCampanha('fr', 'Add 2,00 € to cover the fee'), 'Ajouter 2,00 € pour couvrir les frais');
  assert.equal(traduzirCampanha('fr', 'Pay 27,00 €'), 'Payer 27,00 €');
});
test('os outros idiomas mantêm o texto recebido', () => {
  assert.equal(traduzirCampanha('en', 'Donate'), 'Donate');
  assert.equal(traduzirCampanha('pt-PT', 'Doar'), 'Doar');
  assert.equal(traduzirCampanha('es', 'Donate'), 'Donar');
});
import { SCHLUESSEL_DEUTSCH, MUSTER_DEUTSCH } from './deutsch-kampagnen';
import { CHIAVI_ITALIANO, MODELLI_ITALIANO } from './italiano-campagne';

for (const [nome, chaves, padroes] of [['alemão', SCHLUESSEL_DEUTSCH, MUSTER_DEUTSCH], ['italiano', CHIAVI_ITALIANO, MODELLI_ITALIANO]] as const) {
  test(`o ${nome} cobre todos os textos e padrões que o francês cobre, na mesma ordem de padrões`, () => {
    const cobertas = new Set(chaves);
    assert.deepEqual(CLES_FRANCAIS.filter(c => !cobertas.has(c)), []);
    assert.deepEqual(padroes, MODELES_FRANCAIS);
  });
}
test('alemão e italiano traduzem textos fixos e textos com valores sem alterar o valor', () => {
  assert.equal(traduzirCampanha('de', 'Donate'), 'Spenden');
  assert.equal(traduzirCampanha('de', 'Add 2,00 € to cover the fee'), '2,00 € hinzufügen, um die Gebühr zu decken');
  assert.equal(traduzirCampanha('de', 'Pay 27,00 €'), '27,00 € bezahlen');
  assert.equal(traduzirCampanha('it', 'Donate'), 'Dona');
  assert.equal(traduzirCampanha('it', 'Add 2,00 € to cover the fee'), 'Aggiungi 2,00 € per coprire la commissione');
  assert.equal(traduzirCampanha('it', 'Pay 27,00 €'), 'Paga 27,00 €');
});
