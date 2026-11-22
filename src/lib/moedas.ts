/** Conversão fixa usada tanto na cobrança quanto no acompanhamento das campanhas. */
export const EUR_PARA_BRL = 6;

/** Converte centavos de euro para centavos de real sem alterar o valor apresentado. */
export function euroCentavosParaRealCentavos(valorCentavos: number) {
  return Math.round(valorCentavos * EUR_PARA_BRL);
}

export type MoedaCampanha = "EUR" | "BRL";

export function eurosNaMoedaCampanha(valorEuros: number, moeda: MoedaCampanha) {
  return moeda === "BRL" ? valorEuros * EUR_PARA_BRL : valorEuros;
}

export function formatarMoedaCampanha(valor: number, moeda: MoedaCampanha) {
  return valor.toLocaleString(moeda === "BRL" ? "pt-BR" : "pt-PT", {
    style: "currency",
    currency: moeda,
  });
}

export function formatarCentavosCampanha(valorCentavos: number, moeda: MoedaCampanha) {
  return formatarMoedaCampanha(valorCentavos / 100, moeda);
}
