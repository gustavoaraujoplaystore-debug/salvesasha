export const TEMPO_UPSELL_INATIVIDADE_MS = 40_000;

export function deveMostrarUpsellNoRegresso(checkoutAberto: boolean, saidaRegistada: boolean, pago: boolean) {
  return !pago && (checkoutAberto || saidaRegistada);
}

export function podeMostrarUpsell(
  tipo: "inatividade" | "abandono",
  estado: { pago: boolean; mostrado: boolean; checkoutIniciado: boolean; decorridoMs: number },
) {
  if (estado.pago || estado.mostrado) return false;
  return tipo === "abandono" || (!estado.checkoutIniciado && estado.decorridoMs >= TEMPO_UPSELL_INATIVIDADE_MS);
}