import { createFileRoute } from "@tanstack/react-router";
import type Stripe from "stripe";

export const Route = createFileRoute("/api/public/webhooks/stripe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["STRIPE_WEBHOOK_SECRET"];
        if (!secret) {
          return new Response("Webhook secret not configured", { status: 500 });
        }
        const body = await request.text();
        const signature = request.headers.get("stripe-signature") ?? "";

        const Stripe = (await import("stripe")).default;
        const stripeSecret = process.env["STRIPE_SECRET_KEY"];
        if (!stripeSecret) {
          return new Response("Stripe not configured", { status: 500 });
        }
        const stripe = new Stripe(stripeSecret, { apiVersion: "2026-07-29.dahlia" });

        let event: Stripe.Event;
        try {
          event = stripe.webhooks.constructEvent(body, signature, secret);
        } catch (err) {
          console.error("Stripe webhook signature error:", err);
          return new Response("Invalid signature", { status: 400 });
        }

        if (event.type === "checkout.session.completed") {
          const session = event.data.object as Stripe.Checkout.Session;
          const pedidoId = session.metadata?.["pedido_id"];
          if (!pedidoId) {
            return new Response("Missing pedido_id", { status: 400 });
          }

          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: pedido, error } = await supabaseAdmin
            .from("pedidos")
            .update({
              status: "paid",
              provider_payment_id: session.payment_intent as string | null,
              gateway_session_id: session.id,
              gateway_link: session.url,
              pago_em: new Date().toISOString(),
            })
            .eq("id", pedidoId)
            .eq("status", "pending")
            .select("id, email, produto, upsell")
            .single();

          if (error) {
            console.error("Stripe webhook DB error:", error);
            return new Response("DB error", { status: 500 });
          }
          if (pedido) {
            await criarAcessos(supabaseAdmin, pedido);
            const { rastrearVendaAprovada } = await import("@/lib/tracking.server");
            await rastrearVendaAprovada(pedido.id);
          }
        }


        if (event.type === "payment_intent.succeeded") {
          const intent = event.data.object as Stripe.PaymentIntent;
          const pedidoId = intent.metadata?.["pedido_id"];
          if (pedidoId) {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            const { data: pedido } = await supabaseAdmin
              .from("pedidos")
              .update({
                status: "paid",
                provider_payment_id: intent.id,
                pago_em: new Date().toISOString(),
              })
              .eq("id", pedidoId)
              .eq("status", "pending")
              .select("id, email, produto, upsell")
              .single();
            if (pedido) {
              await criarAcessos(supabaseAdmin, pedido);
              const { rastrearVendaAprovada } = await import("@/lib/tracking.server");
              await rastrearVendaAprovada(pedido.id);
            }
          }
        }

        // Donativo mensal: a primeira fatura paga confirma o pedido; as seguintes só avisam.
        if (event.type === "invoice.paid") {
          const fatura = event.data.object as Stripe.Invoice;
          const subRef = fatura.parent?.subscription_details?.subscription;
          const subId = typeof subRef === "string" ? subRef : subRef?.id;
          if (subId) {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            const { data: pedido } = await supabaseAdmin
              .from("pedidos")
              .update({ status: "paid", pago_em: new Date().toISOString() })
              .eq("gateway_session_id", subId)
              .eq("status", "pending")
              .select("id")
              .maybeSingle();
            if (pedido) {
              const { rastrearVendaAprovada } = await import("@/lib/tracking.server");
              await rastrearVendaAprovada(pedido.id);
            } else if (fatura.billing_reason === "subscription_cycle") {
              const { data: original } = await supabaseAdmin
                .from("pedidos")
                .select("id")
                .eq("gateway_session_id", subId)
                .maybeSingle();
              if (original) {
                const { notificarTransacao } = await import("@/lib/notificacoes.server");
                await notificarTransacao(original.id, "aprovada");
              }
            }
          }
        }

        return new Response("ok", { status: 200 });
      },
    },
  },
});

async function criarAcessos(
  supabaseAdmin: SupabaseAdmin,
  pedido: { id: string; email: string; produto: string; upsell: string | null },
) {
  // Doações nunca liberam produtos pagos.
  if (pedido.produto === "doacao") return;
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

type SupabaseAdmin = typeof import("@/integrations/supabase/client.server")["supabaseAdmin"];
