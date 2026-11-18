import { createServerFn } from "@tanstack/react-start";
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
      .select("id, event_id, status, total, produto, upsell, itens")
      .eq("id", data.pedidoId)
      .maybeSingle();
    if (!pedido) return null;
    const itens = pedido.produto === "doacao" ? ["21-dias-com-deus"] : (pedido.itens ?? []).length > 0 ? (pedido.itens as string[]) : [pedido.produto];
    return {
      eventId: pedido.event_id as string,
      status: pedido.status as string,
      valor: Number((pedido.total / 100).toFixed(2)),
      moeda: pedido.produto === "doacao" && (pedido.itens ?? []).includes("eur") ? "EUR" : pedido.produto === "doacao" && (pedido.itens ?? []).includes("usd") ? "USD" : "BRL",
      contentIds: [...itens, ...(pedido.upsell ? [pedido.upsell] : [])],
    };
  });
