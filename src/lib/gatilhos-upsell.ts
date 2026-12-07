export const TEMPO_UPSELL_INATIVIDADE_MS = 40_000;

export function deveMostrarUpsellNoRegresso(saidaRegistada: boolean, pago: boolean) {
  return !pago && saidaRegistada;
}

export function podeMostrarUpsell(
  tipo: "inatividade" | "abandono",
  estado: { pago: boolean; mostrado: boolean; checkoutIniciado: boolean; decorridoMs: number },
) {
  if (estado.pago || estado.mostrado) return false;
  return tipo === "abandono" || (!estado.checkoutIniciado && estado.decorridoMs >= TEMPO_UPSELL_INATIVIDADE_MS);
}