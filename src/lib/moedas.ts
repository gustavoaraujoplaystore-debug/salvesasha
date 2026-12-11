/** Conversão fixa usada tanto na cobrança quanto no acompanhamento das campanhas. */
export const EUR_PARA_BRL = 6;

/** Sugestões da Betty, sem repetir o primeiro valor. */
export const VALORES_SUGERIDOS_BETTY = [25, 30, 50, 100] as const;

/** Converte centavos de euro para centavos de real sem alterar o valor apresentado. */
export function euroCentavosParaRealCentavos(valorCentavos: number) {
  return Math.round(valorCentavos * EUR_PARA_BRL);
}

export const MOEDAS_CAMPANHA = ["EUR", "BRL", "USD", "CAD"] as const;
export type MoedaCampanha = (typeof MOEDAS_CAMPANHA)[number];

/** Taxas fixas a partir do euro, usadas para apresentar e cobrar o mesmo valor. */
export const TAXAS_DO_EURO: Record<MoedaCampanha, number> = { EUR: 1, BRL: EUR_PARA_BRL, USD: 1.15, CAD: 1.6 };

export const LOCALE_MOEDA: Record<MoedaCampanha, string> = { EUR: "pt-PT", BRL: "pt-BR", USD: "en-US", CAD: "en-US" };

export function eMoedaCampanha(valor: unknown): valor is MoedaCampanha {
  return typeof valor === "string" && (MOEDAS_CAMPANHA as readonly string[]).includes(valor);
}

/** Estados Unidos e Canadá veem as campanhas em inglês. */
export function idiomaDaMoeda(moeda: MoedaCampanha): "pt-PT" | "en" {
  return moeda === "USD" || moeda === "CAD" ? "en" : "pt-PT";
}

export function eurosNaMoedaCampanha(valorEuros: number, moeda: MoedaCampanha) {
  return valorEuros * TAXAS_DO_EURO[moeda];
}

/** Pix só é oferecido em donativos únicos cobrados no Brasil. */
export function metodosPagamentoCampanha(moeda: MoedaCampanha, mensal = false): ("card" | "pix")[] {
  return moeda === "BRL" && !mensal ? ["card", "pix"] : ["card"];
}

/** Nos EUA e no Canadá, as sugestões usam os mesmos números redondos na moeda local. */
export function valorSugeridoNaMoedaCampanha(valor: number, moeda: MoedaCampanha) {
  return moeda === "USD" || moeda === "CAD" ? valor : eurosNaMoedaCampanha(valor, moeda);
}

export function formatarMoedaCampanha(valor: number, moeda: MoedaCampanha) {
  return valor.toLocaleString(LOCALE_MOEDA[moeda], {
    style: "currency",
    currency: moeda,
  });
}

export function formatarCentavosCampanha(valorCentavos: number, moeda: MoedaCampanha) {
  return formatarMoedaCampanha(valorCentavos / 100, moeda);
}

/** Taxa opcional da Betty e Shamila: 8% do donativo na moeda local. */
export function calcularDonativoCampanha(valor: number, cobrirTaxas: boolean) {
  const donativoCentavos = Math.round(valor * 100);
  const taxaCentavos = Math.round(donativoCentavos * 0.08);
  return { taxaCentavos, totalCentavos: donativoCentavos + (cobrirTaxas ? taxaCentavos : 0) };
}

export const calcularDonativoShamila = calcularDonativoCampanha;

/** Aceita os formatos usados em Portugal e no Brasil, incluindo separador de milhar. */
export function interpretarValorMonetario(valor: string) {
  let normalizado = valor.trim().replaceAll(/\s/g, "").replaceAll("€", "").replaceAll(/(r|us|ca|c)?\$/gi, "");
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
