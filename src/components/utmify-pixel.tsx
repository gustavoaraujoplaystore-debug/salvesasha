import { useEffect } from "react";

const PIXEL_ID = "6a8ddb5896239021b898a8da";

declare global {
  interface Window {
    pixelId?: string;
  }
}

/** Carrega o pixel da Utmify (atribuição de UTMs no navegador). */
export function UtmifyPixel() {
  useEffect(() => {
    if (document.querySelector('script[data-utmify-pixel="1"]')) return;
    window.pixelId = PIXEL_ID;
    const s = document.createElement("script");
    s.src = "https://cdn.utmify.com.br/scripts/pixel/pixel.js";
    s.async = true;
    s.defer = true;
    s.dataset["utmifyPixel"] = "1";
    document.head.appendChild(s);
  }, []);

  return null;
}
