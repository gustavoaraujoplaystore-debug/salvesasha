import { traducirEspanol } from './espanol-campanas';
import { traduireFrancais } from './francais-campagnes';
import { uebersetzeDeutsch } from './deutsch-kampagnen';
import { traduciItaliano } from './italiano-campagne';
import { idiomaTraduzido } from './pais-campanha';

/** Spanish, French, German and Italian are translated from the English copy; other languages keep the text they were given. */
export function traduzirCampanha(idioma: string | undefined, texto: string): string {
  if (idioma === 'es') return traducirEspanol(texto);
  if (idioma === 'fr') return traduireFrancais(texto);
  if (idioma === 'de') return uebersetzeDeutsch(texto);
  if (idioma === 'it') return traduciItaliano(texto);
  return texto;
}

/** Languages whose source copy is the English text. */
export function usaTextoIngles(idioma: string | undefined): boolean {
  return idioma === 'en' || idiomaTraduzido(idioma);
}
