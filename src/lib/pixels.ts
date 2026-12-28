/**
 * IDs dos Meta Pixel usados em cada página.
 *
 * Módulo seguro para browser e servidor: sem React, sem importações de
 * componentes. É importado tanto pelo <MetaPixel> como pelo envio CAPI.
 */

/** Pixel dos donativos da Scarlett e da Betty (/donate e /donate2). */
export const PIXEL_DOACAO = "3469995069849359";

/** Pixel da campanha da Shamila (/donate3). Troca-se apenas este valor. */
export const PIXEL_SHAMILA = "3469995069849359";

/** Páginas de donativo: só carregam o pixel da campanha, nunca o principal. */
export const PAGINAS_DOACAO = ["/donate", "/donate2", "/betty", "/ayla", "/donate3"] as const;

/**
 * Devolve o pixel que deve correr numa página.
 * /donate3 usa sempre o pixel próprio da Shamila.
 */
export function pixelDaPagina(pathname: string, pixelPrincipal?: string | null): string | null {
  if (pathname === "/donate3") return PIXEL_SHAMILA;
  if (pathname === "/donate" || pathname === "/donate2" || pathname === "/betty" || pathname === "/ayla") return PIXEL_DOACAO;
  return pixelPrincipal ?? null;
}

/**
 * Destino Meta de um pedido de campanha, lido da campanha guardada no pedido.
 * Navegador e servidor usam esta mesma função, para a mesma compra chegar ao
 * mesmo pixel e a Meta conseguir juntar as duas ocorrências.
 */
export function pixelDaCampanha(campanha: string | null | undefined): string {
  return (campanha ?? "").startsWith("shamila") ? PIXEL_SHAMILA : PIXEL_DOACAO;
}

/** Página pública onde a campanha do pedido converteu (sem sufixos de oferta). */
export function paginaDaCampanha(campanha: string | null | undefined): string {
  const origem = (campanha ?? "").split("-oferta")[0] ?? "";
  if (origem.startsWith("shamila")) return "/donate3";
  if (origem.startsWith("ayla")) return "/ayla";
  if (origem.startsWith("betty")) return "/betty";
  return "/donate";
}

const MOEDAS_EVENTO = ["EUR", "USD", "CAD", "BRL"] as const;

/** Moeda realmente cobrada, igual no evento do navegador e no do servidor. */
export function moedaDoEvento(
  campanha: boolean,
  itens: readonly string[] | null | undefined,
  moedaCobranca?: unknown,
): string {
  if (!campanha) return "BRL";
  const guardada = typeof moedaCobranca === "string" ? moedaCobranca.toUpperCase() : "";
  if ((MOEDAS_EVENTO as readonly string[]).includes(guardada)) return guardada;
  const lista = (itens ?? []).map((i) => i.toLowerCase());
  return MOEDAS_EVENTO.find((m) => lista.includes(m.toLowerCase())) ?? "BRL";
}
