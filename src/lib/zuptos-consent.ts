const PAISES_COM_CONSENTIMENTO = new Set(
  "AT,BE,BG,HR,CY,CZ,DK,EE,FI,FR,DE,GR,HU,IE,IT,LV,LT,LU,MT,NL,PL,PT,RO,SK,SI,ES,SE,IS,LI,NO,GB,CH,RE,GP,MQ,GF,YT,MF,AX,CA".split(","),
);

export function paisExigeConsentimento(pais: string | null | undefined): boolean {
  return !pais || pais === "XX" || pais === "T1" || PAISES_COM_CONSENTIMENTO.has(pais);
}

export function tracePermiteZuptos(trace: string, hostname: string): boolean {
  const host = trace
    .match(/^h=(.+)$/m)?.[1]
    ?.trim()
    .toLowerCase()
    .replace(/:\d+$/, "");
  if (!host || host !== hostname.toLowerCase().replace(/:\d+$/, "")) return false;
  const pais = trace.match(/^loc=([A-Z0-9]{2})$/m)?.[1];
  return !paisExigeConsentimento(pais);
}

/** Sem banner, regiões de consentimento, respostas desconhecidas e GPC ficam sem Zuptos. */
export async function podeCarregarZuptos(): Promise<boolean> {
  if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true) return false;
  try {
    const resposta = await fetch("/cdn-cgi/trace", { signal: AbortSignal.timeout(2000) });
    if (!resposta.ok) return false;
    return tracePermiteZuptos(await resposta.text(), location.hostname);
  } catch {
    return false;
  }
}
