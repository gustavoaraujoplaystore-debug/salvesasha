import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { getPixelId } from "@/lib/tracking.functions";
import { capturarUtms } from "@/lib/utm";

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & { queue?: unknown[]; callMethod?: (...a: unknown[]) => void };
    _fbq?: unknown;
  }
}

let carregado = false;

function carregarPixel(pixelId: string) {
  if (carregado || typeof window === "undefined" || window.fbq) return;
  carregado = true;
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
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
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

export function trackPixel(evento: string, params?: Record<string, unknown>, eventID?: string) {
  if (typeof window === "undefined" || !window.fbq) return;
  window.fbq("track", evento, params ?? {}, eventID ? { eventID } : undefined);
}

export function MetaPixel() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [pixelId, setPixelId] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    getPixelId().then(({ pixelId }) => {
      if (ativo && pixelId) {
        setPixelId(pixelId);
        carregarPixel(pixelId);
      }
    });
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    capturarUtms();
    if (!carregado) return;
    window.fbq?.("track", "PageView");
  }, [pathname]);

  return (
    <>
      {pixelId ? (
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src={`https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`}
            alt=""
          />
        </noscript>
      ) : null}
    </>
  );
}
