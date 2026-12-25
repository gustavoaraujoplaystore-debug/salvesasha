import type Stripe from "stripe";
import { emailParaEbook, recebeEbook } from "./envio-ebook";
import { ehEmailDeReserva } from "./produto-gorjeta";

type Pedido = { id: string; produto: string; status: string; provider_payment_id: string | null };

/** Aceita apenas o recibo da transação aprovada e vinculada a este pedido. */
export async function emailReciboStripe(stripe: Stripe, pedido: Pedido) {
  const ref = pedido.provider_payment_id;
  if (!ref || pedido.status !== "paid" || !recebeEbook(pedido.produto)) return null;
  if (ref.startsWith("pi_")) {
    const pi = await stripe.paymentIntents.retrieve(ref, { expand: ["latest_charge"] });
    if (pi.id !== ref || pi.status !== "succeeded" || pi.metadata["pedido_id"] !== pedido.id) return null;
    const charge = typeof pi.latest_charge === "object" ? pi.latest_charge : null;
    return emailParaEbook(pi.receipt_email ?? "") ??
      (charge?.paid && charge.payment_intent === ref ? emailParaEbook(charge.receipt_email ?? "") : null);
  }
  if (ref.startsWith("sub_")) {
    const sub = await stripe.subscriptions.retrieve(ref, { expand: ["latest_invoice"] });
    if (sub.id !== ref || sub.metadata["pedido_id"] !== pedido.id) return null;
    const invoice = typeof sub.latest_invoice === "object" ? sub.latest_invoice : null;
    if (invoice?.status !== "paid" || invoice.billing_reason !== "subscription_create" || invoice.amount_paid <= 0) return null;
    return emailParaEbook(invoice.customer_email ?? "");
  }
  return null;
}

/** Corrige a fila antiga sem alterar o cadastro, a data de envio ou os pedidos. */
export async function recuperarRecibosEbook() {
  const secret = process.env["STRIPE_SECRET_KEY"];
  if (!secret) return;
  const { supabaseAdmin } = await import("../integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("envios_ebook")
    .select("id,email,pedidos!inner(id,status,produto,provider_payment_id)")
    .eq("status", "agendado").like("email", "%.sem-email").order("pago_em").limit(8);
  if (error) throw new Error("Não foi possível consultar os recibos pendentes.");
  if (!data?.length) return;
  const StripeClient = (await import("stripe")).default;
  const stripe = new StripeClient(secret, { apiVersion: "2026-07-29.dahlia", maxNetworkRetries: 1, timeout: 8000 });
  for (const linha of data) {
    if (!ehEmailDeReserva(linha.email)) continue;
    const alterar = (dados: {email: string} | {status: string; erro: string}) =>
      supabaseAdmin.from("envios_ebook").update(dados).eq("id", linha.id)
        .eq("status", "agendado").eq("email", linha.email);
    try {
      const email = await emailReciboStripe(stripe, linha.pedidos);
      const resultado = email
        ? await alterar({ email })
        : await alterar({ status: "bloqueado", erro: "Sem e-mail de recibo confirmado no Stripe." });
      if (resultado.error?.code === "23505") {
        const duplicado = await alterar({ status: "bloqueado", erro: "O recibo já possui um envio registado." });
        if (duplicado.error) throw duplicado.error;
      } else if (resultado.error) throw resultado.error;
    } catch {
      console.warn("ebook-cron: consulta do recibo adiada");
    }
  }
}
