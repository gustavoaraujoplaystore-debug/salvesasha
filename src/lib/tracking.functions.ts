import { createServerFn } from "@tanstack/react-start";
import { ehGorjeta } from "./produto-gorjeta";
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
      .select("id, event_id, status, total, produto, upsell, itens, pago_em")
      .eq("id", data.pedidoId)
      .maybeSingle();
    if (!pedido) return null;
    // Só revela detalhes de pedidos pagos recentemente (janela do disparo do Purchase).
    const recente =
      !!pedido.pago_em && Date.now() - new Date(pedido.pago_em).getTime() < 2 * 60 * 60 * 1000;
    if (pedido.status !== "paid" || !recente) {
      return pedido.status === "paid" ? null : { eventId: "", status: pedido.status as string, valor: 0, moeda: "BRL", contentIds: [] as string[] };
    }
    const itens = ehGorjeta(pedido.produto) ? ["21-dias-com-deus"] : (pedido.itens ?? []).length > 0 ? (pedido.itens as string[]) : [pedido.produto];
    return {
      eventId: pedido.event_id as string,
      status: pedido.status as string,
      valor: Number((pedido.total / 100).toFixed(2)),
      moeda: ehGorjeta(pedido.produto) && (pedido.itens ?? []).includes("eur") ? "EUR" : ehGorjeta(pedido.produto) && (pedido.itens ?? []).includes("usd") ? "USD" : "BRL",
      contentIds: [...itens, ...(pedido.upsell ? [pedido.upsell] : [])],
    };
  });
