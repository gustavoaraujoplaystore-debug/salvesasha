/** Conversão fixa usada tanto na cobrança quanto no acompanhamento das campanhas. */
export const EUR_PARA_BRL = 6;

/** Converte centavos de euro para centavos de real sem alterar o valor apresentado. */
export function euroCentavosParaRealCentavos(valorCentavos: number) {
  return Math.round(valorCentavos * EUR_PARA_BRL);
}
