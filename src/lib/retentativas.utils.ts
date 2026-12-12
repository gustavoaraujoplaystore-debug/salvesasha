import { eMoedaCampanha, euroCentavosParaRealCentavos, type MoedaCampanha } from "./moedas";
import { ehGorjeta } from "./produto-gorjeta";

type Identificavel = string | { id?: unknown } | null | undefined;

function idDe(valor: Identificavel | unknown) {
  if (typeof valor === "string") return valor;
  if (valor && typeof valor === "object" && "id" in valor) {
    const id = (valor as { id?: unknown }).id;
    return typeof id === "string" ? id : null;
  }
  return null;
}

/** Só devolve dados reutilizáveis quando a compra autorizou uso futuro fora da sessão. */
export function dadosCartaoReutilizavel(intent: {
  customer?: unknown;
  payment_method?: unknown;
  setup_future_usage?: string | null;
  last_payment_error?: { payment_method?: unknown } | null;
}) {
  if (intent.setup_future_usage !== "off_session") return null;
  const customerId = idDe(intent.customer);
  const paymentMethodId = idDe(intent.payment_method) ?? idDe(intent.last_payment_error?.payment_method);
  if (!customerId || !paymentMethodId) return null;
  return { customerId, paymentMethodId };
}

type PedidoValores = {
  produto: string;
  total: number;
  itens: string[] | null;
  raw_payload: { moeda_cobranca?: string } | null;
};

/** Mantém a moeda real da cobrança; só converte pedidos antigos criados em BRL. */
export function valoresRetentativa(pedido: PedidoValores): {
  moedaApresentada: MoedaCampanha;
  moedaCobranca: MoedaCampanha;
  valorApresentadoCentavos: number;
  totalCobrancaCentavos: number;
} {
  const moedaRegistada = pedido.raw_payload?.moeda_cobranca;
  if (eMoedaCampanha(moedaRegistada)) {
    return {
      moedaApresentada: moedaRegistada,
      moedaCobranca: moedaRegistada,
      valorApresentadoCentavos: pedido.total,
      totalCobrancaCentavos: pedido.total,
    };
  }
  // Pedidos antigos guardavam EUR no pedido, embora a cobrança fosse sempre em BRL.
  const emEuros = ehGorjeta(pedido.produto) && (pedido.itens ?? []).includes("eur");
  return {
    moedaApresentada: emEuros ? "EUR" : "BRL",
    moedaCobranca: "BRL",
    valorApresentadoCentavos: pedido.total,
    totalCobrancaCentavos: emEuros ? euroCentavosParaRealCentavos(pedido.total) : pedido.total,
  };
}
