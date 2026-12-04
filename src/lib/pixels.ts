/**
 * IDs dos Meta Pixel usados em cada página.
 *
 * Módulo seguro para browser e servidor: sem React, sem importações de
 * componentes. É importado tanto pelo <MetaPixel> como pelo envio CAPI.
 */

/** Pixel dos donativos da Scarlett e da Betty (/donate e /donate2). */
export const PIXEL_DOACAO = "1196114416073991";

/** Pixel da campanha da Shamila (/donate3). Troca-se apenas este valor. */
export const PIXEL_SHAMILA = "915160734983527";

/** Páginas de donativo: só carregam o pixel da campanha, nunca o principal. */
export const PAGINAS_DOACAO = ["/donate", "/donate2", "/donate3"] as const;

/**
 * Devolve o pixel que deve correr numa página.
 * /donate3 usa sempre o pixel próprio da Shamila.
 */
export function pixelDaPagina(
  pathname: string,
  pixelPrincipal?: string | null,
): string | null {
  if (pathname === "/donate3") return PIXEL_SHAMILA;
  if (pathname === "/donate" || pathname === "/donate2") return PIXEL_DOACAO;
  return pixelPrincipal ?? null;
}
