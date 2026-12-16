import { useEffect } from "react";
import { aposCarregar } from "@/lib/apos-carregar";
import { podeCarregarZuptos } from "@/lib/zuptos-consent";

/** Carrega o rastreamento oficial da Zuptos somente onde a medição é permitida. */
export function ZuptosPixel() {
  useEffect(() => {
    let cancelado = false;
    aposCarregar(() => {
      void podeCarregarZuptos().then((permitido) => {
        if (!permitido || cancelado || document.querySelector('script[data-zuptos-pixel="1"]')) return;
        const script = document.createElement("script");
        script.src = "https://track.zuptos.com.br/v1/t.js";
        script.async = true;
        script.defer = true;
        script.dataset["zuptosPixel"] = "1";
        document.head.appendChild(script);
      });
    });
    return () => {
      cancelado = true;
    };
  }, []);

  return null;
}
