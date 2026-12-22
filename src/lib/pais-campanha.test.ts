import test from 'node:test';
import assert from 'node:assert/strict';
import { idiomaDoAcesso, idiomaDoIdioma, moedaDoPais, paisDoIdioma, paisDoPedido, resolverPaisCampanha } from './pais-campanha';
import { localizacaoCheckout } from './idioma-checkout';
import { calcularDonativoCampanha, metodosPagamentoCampanha } from './moedas';

test('Espanha é detetada pelo país e cobra em EUR com espanhol e país ES', () => {
  const pais = resolverPaisCampanha('ES', 'US');
  assert.equal(pais, 'ES');
  assert.equal(moedaDoPais(pais), 'EUR');
  assert.deepEqual(localizacaoCheckout('EUR', pais), { pais: 'ES', idioma: 'es' });
});
test('sem país disponível, espanhol usa Espanha sem confundir euros portugueses', () => {
  assert.equal(paisDoIdioma(['es-ES', 'en-US']), 'ES');
  assert.equal(resolverPaisCampanha(undefined, paisDoIdioma(['es-ES'])), 'ES');
  assert.deepEqual(localizacaoCheckout('EUR', 'PT'), { pais: 'PT', idioma: 'pt-PT' });
});
test('Espanha mantém mensalidades por cartão e não disponibiliza Pix', () => {
  assert.deepEqual(metodosPagamentoCampanha(moedaDoPais('ES')), ['card']);
  assert.deepEqual(metodosPagamentoCampanha(moedaDoPais('ES'), true), ['card']);
});
test('Betty acrescenta 8%: 25 euros passam a 27 euros e 50 passam a 54', () => {
  assert.deepEqual(calcularDonativoCampanha(25, true), { taxaCentavos: 200, totalCentavos: 2700 });
  assert.deepEqual(calcularDonativoCampanha(50, true), { taxaCentavos: 400, totalCentavos: 5400 });
});
test('Betty sem cobertura de taxas mantém exatamente o valor escolhido', () => {
  assert.deepEqual(calcularDonativoCampanha(50, false), { taxaCentavos: 400, totalCentavos: 5000 });
});
test('Betty arredonda a taxa de 8% a cêntimos também em valores personalizados', () => {
  assert.deepEqual(calcularDonativoCampanha(12.34, true), { taxaCentavos: 99, totalCentavos: 1333 });
});
test('país conhecido prevalece sobre idioma e os outros quatro países mantêm moedas', () => {
  assert.equal(resolverPaisCampanha('BR', 'ES'), 'BR');
  assert.equal(moedaDoPais('BR'), 'BRL');
  assert.equal(moedaDoPais('US'), 'USD');
  assert.equal(moedaDoPais('CA'), 'CAD');
  assert.equal(moedaDoPais('PT'), 'EUR');
});
test('França é detetada pelo país e cobra em EUR com francês e país FR', () => {
  const pais = resolverPaisCampanha('FR', 'US');
  assert.equal(pais, 'FR');
  assert.equal(moedaDoPais(pais), 'EUR');
  assert.deepEqual(localizacaoCheckout('EUR', pais), { pais: 'FR', idioma: 'fr' });
});
test('sem país disponível, francês usa França, mas francês do Canadá mantém o Canadá', () => {
  assert.equal(paisDoIdioma(['fr-FR', 'en-US']), 'FR');
  assert.equal(paisDoIdioma(['fr-CA']), 'CA');
  assert.deepEqual(localizacaoCheckout('EUR', 'ES'), { pais: 'ES', idioma: 'es' });
  assert.deepEqual(localizacaoCheckout('EUR', 'PT'), { pais: 'PT', idioma: 'pt-PT' });
});
test('França mantém mensalidades por cartão e não disponibiliza Pix', () => {
  assert.deepEqual(metodosPagamentoCampanha(moedaDoPais('FR')), ['card']);
  assert.deepEqual(metodosPagamentoCampanha(moedaDoPais('FR'), true), ['card']);
});
test('Alemanha e Itália são detetadas pelo país e cobram em EUR no seu idioma e país', () => {
  for (const [codigo, idioma] of [['DE', 'de'], ['IT', 'it']] as const) {
    const pais = resolverPaisCampanha(codigo, 'US');
    assert.equal(pais, codigo);
    assert.equal(moedaDoPais(pais), 'EUR');
    assert.deepEqual(localizacaoCheckout('EUR', pais), { pais: codigo, idioma });
    assert.deepEqual(metodosPagamentoCampanha(moedaDoPais(pais)), ['card']);
  }
});
test('sem país disponível, alemão usa Alemanha e italiano usa Itália, sem mudar Portugal', () => {
  assert.equal(paisDoIdioma(['de-AT', 'en-US']), 'DE');
  assert.equal(paisDoIdioma(['it-IT']), 'IT');
  assert.equal(resolverPaisCampanha('AT', paisDoIdioma(['de-AT'])), 'DE');
  assert.deepEqual(localizacaoCheckout('EUR', 'PT'), { pais: 'PT', idioma: 'pt-PT' });
  assert.deepEqual(localizacaoCheckout('USD', 'DE'), { pais: 'US', idioma: 'en' });
});

test('o país do pedido vem da rede e, sem ele, do primeiro idioma do navegador', () => {
  assert.equal(paisDoPedido('FR', 'pt-BR,pt;q=0.9'), 'FR');
  assert.equal(paisDoPedido(undefined, 'de-DE,de;q=0.9,en;q=0.8'), 'DE');
  assert.equal(paisDoPedido('XX', 'pt-BR,pt;q=0.9'), 'BR');
  assert.equal(paisDoPedido(undefined, undefined), 'PT');
});

test('país sem idioma configurado usa inglês mesmo com navegador em português', () => {
  assert.equal(idiomaDoAcesso('JP', 'pt-BR,pt;q=0.9'), 'en');
  assert.equal(idiomaDoAcesso('AR', 'es-AR,es;q=0.9'), 'en');
});

test('países com idioma próprio não são desviados para inglês', () => {
  assert.equal(idiomaDoAcesso('PT', 'en-US'), 'pt-PT');
  assert.equal(idiomaDoAcesso('BR', 'en-US'), 'pt-PT');
  assert.equal(idiomaDoAcesso('IT', 'en-US'), 'it');
  assert.equal(idiomaDoAcesso('CA', 'fr-CA'), 'en');
});

test('sem país, idioma desconhecido do navegador também usa inglês', () => {
  assert.equal(idiomaDoAcesso(undefined, 'nl-NL,nl;q=0.9'), 'en');
  assert.equal(idiomaDoIdioma(['nl-NL']), 'en');
  assert.equal(idiomaDoAcesso(undefined, undefined), 'en');
});

test('inglês automático preserva a moeda que já seria escolhida', () => {
  const pais = paisDoPedido('JP', 'pt-BR,pt;q=0.9');
  assert.equal(idiomaDoAcesso('JP', 'pt-BR,pt;q=0.9'), 'en');
  assert.equal(pais, 'BR');
  assert.equal(moedaDoPais(pais), 'BRL');
});
