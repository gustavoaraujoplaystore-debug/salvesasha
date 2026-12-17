export const TEMPO_UPSELL_INATIVIDADE_MS = 40_000;

/** Quem volta com o formulário de pagamento aberto ainda está a pagar: a oferta nunca o cobre. */
export function deveMostrarUpsellNoRegresso(saidaRegistada: boolean, pago: boolean, pagamentoAberto: boolean) {
  return !pago && !pagamentoAberto && saidaRegistada;
}

export function podeMostrarUpsell(
  tipo: "inatividade" | "abandono",
  estado: { pago: boolean; mostrado: boolean; checkoutIniciado: boolean; decorridoMs: number },
) {
  if (estado.pago || estado.mostrado) return false;
  return tipo === "abandono" || (!estado.checkoutIniciado && estado.decorridoMs >= TEMPO_UPSELL_INATIVIDADE_MS);
}