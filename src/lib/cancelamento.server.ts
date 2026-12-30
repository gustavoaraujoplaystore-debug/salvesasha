import type Stripe from "stripe";
import { enviarTelegram, completarResumo } from "./telegram-aviso.server";

export function tituloCancelamento(event: Stripe.Event) {
  if (event.type === "customer.subscription.deleted") return "🔴 Assinatura encerrada";
  if (event.type !== "customer.subscription.updated") return null;
  const sub = event.data.object;
  const antes = event.data.previous_attributes;
  if (!antes || sub.status === "canceled" || sub.status === "incomplete_expired") return null;
  const mudou = (antes.cancel_at_period_end === false && sub.cancel_at_period_end) ||
    ("cancel_at" in antes && sub.cancel_at && antes.cancel_at !== sub.cancel_at);
  if (!mudou) return null;
  const data = sub.cancel_at
    ? new Date(sub.cancel_at * 1000).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })
    : "o fim do período";
  return "🗓️ Cancelamento agendado para " + data;
}

export async function avisarCancelamento(event: Stripe.Event, stripeKey: string) {
  const titulo = tituloCancelamento(event);
  if (!titulo || event.livemode !== /^(sk|rk)_live_/.test(stripeKey)) return true;
  const token = process.env["TELEGRAM_BOT_TOKEN"]?.trim();
  const chat = process.env["TELEGRAM_CHAT_ID"]?.trim();
  if (!token || !chat || !/^[1-9]\d*$/.test(chat)) return false;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const tabela = () => supabaseAdmin.from("avisos_cancelamento");
  const evento = event.id;
  const reservado_em = new Date().toISOString();
  const { error } = await tabela().insert({ evento, reservado_em });
  if (error) {
    if (error.code !== "23505") return false;
    const limite = new Date(Date.now() - 120000).toISOString();
    const reserva = await tabela().update({ reservado_em }).eq("evento", evento)
      .is("enviado_em", null).lt("reservado_em", limite).select("evento");
    if (reserva.error) return false;
    if (!reserva.data.length) {
      const anterior = await tabela().select("enviado_em").eq("evento", evento).maybeSingle();
      return !!anterior.data?.enviado_em;
    }
  }
  const registro = () => tabela().delete().eq("evento", evento).eq("reservado_em", reservado_em).is("enviado_em", null);
  const aviso = { token, chat, texto: titulo, tipo: "cancelamento" };
  let mensagem: number | undefined;
  try {
    mensagem = await enviarTelegram(aviso);
  } catch {
    await registro();
    return false;
  }
  const salvo = await tabela().update({ enviado_em: new Date().toISOString() })
    .eq("evento", evento).eq("reservado_em", reservado_em);
  if (salvo.error) console.error("Aviso enviado, falha ao registrar confirmação");
  if (mensagem) {
    const tarefa = completarResumo(aviso, mensagem, stripeKey);
    try {
      const { waitUntil } = await import("cloudflare:workers");
      waitUntil(tarefa);
    } catch { await tarefa; }
  }
  return true;
}
