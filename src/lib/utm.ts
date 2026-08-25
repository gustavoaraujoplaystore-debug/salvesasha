/**
 * Captura e persiste os parâmetros de UTM da primeira visita, para que a
 * atribuição não se perca quando a pessoa navega até o checkout.
 */
const CHAVE = "utm_21dias";

export type Utms = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
};

const CAMPOS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;

export function capturarUtms() {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  const atuais: Utms = {};
  for (const campo of CAMPOS) {
    const valor = params.get(campo);
    if (valor) atuais[campo] = valor.slice(0, 120);
  }
  if (Object.keys(atuais).length === 0) return;
  try {
    localStorage.setItem(CHAVE, JSON.stringify(atuais));
  } catch {
    // armazenamento indisponível — segue sem persistir
  }
}

export function lerUtms(): Utms {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  const daUrl: Utms = {};
  for (const campo of CAMPOS) {
    const valor = params.get(campo);
    if (valor) daUrl[campo] = valor.slice(0, 120);
  }
  if (Object.keys(daUrl).length > 0) return daUrl;
  try {
    const salvo = localStorage.getItem(CHAVE);
    return salvo ? (JSON.parse(salvo) as Utms) : {};
  } catch {
    return {};
  }
}
