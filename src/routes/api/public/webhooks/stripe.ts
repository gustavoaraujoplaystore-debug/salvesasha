import { createFileRoute } from "@tanstack/react-router";
import { PRODUTO_GORJETA, ehGorjeta } from "@/lib/produto-gorjeta";
import type Stripe from "stripe";

export const Route = createFileRoute("/api/public/webhooks/stripe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["STRIPE_WEBHOOK_SECRET"];
        if (!secret) return new Response("Webhook secret not configured", { status: 500 });
        const body = await request.text();
        const signature = request.headers.get("stripe-signature") ?? "";

        const Stripe = (await import("stripe")).default;
        const stripeSecret = process.env["STRIPE_SECRET_KEY"];
        if (!stripeSecret) return new Response("Stripe not configured", { status: 500 });
        const stripe = new Stripe(stripeSecret, { apiVersion: "2026-07-29.dahlia" });

        let event: Stripe.Event;
        try {
          event = await stripe.webhooks.constructEventAsync(body, signature, secret, undefined, Stripe.createSubtleCryptoProvider());
        } catch {
          console.error("Stripe webhook signature error");
          return new Response("Invalid signature", { status: 400 });
        }

        if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
          const { avisarCancelamento } = await import("@/lib/cancelamento.server");
          const ok = await avisarCancelamento(event, stripeSecret);
          return new Response(ok ? "ok" : "Retry later", { status: ok ? 200 : 503 });
        }

        if (event.type === "checkout.session.completed") {
          const session = event.data.object as Stripe.Checkout.Session;
          const pedidoId = session.metadata?.["pedido_id"];
          if (!pedidoId) return new Response("Missing pedido_id", { status: 400 });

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
            .select("id, email, nome, produto, upsell, metodo, total, itens, raw_payload, utm_campaign, gateway_session_id")
            .single();

          if (error) {
            console.error("Stripe webhook DB error:", error.code);
            return new Response("DB error", { status: 500 });
          }
          if (pedido) {
            await criarAcessos(supabaseAdmin, pedido);
            const { rastrearVendaAprovada } = await import("@/lib/tracking.server");
            await rastrearVendaAprovada(pedido.id, pedido);
          }
        }

        if (event.type === "payment_intent.succeeded") {
          const intent = event.data.object as Stripe.PaymentIntent;
          const pedidoId = intent.metadata?.["pedido_id"];
          if (pedidoId) {
            const { sincronizarPedidoStripePorId } = await import("@/lib/pagamentos.functions");
            await sincronizarPedidoStripePorId(pedidoId);
          }
        }

        if (event.type === "payment_intent.payment_failed") {
          const intent = event.data.object as Stripe.PaymentIntent;
          const pedidoId = intent.metadata?.["pedido_id"];
          if (pedidoId) {
            await registarFalha(
              pedidoId,
              event.id,
              intent.last_payment_error?.code ?? "payment_failed",
              intent.last_payment_error?.message ?? "O pagamento foi recusado.",
              intent.last_payment_error?.decline_code,
            );
          }
        }

        if (event.type === "invoice.paid") {
          const fatura = event.data.object as Stripe.Invoice;
          const subId = assinaturaDaFatura(fatura);
          if (subId) {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            const { data: original } = await supabaseAdmin
              .from("pedidos")
              .select("id, status")
              .eq("gateway_session_id", subId)
              .order("created_at", { ascending: true })
              .limit(1)
              .maybeSingle();
            if (original) {
              if (original.status === "pending") {
                const { sincronizarPedidoStripePorId } = await import("@/lib/pagamentos.functions");
                await sincronizarPedidoStripePorId(original.id);
              }
              if (fatura.billing_reason === "subscription_cycle") {
                await registarRenovacao(fatura, subId);
              }
            }
          }
        }

        if (event.type === "invoice.payment_failed") {
          const fatura = event.data.object as Stripe.Invoice;
          const subId = assinaturaDaFatura(fatura);
          if (subId) {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            const { data: original } = await supabaseAdmin
              .from("pedidos")
              .select("id")
              .eq("gateway_session_id", subId)
              .order("created_at", { ascending: true })
              .limit(1)
              .maybeSingle();
            if (original) {
              await registarFalha(original.id, event.id, "invoice_payment_failed", `Falha na mensalidade ${fatura.id}.`);
            }
          }
        }

        return new Response("ok", { status: 200 });
      },
    },
  },
});

