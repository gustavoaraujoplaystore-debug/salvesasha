import { createServerFn } from "@tanstack/react-start";
import { ehGorjeta } from "./produto-gorjeta";
import { moedaDoEvento, pixelDaCampanha } from "./pixels";
import { z } from "zod";

/** Devolve o ID do Meta Pixel para carregar o script no navegador. */
export const getPixelId = createServerFn({ method: "GET" }).handler(async () => {
  return { pixelId: process.env["META_PIXEL_ID"] ?? null };
});

/** Dados mínimos para disparar o Purchase no navegador com o mesmo event_id da CAPI. */
export const getEventoCompra = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ pedidoId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: pedido } = await supabaseAdmin
      .from("pedidos")
      .select("id, event_id, status, total, produto, upsell, itens, pago_em, raw_payload")
      .eq("id", data.pedidoId)
      .maybeSingle();
    if (!pedido) return null;
    // Só revela detalhes de pedidos pagos recentemente (janela do disparo do Purchase).
    const recente =
      !!pedido.pago_em && Date.now() - new Date(pedido.pago_em).getTime() < 2 * 60 * 60 * 1000;
    if (pedido.status !== "paid" || !recente) {
      return pedido.status === "paid" ? null : { eventId: "", status: pedido.status as string, valor: 0, moeda: "BRL", contentIds: [] as string[], pixelId: null as string | null };
    }
    const payload = pedido.raw_payload as { campanha?: string | null; moeda_cobranca?: string | null } | null;
    const itens = ehGorjeta(pedido.produto) ? ["21-dias-com-deus"] : (pedido.itens ?? []).length > 0 ? (pedido.itens as string[]) : [pedido.produto];
    return {
      eventId: pedido.event_id as string,
      status: pedido.status as string,
      valor: Number((pedido.total / 100).toFixed(2)),
      moeda: moedaDoEvento(ehGorjeta(pedido.produto), pedido.itens as string[] | null, payload?.moeda_cobranca),
      // Mesmo destino que o envio do servidor usa para este pedido.
      pixelId: ehGorjeta(pedido.produto) ? pixelDaCampanha(payload?.campanha) : (process.env["META_PIXEL_ID"] ?? null),
      contentIds: [...itens, ...(pedido.upsell ? [pedido.upsell] : [])],
    };
  });
