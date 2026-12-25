import { ehEmailDeReserva, ehGorjeta } from "./produto-gorjeta";

/** Regras do envio do ebook «21 Days Closer to God» aos doadores das campanhas. */

export const DIAS_ATE_ENVIO_EBOOK = 2;

/** Depois destas tentativas falhadas, o registo fica como «falhou». */
export const MAX_TENTATIVAS_EBOOK = 5;

export const FICHEIRO_EBOOK = { bucket: "ebooks", caminho: "21-days-closer-to-god.pdf" } as const;

/** Só as gorjetas das campanhas dão direito ao ebook; compras de produtos não. */
export function recebeEbook(produto: string) {
  return ehGorjeta(produto);
}

/** O ebook sai dois dias depois do pagamento confirmado. */
export function dataEnvioEbook(pagoEm: Date) {
  return new Date(pagoEm.getTime() + DIAS_ATE_ENVIO_EBOOK * 24 * 60 * 60 * 1000);
}

export type EstadoEnvioEbook = "agendado" | "a_enviar" | "enviado" | "falhou" | "bloqueado";

/** Estado mostrado ao administrador: «agendado» passa a «a enviar» quando a data chega. */
export function estadoEnvioEbook(status: string, enviarEm: Date, agora: Date): EstadoEnvioEbook {
  if (status === "enviado" || status === "falhou" || status === "bloqueado") return status;
  return enviarEm.getTime() <= agora.getTime() ? "a_enviar" : "agendado";
}

export function emailParaEbook(valor: string | null | undefined) {
  const email = valor?.trim().toLowerCase();
  if (!email || email.endsWith(".invalid") || email.endsWith(".sem-email")) return null;
  return !ehEmailDeReserva(email) && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? email : null;
}
