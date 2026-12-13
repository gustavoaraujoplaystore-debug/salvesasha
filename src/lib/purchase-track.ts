import { trackPixelNoDestino } from "@/components/meta-pixel";
import { getEventoCompra } from "@/lib/tracking.functions";
import { sincronizarPedidoStripe } from "@/lib/pagamentos.functions";

const jaDisparados = {
  chave: (pedidoId: string) => `purchase:${pedidoId}`,
  has(pedidoId: string) {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem(this.chave(pedidoId)) !== null;
    } catch {
      return false;
    }
  },
  add(pedidoId: string) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(this.chave(pedidoId), String(Date.now()));
    } catch {
      /* armazenamento indisponível */
    }
  },
};

/**
 * Dispara o Purchase no navegador apenas quando o pedido está realmente pago,
 * usando o mesmo event_id da CAPI (deduplicação no Meta) e sem repetir o evento.
 */
export async function dispararPurchase(pedidoId: string, tentativas = 10) {
  if (!pedidoId || jaDisparados.has(pedidoId)) return;
  for (let i = 0; i < tentativas; i++) {
    try {
      await sincronizarPedidoStripe({ data: { pedidoId } });
    } catch {
      // O webhook continua sendo o caminho principal; a consulta abaixo tenta ler o estado já guardado.
    }
    let evento: Awaited<ReturnType<typeof getEventoCompra>> = null;
    try {
      evento = await getEventoCompra({ data: { pedidoId } });
    } catch {
      return;
    }
    if (!evento) return;
    if (evento.status === "paid") {
      if (jaDisparados.has(pedidoId)) return;
      jaDisparados.add(pedidoId);
      trackPixelNoDestino(
        evento.pixelId,
        "Purchase",
        {
          currency: evento.moeda,
          value: evento.valor,
          content_ids: evento.contentIds,
          content_type: "product",
        },
        evento.eventId,
      );
      return;
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
}
