import type { MoedaCampanha } from './moedas';

export const PAISES_CAMPANHA = ['PT', 'BR', 'US', 'CA', 'ES', 'FR', 'DE', 'IT'] as const;
export type PaisCampanha = (typeof PAISES_CAMPANHA)[number];
/** Languages rendered by translating the English copy, with the locale used for their numbers. */
export const LOCALE_DO_IDIOMA = { es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT' } as const;
export type IdiomaTraduzido = keyof typeof LOCALE_DO_IDIOMA;
export type IdiomaCampanha = 'pt-PT' | 'en' | IdiomaTraduzido;
/** Euro countries that get their own language instead of Portuguese. */
export const IDIOMA_DO_PAIS: Partial<Record<PaisCampanha, IdiomaTraduzido>> = { ES: 'es', FR: 'fr', DE: 'de', IT: 'it' };

export function idiomaTraduzido(idioma: string | undefined): idioma is IdiomaTraduzido {
  return idioma !== undefined && Object.hasOwn(LOCALE_DO_IDIOMA, idioma);
}

export function paisDoIdioma(idiomas: readonly string[]): PaisCampanha {
  const idioma = (idiomas[0] ?? '').toLowerCase();
  if (idioma.startsWith('es')) return 'ES';
  if (idioma.startsWith('fr-ca')) return 'CA';
  if (idioma.startsWith('fr')) return 'FR';
  if (idioma.startsWith('de')) return 'DE';
  if (idioma.startsWith('it')) return 'IT';
  if (idioma.startsWith('pt-br')) return 'BR';
  if (idioma.startsWith('en-ca')) return 'CA';
  if (idioma.startsWith('en')) return 'US';
  return 'PT';
}

export function moedaDoPais(pais: PaisCampanha): MoedaCampanha {
  const moedas: Record<PaisCampanha, MoedaCampanha> = { PT: 'EUR', ES: 'EUR', FR: 'EUR', DE: 'EUR', IT: 'EUR', BR: 'BRL', US: 'USD', CA: 'CAD' };
  return moedas[pais];
}

export function resolverPaisCampanha(codigo: string | undefined, fallback: PaisCampanha): PaisCampanha {
  const pais = codigo?.toUpperCase();
  return PAISES_CAMPANHA.find(p => p === pais) ?? fallback;
}

/** Country for a request: the edge country when it is a campaign country, otherwise the browser's first language. */
export function paisDoPedido(codigoPais: string | undefined, acceptLanguage: string | undefined): PaisCampanha {
  const idioma = (acceptLanguage ?? '').split(',')[0]?.split(';')[0]?.trim() ?? '';
  return resolverPaisCampanha(codigoPais, paisDoIdioma([idioma]));
}
