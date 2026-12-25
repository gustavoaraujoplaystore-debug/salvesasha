import { createFileRoute } from "@tanstack/react-router";
import { ehGorjeta } from "@/lib/produto-gorjeta";

export const Route = createFileRoute("/api/public/webhooks/mercadopago")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const accessToken = process.env["MERCADOPAGO_ACCESS_TOKEN"];
        if (!accessToken) {
          return new Response("Mercado Pago not configured", { status: 500 });
        }

        // Verifica a assinatura oficial do Mercado Pago antes de qualquer consulta.
        const webhookSecret = process.env["MERCADOPAGO_WEBHOOK_SECRET"];
        if (!webhookSecret) {
          return new Response("Webhook not configured", { status: 503 });
        }
        const url = new URL(request.url);
        const assinatura = request.headers.get("x-signature") ?? "";
        const requestId = request.headers.get("x-request-id") ?? "";
        const partes = Object.fromEntries(
          assinatura.split(",").map((p) => {
            const [k, ...v] = p.trim().split("=");
            return [k ?? "", v.join("=")];
          }),
        );
        const ts = partes["ts"];
        const v1 = partes["v1"];
        const idQuery = (url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "").toLowerCase();
        if (!ts || !v1 || !idQuery) {
          return new Response("Invalid signature", { status: 401 });
        }
        const manifesto = `id:${idQuery};request-id:${requestId};ts:${ts};`;
        const chave = await crypto.subtle.importKey(
          "raw",
          new TextEncoder().encode(webhookSecret),
          { name: "HMAC", hash: "SHA-256" },
          false,
          ["sign"],
        );
        const mac = await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(manifesto));
        const esperado = Array.from(new Uint8Array(mac))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
        if (esperado !== v1.toLowerCase()) {
          return new Response("Invalid signature", { status: 401 });
        }

        let payload: unknown;
        try {
          payload = await request.json();
        } catch {
          return new Response("Invalid JSON", { status: 400 });
        }

        const dataId = (payload as Record<string, unknown>)["data"];
        const paymentId = typeof dataId === "object" && dataId && "id" in dataId
          ? String((dataId as { id: string | number }).id)
          : typeof (payload as Record<string, unknown>)["id"] === "number" || typeof (payload as Record<string, unknown>)["id"] === "string"
            ? String((payload as Record<string, unknown>)["id"])
            : null;

        if (!paymentId || paymentId.toLowerCase() !== idQuery) {
          return new Response("Missing payment id", { status: 400 });
        }

        const { MercadoPagoConfig, Payment } = await import("mercadopago");
        const client = new MercadoPagoConfig({ accessToken });
        const payment = await new Payment(client).get({ id: paymentId });
        if (!payment.external_reference) {
          return new Response("Missing external_reference", { status: 400 });
        }

        const pedidoId = payment.external_reference;

        if (payment.status === "approved") {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          // Só aceita se o pagamento confirmado bate com o pedido (método e valor exatos).
          const { data: alvo } = await supabaseAdmin
            .from("pedidos")
            .select("metodo, total")
            .eq("id", pedidoId)
            .maybeSingle();
          const pagoCentavos = Math.round(Number(payment.transaction_amount ?? 0) * 100);
          if (!alvo || alvo.metodo !== "mercadopago" || alvo.total !== pagoCentavos || payment.currency_id !== "BRL") {
            return new Response("ok", { status: 200 });
          }
          const { data: pedido, error } = await supabaseAdmin
            .from("pedidos")
            .update({
              status: "paid",
              provider_payment_id: String(payment.id),
              pago_em: new Date().toISOString(),
            })
            .eq("id", pedidoId)
            .eq("status", "pending")
            .select("id, email, produto, upsell")
            .single();

          if (error) {
            console.error("MP webhook DB error:", error.code);
            return new Response("DB error", { status: 500 });
          }
          if (pedido) {
            await criarAcessos(supabaseAdmin, pedido);
            const { rastrearVendaAprovada } = await import("@/lib/tracking.server");
            await rastrearVendaAprovada(pedido.id);
          }
        }

        return new Response("ok", { status: 200 });
      },
    },
  },
});

type SupabaseAdmin = typeof import("@/integrations/supabase/client.server")["supabaseAdmin"];

async function criarAcessos(
  supabaseAdmin: SupabaseAdmin,
  pedido: { id: string; email: string; produto: string; upsell: string | null },
) {
  // Doações nunca liberam produtos pagos.
  if (ehGorjeta(pedido.produto)) return;
  const acessos: { email: string; produto: string; pedido_id: string }[] = [
    { email: pedido.email, produto: "21dias", pedido_id: pedido.id },
    { email: pedido.email, produto: "bonus7", pedido_id: pedido.id },
  ];
  if (pedido.produto === "oracao30" || pedido.upsell === "oracao30") {
    acessos.push({ email: pedido.email, produto: "oracao30", pedido_id: pedido.id });
  }
  if (pedido.produto === "diario" || pedido.upsell === "diario") {
    acessos.push({ email: pedido.email, produto: "diario", pedido_id: pedido.id });
  }
  const unicos = new Map<string, { email: string; produto: string; pedido_id: string }>();
  for (const a of acessos) unicos.set(`${a.email}|${a.produto}`, a);
  for (const a of unicos.values()) {
    const { data: existe } = await supabaseAdmin.from("acessos").select("id").eq("email", a.email).eq("produto", a.produto).maybeSingle();
    if (!existe) {
      await supabaseAdmin.from("acessos").insert(a);
    }
  }
}
