import test from 'node:test';
import assert from 'node:assert/strict';
import { localizacaoCheckout, moedaDoIdioma, usaEntradaDiscreta } from './idioma-checkout';

test('Portugal usa português e país PT no checkout', () => {
  assert.deepEqual(localizacaoCheckout('EUR'), { pais: 'PT', idioma: 'pt-PT' });
  assert.equal(moedaDoIdioma(['pt-PT']), 'EUR');
});
test('Brasil usa português brasileiro e país BR no checkout', () => {
  assert.deepEqual(localizacaoCheckout('BRL'), { pais: 'BR', idioma: 'pt' });
  assert.equal(moedaDoIdioma(['pt-BR', 'en-US']), 'BRL');
});
test('Estados Unidos usam inglês e país US no checkout', () => {
  assert.deepEqual(localizacaoCheckout('USD'), { pais: 'US', idioma: 'en' });
  assert.equal(moedaDoIdioma(['en-US']), 'USD');
});
test('Canadá usa inglês mas país CA, nunca US', () => {
  assert.deepEqual(localizacaoCheckout('CAD'), { pais: 'CA', idioma: 'en' });
  assert.equal(moedaDoIdioma(['en-CA']), 'CAD');
});
test('inglês automático não muda o país nem a moeda apresentados no checkout', () => {
  assert.deepEqual(localizacaoCheckout('BRL', 'BR', 'en'), { pais: 'BR', idioma: 'en' });
  assert.deepEqual(localizacaoCheckout('EUR', 'PT', 'en'), { pais: 'PT', idioma: 'en' });
});

test('a prévia aparece apenas nas campanhas e no fluxo de pagamento', () => {
  for (const path of ['/donate', '/donate2', '/donate3', '/betty', '/ayla', '/checkout', '/retentar', '/obrigado', '/upsell-1', '/upsell-2']) {
    assert.equal(usaEntradaDiscreta(path), true);
    assert.equal(usaEntradaDiscreta(path + '/'), true);
  }
  for (const path of ['/', '/entrar', '/privacidade', '/ayla/outra']) {
    assert.equal(usaEntradaDiscreta(path), false);
  }
});
