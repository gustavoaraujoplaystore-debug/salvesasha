import test from 'node:test';
import assert from 'node:assert/strict';
import { codigoPaisNotificacao, dadosNotificacao, ofertaNotificacao, tipoOfertaDaCampanha, recusaNotificacao, assinaturaNotificacao } from './dados-notificacao';

test('a recusa usa o motivo específico do banco antes do código genérico', () => {
  assert.deepEqual(recusaNotificacao({ ultimo_erro: { codigo: 'card_declined', decline_code: 'insufficient_funds' } }), {
    codigo: 'insufficient_funds', motivo: 'Saldo insuficiente.',
  });
});

test('recusas antigas usam o código guardado sem depender de novos campos', () => {
  assert.equal(recusaNotificacao({ ultimo_erro: { codigo: 'expired_card' } }).motivo, 'Cartão expirado.');
  assert.equal(recusaNotificacao({ ultimo_erro: { codigo: 'currency_not_supported' } }).motivo, 'O cartão não suporta esta moeda.');
});

test('não inventa motivos para recusas genéricas ou desconhecidas', () => {
  assert.equal(recusaNotificacao({ ultimo_erro: { decline_code: 'do_not_honor' } }).motivo, 'O banco recusou o pagamento sem informar um motivo específico.');
  assert.equal(recusaNotificacao({ ultimo_erro: { codigo: 'invoice_payment_failed' } }).motivo, 'O motivo específico não foi informado pela Stripe.');
  assert.equal(recusaNotificacao(null).codigo, null);
});

test('não envia mensagens brutas nem dados do cartão como motivo ou código', () => {
  const recusa = recusaNotificacao({ ultimo_erro: { codigo: '<b>4242424242424242</b>', mensagem: 'cartão 4242424242424242' } });
  assert.deepEqual(recusa, { codigo: null, motivo: 'O motivo específico não foi informado pela Stripe.' });
});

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

test('o aviso identifica a assinatura mensal pelo tipo guardado no pedido', () => {
  assert.deepEqual(assinaturaNotificacao({ mensal: true }), { mensal: true, renovacao: false });
});
test('a renovação aparece separada da primeira cobrança da assinatura', () => {
  assert.deepEqual(assinaturaNotificacao({ mensal: true, renovacao: true }), { mensal: true, renovacao: true });
});
test('pagamentos únicos e ofertas não recebem a indicação de assinatura', () => {
  assert.equal(assinaturaNotificacao({ mensal: false, oferta_tipo: 'upsell' }, 'pi_123'), null);
  assert.equal(assinaturaNotificacao(null), null);
  assert.equal(assinaturaNotificacao({ mensal: 'true', renovacao: 'true' }), null);
});
test('assinaturas antigas sem frequência guardada não são classificadas como mensais', () => {
  assert.deepEqual(assinaturaNotificacao(null, 'sub_123'), { mensal: false, renovacao: false });
  assert.equal(assinaturaNotificacao(null, 'cs_123'), null);
});

test("upsell mensal e adicional avulso ficam separados em todas as campanhas com ofertas", () => {
  for (const origem of ["nepal", "scarlett", "betty", "shamila"]) {
    const campanha = origem + "-oferta-upsell";
    const mensal = tipoOfertaDaCampanha(campanha) === "upsell";
    assert.equal(mensal, true);
    assert.deepEqual(assinaturaNotificacao({ campanha, mensal }), { mensal: true, renovacao: false });
    assert.equal(tipoOfertaDaCampanha(origem + "-oferta-order-bump"), "order_bump");
    assert.equal(tipoOfertaDaCampanha(origem), null);
  }
});

test('mantém origem e os três destinatários em cada oferta, inclusive Ayla', () => {
  const nomes = { nepal: "Scarlett", betty: "Betty", shamila: "Shamila", ayla: "Ayla" };
  for (const [id, nome] of Object.entries(nomes)) {
    const outras = Object.entries(nomes).filter(([chave]) => chave !== id);
    const raw = { campanha: id + "-oferta-order-bump", oferta_para: outras.map(([chave]) => chave).join("+") };
    assert.deepEqual(ofertaNotificacao(raw).destinatarios, outras.map(([, n]) => n));
    assert.equal(dadosNotificacao(raw, null).campanha, nome);
    for (const [destino, beneficiaria] of outras) {
      const mensal = { campanha: id + "-oferta-upsell", oferta_para: destino };
      assert.equal(dadosNotificacao(mensal, null).campanha, nome);
      assert.deepEqual(ofertaNotificacao(mensal).destinatarios, [beneficiaria]);
    }
  }
});
