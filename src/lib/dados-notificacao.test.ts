import test from 'node:test';
import assert from 'node:assert/strict';
import { codigoPaisNotificacao, dadosNotificacao } from './dados-notificacao';

test('identifica Betty independentemente do nome do anúncio', () => {
  assert.deepEqual(dadosNotificacao({ campanha: 'betty', pais_visitante: 'PT' }, 'dezembro'), {
    campanha: 'Betty', anuncio: 'dezembro', pais: 'PT',
  });
});
test('identifica Scarlett e Shamila também nas ofertas e nos pedidos antigos', () => {
  assert.equal(dadosNotificacao({ campanha: 'nepal-oferta' }, null).campanha, 'Scarlett');
  assert.equal(dadosNotificacao(null, 'doacao-shamila').campanha, 'Shamila');
  assert.equal(dadosNotificacao(null, 'gorjeta-shamila').campanha, 'Shamila');
  assert.equal(dadosNotificacao({ campanha: 'betty' }, 'gorjeta-betty').anuncio, null);
});
test('não apresenta atribuição automática como nome de anúncio', () => {
  assert.equal(dadosNotificacao({ campanha: 'betty' }, 'doacao-betty').anuncio, null);
});
test('não inventa país a partir da moeda ou de dados ausentes', () => {
  assert.equal(dadosNotificacao({ moeda_cobranca: 'EUR' }, null).pais, null);
  assert.equal(codigoPaisNotificacao('XX'), null);
  assert.equal(codigoPaisNotificacao('T1'), null);
  assert.equal(codigoPaisNotificacao('br'), 'BR');
});