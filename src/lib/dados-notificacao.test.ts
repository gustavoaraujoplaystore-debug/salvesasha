import test from 'node:test';
import assert from 'node:assert/strict';
import { codigoPaisNotificacao, dadosNotificacao, ofertaNotificacao, tipoOfertaDaCampanha } from './dados-notificacao';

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

test('identifica order bump e os dois beneficiários sem alterar a campanha de origem', () => {
  const raw = { campanha: 'shamila-oferta-order-bump', oferta_para: 'nepal+betty' };
  assert.equal(tipoOfertaDaCampanha(raw.campanha), 'order_bump');
  assert.deepEqual(ofertaNotificacao(raw), { tipo: 'order_bump', adicional: true, destinatarios: ['Scarlett', 'Betty'] });
  assert.equal(dadosNotificacao(raw, null).campanha, 'Shamila');
});

test('identifica upsell de todas as campanhas e o beneficiário', () => {
  for (const campanha of ['nepal', 'betty', 'shamila']) {
    const raw = { campanha: `${campanha}-oferta-upsell`, oferta_para: 'scarlett' };
    assert.equal(tipoOfertaDaCampanha(raw.campanha), 'upsell');
    assert.deepEqual(ofertaNotificacao(raw), { tipo: 'upsell', adicional: true, destinatarios: ['Scarlett'] });
  }
});

test('mantém classificação guardada mesmo sem sufixo no nome da campanha', () => {
  assert.equal(ofertaNotificacao({ campanha: 'betty', oferta_tipo: 'order_bump' }).tipo, 'order_bump');
  assert.equal(ofertaNotificacao({ campanha: 'betty', oferta_tipo: 'upsell' }).tipo, 'upsell');
});

test('não classifica pagamentos principais nem inventa o tipo de ofertas antigas', () => {
  assert.deepEqual(ofertaNotificacao({ campanha: 'betty' }), { tipo: null, adicional: false, destinatarios: [] });
  assert.deepEqual(ofertaNotificacao({ campanha: 'nepal-oferta', oferta_para: 'betty' }), { tipo: null, adicional: true, destinatarios: ['Betty'] });
  assert.equal(ofertaNotificacao({ oferta_tipo: 'invalido' }).tipo, null);
  assert.equal(ofertaNotificacao(null).adicional, false);
});