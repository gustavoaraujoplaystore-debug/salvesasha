import { traducirEspanol } from './espanol-campanas';
import { traduireFrancais } from './francais-campagnes';

/** Spanish and French are translated from the English copy; other languages keep the text they were given. */
export function traduzirCampanha(idioma: string | undefined, texto: string): string {
  if (idioma === 'es') return traducirEspanol(texto);
  if (idioma === 'fr') return traduireFrancais(texto);
  return texto;
}

/** Languages whose source copy is the English text. */
export function usaTextoIngles(idioma: string | undefined): boolean {
  return idioma === 'en' || idioma === 'es' || idioma === 'fr';
}
