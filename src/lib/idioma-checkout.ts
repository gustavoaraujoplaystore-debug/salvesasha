import type { MoedaCampanha } from './moedas';
import { IDIOMA_DO_PAIS, type IdiomaCampanha, type PaisCampanha } from './pais-campanha';

export function localizacaoCheckout(moeda: MoedaCampanha, paisDetetado?: PaisCampanha, idiomaDetetado?: IdiomaCampanha) {
  const pais = { EUR: 'PT', BRL: 'BR', USD: 'US', CAD: 'CA' } as const;
  const idioma = { EUR: 'pt-PT', BRL: 'pt', USD: 'en', CAD: 'en' } as const;
  const traduzido = moeda === 'EUR' && paisDetetado ? IDIOMA_DO_PAIS[paisDetetado] : undefined;
  const local = traduzido && paisDetetado ? { pais: paisDetetado, idioma: traduzido } : { pais: pais[moeda], idioma: idioma[moeda] };
  return idiomaDetetado ? { ...local, idioma: idiomaDetetado } : local;
}

export function moedaDoIdioma(idiomas: readonly string[]): MoedaCampanha {
  const principal = (idiomas[0] ?? '').toLowerCase();
  if (principal.startsWith('pt-br')) return 'BRL';
  if (principal.startsWith('en-ca')) return 'CAD';
  if (principal.startsWith('en')) return 'USD';
  return 'EUR';
}

export const PAGINAS_ENTRADA_DISCRETA = ['/donate', '/donate2', '/donate3', '/betty', '/ayla', '/checkout', '/retentar', '/obrigado', '/upsell-1', '/upsell-2'] as const;
export function usaEntradaDiscreta(path: string) {
  return PAGINAS_ENTRADA_DISCRETA.some(pagina => pagina === path.replace(/\/$/, ''));
}
