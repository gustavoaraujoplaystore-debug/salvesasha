import type Stripe from "stripe";

type Page = { data: Stripe.Subscription[]; has_more: boolean };

const mensal: Record<string, number> = { day: 365 / 12, week: 52 / 12, month: 1, year: 1 / 12 };

export async function resumoAssinaturas(token: string, consultar = fetch): Promise<string[]> {
  const falha = ["⚠️ Resumo de assinaturas indisponível no momento."];
  if (!token) return falha;
  const ids = new Set<string>();
  const totais = new Map<string, number>();
  let variaveis = 0;
  const signal = AbortSignal.timeout(8000);
  try {
    const url = new URL("https://api.stripe.com/v1/subscriptions?status=active&limit=100");
    for (;;) {
      const resposta = await consultar(url.toString(), {
        headers: { Authorization: "Bearer " + token, "Stripe-Version": "2026-07-29.dahlia" },
        signal, redirect: "error", cache: "no-store",
      });
      if (!resposta.ok) return falha;
      const pagina: Page = await resposta.json();
      for (const sub of pagina.data) {
        if (sub.status !== "active" || ids.has(sub.id)) continue;
        ids.add(sub.id);
        if (sub.items.has_more || !sub.items.data.length || sub.items.data.some(({price, quantity}) =>
          !price.recurring || price.recurring.usage_type === "metered" || price.billing_scheme === "tiered" ||
          price.transform_quantity || price.unit_amount == null || quantity == null ||
          (price.unit_amount_decimal != null && Number(price.unit_amount_decimal) !== price.unit_amount))) {
          variaveis++;
          continue;
        }
        for (const {price, quantity} of sub.items.data) {
          const moeda = price.currency.toUpperCase();
          const { interval, interval_count: n } = price.recurring!;
          const fator = mensal[interval];
          if (!fator || !(n > 0)) { variaveis++; continue; }
          const valor = price.unit_amount! * quantity! * fator / n;
          totais.set(moeda, (totais.get(moeda) ?? 0) + valor);
        }
      }
      if (pagina.has_more === false) break;
      const cursor = pagina.data.at(-1)?.id;
      if (!cursor || cursor === url.searchParams.get("starting_after")) return falha;
      url.searchParams.set("starting_after", cursor);
    }
  } catch {
    return falha;
  }

  const contagem = "📊 Assinaturas ativas na Stripe: " + ids.size;
  const rotulo = "💰 Total mensal estimado: ";
  const indisponivel = [contagem, rotulo + "indisponível"];
  if (variaveis) return indisponivel;
  try {
    let taxas: Record<string, number> = {};
    if (totais.size > Number(totais.has("BRL"))) {
      // Consulta pública fixa, sem dados de clientes, valores ou credenciais da Stripe.
      const res = await consultar("https://api.frankfurter.dev/v1/latest?base=BRL", {
        signal: AbortSignal.timeout(3500), redirect: "error",
      });
      if (!res.ok) return indisponivel;
      const dados: { base: string; rates: Record<string, number> } = await res.json();
      if (dados.base !== "BRL") return indisponivel;
      taxas = dados.rates;
    }
    let reais = 0;
    for (const [moeda, valor] of totais) {
      const taxa = moeda === "BRL" ? 1 : taxas[moeda];
      if (!taxa || !Number.isFinite(taxa) || taxa <= 0) return indisponivel;
      const fmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: moeda });
      const divisor = ["ISK", "UGX"].includes(moeda) ? 100 : 10 ** (fmt.resolvedOptions().maximumFractionDigits ?? 2);
      // A cotação indica unidades da moeda estrangeira por real.
      reais += valor / divisor / taxa;
    }
    if (!Number.isFinite(reais)) return indisponivel;
    return [contagem, rotulo + reais.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })];
  } catch {
    return indisponivel;
  }
}
