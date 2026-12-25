import type Stripe from "stripe";

type Page = { data: Stripe.Subscription[]; has_more: boolean };

const periodos: Record<string, [string, string]> = { day: ["dia", "dias"], week: ["semana", "semanas"], month: ["mês", "meses"], year: ["ano", "anos"] };

export async function resumoAssinaturas(token: string, consultar = fetch): Promise<string[]> {
  const falha = ["⚠️ Resumo de assinaturas indisponível no momento."];
  if (!token) return falha;
  const ids = new Set<string>();
  const totais = new Map<string, { moeda: string; periodo: string; valor: number }>();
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
          const nomes = periodos[interval];
          if (!nomes) return falha;
          const [singular, plural] = nomes;
          const periodo = n === 1 ? singular : n + " " + plural;
          const chave = moeda + "/" + periodo;
          const grupo = totais.get(chave) ?? { moeda, periodo, valor: 0 };
          grupo.valor += price.unit_amount! * quantity!;
          totais.set(chave, grupo);
        }
      }
      if (pagina.has_more === false) break;
      const cursor = pagina.data.at(-1)?.id;
      if (!cursor || cursor === url.searchParams.get("starting_after")) return falha;
      url.searchParams.set("starting_after", cursor);
    }
    const linhas = ["📊 Assinaturas ativas na Stripe: " + ids.size];
    for (const [, grupo] of [...totais].sort(([a], [b]) => a.localeCompare(b))) {
      const { moeda, periodo, valor } = grupo;
      const fmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: moeda, currencyDisplay: "code" });
      const divisor = ["ISK", "UGX"].includes(moeda) ? 100 : 10 ** (fmt.resolvedOptions().maximumFractionDigits ?? 2);
      linhas.push("• " + fmt.format(valor / divisor) + " / " + periodo);
    }
    if (totais.size) linhas.push("Valores brutos dos planos antes de descontos e taxas.");
    if (variaveis) linhas.push("Fora da soma por preço variável ou incompleto: " + variaveis);
    return linhas;
  } catch {
    return falha;
  }
}
