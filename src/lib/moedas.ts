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

/** Aceita os formatos usados em Portugal e no Brasil, incluindo separador de milhar. */
export function interpretarValorMonetario(valor: string) {
  let normalizado = valor.trim().replaceAll(/\s/g, "").replaceAll("€", "").replaceAll(/r\$/gi, "");
  if (!normalizado) return 0;
  const ultimaVirgula = normalizado.lastIndexOf(",");
  const ultimoPonto = normalizado.lastIndexOf(".");
  if (ultimaVirgula >= 0 && ultimoPonto >= 0) {
    normalizado = ultimaVirgula > ultimoPonto
      ? normalizado.replaceAll(".", "").replace(",", ".")
      : normalizado.replaceAll(",", "");
  } else if (ultimaVirgula >= 0) {
    normalizado = normalizado.replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(normalizado)) {
    normalizado = normalizado.replaceAll(".", "");
  }
  if (!/^\d+(\.\d{0,2})?$/.test(normalizado)) return Number.NaN;
  return Number(normalizado);
}