function assinaturaDaFatura(fatura: Stripe.Invoice) {
  const subRef = fatura.parent?.subscription_details?.subscription;
  return typeof subRef === "string" ? subRef : subRef?.id ?? null;
}

async function registarFalha(pedidoId: string, eventoId: string, codigo: string, mensagem: string, declineCode?: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: pedido } = await supabaseAdmin
    .from("pedidos")
    .select("id, raw_payload")
    .eq("id", pedidoId)
    .maybeSingle();
  if (!pedido) return;
  const anterior = (pedido.raw_payload ?? {}) as Record<string, unknown>;
  if (anterior["ultima_falha_evento"] === eventoId) return;
  const { error } = await supabaseAdmin
    .from("pedidos")
    .update({
      raw_payload: {
        ...anterior,
        ultima_falha_evento: eventoId,
        ultimo_erro: { codigo, mensagem, ...(declineCode ? { decline_code: declineCode } : {}), em: new Date().toISOString() },
      },
    })
    .eq("id", pedidoId);
  if (error) throw new Error('Não foi possível registar a falha do pagamento.');
  const { notificarTransacao } = await import("@/lib/notificacoes.server");
  await notificarTransacao(pedidoId, "falhou");
}

async function registarRenovacao(fatura: Stripe.Invoice, subId: string) {
  if (fatura.amount_paid <= 0) return;
  const moeda = fatura.currency.toUpperCase();
  if (!["EUR", "BRL", "USD", "CAD"].includes(moeda)) return;
  const chave = `renovacao:${fatura.id}`;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: original } = await supabaseAdmin
    .from("pedidos")
    .select("email, nome, utm_source, utm_medium, utm_campaign, utm_content, utm_term, fbp, fbc, client_ip, client_user_agent, raw_payload")
    .eq("gateway_session_id", subId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!original) return;
  const campanhaBruta = (original.raw_payload as { campanha?: unknown } | null)?.campanha;
  const campanhaOrigem = typeof campanhaBruta === "string" ? campanhaBruta : null;

  const { data: existe } = await supabaseAdmin.from("pedidos").select("id").eq("idempotency_key", chave).maybeSingle();
  if (existe) return;
  const pagoEm = fatura.status_transitions.paid_at
    ? new Date(fatura.status_transitions.paid_at * 1000).toISOString()
    : new Date().toISOString();
  const { data: renovacao, error } = await supabaseAdmin
    .from("pedidos")
    .insert({
      email: original.email,
      nome: original.nome,
      status: "paid",
      metodo: "stripe",
      produto: PRODUTO_GORJETA,
      itens: [moeda.toLowerCase()],
      // A campanha de origem acompanha a renovação, para a compra chegar ao pixel da campanha certa.
      raw_payload: { moeda_cobranca: moeda, mensal: true, renovacao: true, invoice_id: fatura.id, subscription_id: subId, ...(campanhaOrigem ? { campanha: campanhaOrigem } : {}) },
      idempotency_key: chave,
      upsell: null,
      preco_principal: 0,
      contribuicao: fatura.amount_paid,
      total: fatura.amount_paid,
      provider_payment_id: null,
      gateway_session_id: subId,
      gateway_link: fatura.hosted_invoice_url ?? null,
      pago_em: pagoEm,
      utm_source: original.utm_source,
      utm_medium: original.utm_medium,
      utm_campaign: original.utm_campaign,
      utm_content: original.utm_content,
      utm_term: original.utm_term,
      fbp: original.fbp,
      fbc: original.fbc,
      client_ip: original.client_ip,
      client_user_agent: original.client_user_agent,
    })
    .select("id, email, nome, produto, upsell, metodo, total, itens, raw_payload, utm_campaign, gateway_session_id")
    .single();
  if (error?.code === "23505") return;
  if (error || !renovacao) throw new Error(`Não foi possível registar a renovação: ${error?.message ?? "desconhecido"}`);
  const { rastrearVendaAprovada } = await import("@/lib/tracking.server");
  await rastrearVendaAprovada(renovacao.id, renovacao);
}

async function criarAcessos(
  supabaseAdmin: SupabaseAdmin,
  pedido: { id: string; email: string; produto: string; upsell: string | null },
) {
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
    if (!existe) await supabaseAdmin.from("acessos").insert(a);
  }
}

type SupabaseAdmin = typeof import("@/integrations/supabase/client.server")["supabaseAdmin"];
