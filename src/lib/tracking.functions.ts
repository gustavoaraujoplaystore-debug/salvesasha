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
      .select("id, event_id, status, total, produto, upsell")
      .eq("id", data.pedidoId)
      .maybeSingle();
    if (!pedido) return null;
    return {
      eventId: pedido.event_id as string,
      status: pedido.status as string,
      valor: Number((pedido.total / 100).toFixed(2)),
      contentIds: [pedido.produto, ...(pedido.upsell ? [pedido.upsell] : [])],
    };
  });
