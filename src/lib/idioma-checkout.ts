import type { MoedaCampanha } from './moedas';

export function localizacaoCheckout(moeda: MoedaCampanha) {
  const pais = { EUR: 'PT', BRL: 'BR', USD: 'US', CAD: 'CA' } as const;
  const idioma = { EUR: 'pt-PT', BRL: 'pt', USD: 'en', CAD: 'en' } as const;
  return { pais: pais[moeda], idioma: idioma[moeda] };
}

export function moedaDoIdioma(idiomas: readonly string[]): MoedaCampanha {
  const principal = (idiomas[0] ?? '').toLowerCase();
  if (principal.startsWith('pt-br')) return 'BRL';
  if (principal.startsWith('en-ca')) return 'CAD';
  if (principal.startsWith('en')) return 'USD';
  return 'EUR';
}

export const PAGINAS_ENTRADA_DISCRETA = ['/donate', '/donate2', '/donate3', '/checkout', '/upsell-1', '/upsell-2', '/retentar', '/obrigado'] as const;
export function usaEntradaDiscreta(path: string) {
  return PAGINAS_ENTRADA_DISCRETA.some(pagina => pagina === path.replace(/\/$/, ''));
}
