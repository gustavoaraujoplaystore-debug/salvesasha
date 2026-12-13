import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";

import { capturarUtms } from "@/lib/utm";
import { pixelDaPagina } from "@/lib/pixels";
import { aposCarregar } from "@/lib/apos-carregar";

/** Reexportado para manter os imports existentes. */
export { PIXEL_DOACAO, PIXEL_SHAMILA } from "@/lib/pixels";

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & { queue?: unknown[]; callMethod?: (...a: unknown[]) => void };
    _fbq?: unknown;
  }
}

let carregado = false;
const pixelsIniciados = new Set<string>();

function carregarPixel(pixelId: string) {
  if (typeof window === "undefined" || pixelsIniciados.has(pixelId)) return;
  if (window.fbq) {
    // bootstrap já carregado: apenas inicializa o pixel adicional
    pixelsIniciados.add(pixelId);
    window.fbq("init", pixelId);
    window.fbq("track", "PageView");
    return;
  }
  if (carregado) return;
  carregado = true;
  pixelsIniciados.add(pixelId);
  /* eslint-disable */
  (function (f: any, b: Document, e: string, v: string) {
    let n: any, t: any, s: any;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    n.queue = [];
    t = b.createElement(e) as HTMLScriptElement;
    t.async = true;
    t.src = v;
    // Events queue in the stub above; the script itself waits for the page to finish loading.
    aposCarregar(() => {
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    });
  })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
  /* eslint-enable */
  const fbq = window.fbq as ((...args: unknown[]) => void) | undefined;
  fbq?.("init", pixelId);
  fbq?.("track", "PageView");
}

/** Lê os cookies do Meta usados para atribuição server-side. */
export function getFbCookies() {
  if (typeof document === "undefined") return {};
  const ler = (nome: string) =>
    document.cookie
      .split("; ")
      .find((c) => c.startsWith(`${nome}=`))
      ?.split("=")[1];
  return { fbp: ler("_fbp"), fbc: ler("_fbc") };
}

function novoEventId() {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

/**
 * Evita reenviar o mesmo evento (duplo clique, remontagem do componente,
 * recarregamento da página) dentro da janela informada.
 */
function jaEnviado(chave: string, janelaMs: number) {
  if (typeof window === "undefined") return false;
  const k = `fbq:${chave}`;
  try {
    const anterior = Number(window.sessionStorage.getItem(k) ?? 0);
    if (anterior && Date.now() - anterior < janelaMs) return true;
    window.sessionStorage.setItem(k, String(Date.now()));
  } catch {
    /* sessionStorage indisponível: segue o envio */
  }
  return false;
}

export function trackPixel(evento: string, params?: Record<string, unknown>, eventID?: string) {
  if (typeof window === "undefined" || !window.fbq) return;
  window.fbq("track", evento, params ?? {}, { eventID: eventID ?? novoEventId() });
}

/**
 * Envia o evento só para um pixel, o mesmo que o servidor usa para o pedido.
 * Sem isto, um visitante que passou por várias páginas mandaria a compra para todos os pixels abertos.
 */
export function trackPixelNoDestino(pixelId: string | null | undefined, evento: string, params: Record<string, unknown>, eventID: string) {
  if (typeof window === "undefined") return;
  if (!pixelId) return trackPixel(evento, params, eventID);
  if (!pixelsIniciados.has(pixelId)) {
    if (!window.fbq) carregarPixel(pixelId);
    else {
      pixelsIniciados.add(pixelId);
      window.fbq("init", pixelId);
    }
  }
  window.fbq?.("trackSingle", pixelId, evento, params, { eventID });
}

/** Dispara o evento apenas uma vez por chave dentro da janela (padrão: 30s). */
export function trackPixelUnico(
  evento: string,
  chave: string,
  params?: Record<string, unknown>,
  janelaMs = 30_000,
) {
  if (jaEnviado(`${evento}:${chave}`, janelaMs)) return;
  trackPixel(evento, params);
}

export function MetaPixel({ pixelId }: { pixelId?: string | null }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Nas páginas de donativo, somente o pixel exclusivo dessa campanha dispara.
  const pixelAtivo = pixelDaPagina(pathname, pixelId);

  useEffect(() => {
    if (!pixelAtivo || typeof window === "undefined") return;
    if (pixelsIniciados.has(pixelAtivo)) return;
    carregarPixel(pixelAtivo);
  }, [pixelAtivo]);

  const prevPath = useRef<string>(pathname);
  useEffect(() => {
    capturarUtms();
    if (!carregado) return;
    // evita PageView duplo na carga inicial (já disparado em carregarPixel)
    if (prevPath.current === pathname) return;
    prevPath.current = pathname;
    window.fbq?.("track", "PageView");
  }, [pathname]);

  if (!pixelAtivo) return null;

  return (
    <noscript>
      <img
        height="1"
        width="1"
        style={{ display: "none" }}
        src={`https://www.facebook.com/tr?id=${pixelAtivo}&ev=PageView&noscript=1`}
        alt=""
      />
    </noscript>
  );
}
