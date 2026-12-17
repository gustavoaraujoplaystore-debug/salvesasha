/** O e-mail é opcional no pagamento: vazio não bloqueia, só um endereço começado e inválido. */
export type EstadoEmailPagamento = "vazio" | "valido" | "invalido";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function estadoEmailPagamento(texto: string | null | undefined): EstadoEmailPagamento {
  const limpo = (texto ?? "").trim();
  if (!limpo) return "vazio";
  return EMAIL.test(limpo) ? "valido" : "invalido";
}

export function emailParaRecibo(texto: string | null | undefined): string | null {
  return estadoEmailPagamento(texto) === "valido" ? (texto ?? "").trim().toLowerCase() : null;
}
