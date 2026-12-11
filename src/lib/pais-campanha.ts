import type { MoedaCampanha } from './moedas';

export type PaisCampanha = 'PT' | 'BR' | 'US' | 'CA' | 'ES' | 'FR';
export type IdiomaCampanha = 'pt-PT' | 'en' | 'es' | 'fr';

export function paisDoIdioma(idiomas: readonly string[]): PaisCampanha {
  const idioma = (idiomas[0] ?? '').toLowerCase();
  if (idioma.startsWith('es')) return 'ES';
  if (idioma.startsWith('fr-ca')) return 'CA';
  if (idioma.startsWith('fr')) return 'FR';
  if (idioma.startsWith('pt-br')) return 'BR';
  if (idioma.startsWith('en-ca')) return 'CA';
  if (idioma.startsWith('en')) return 'US';
  return 'PT';
}

export function moedaDoPais(pais: PaisCampanha): MoedaCampanha {
  const moedas: Record<PaisCampanha, MoedaCampanha> = { PT: 'EUR', ES: 'EUR', FR: 'EUR', BR: 'BRL', US: 'USD', CA: 'CAD' };
  return moedas[pais];
}

export function resolverPaisCampanha(codigo: string | undefined, fallback: PaisCampanha): PaisCampanha {
  const pais = codigo?.toUpperCase();
  return pais === 'PT' || pais === 'BR' || pais === 'US' || pais === 'CA' || pais === 'ES' || pais === 'FR' ? pais : fallback;
}
