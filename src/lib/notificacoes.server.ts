import { enviarTelegram, completarResumo } from "./telegram-aviso.server";
import type { Tables } from "@/integrations/supabase/types";
export type PedidoAviso = Pick<Tables<"pedidos">, "id" | "email" | "nome" | "produto" | "upsell" | "metodo" | "total" | "itens" | "raw_payload" | "utm_campaign" | "gateway_session_id">;
// Avisos no Telegram do administrador para cada mudança de transação.
import { dadosNotificacao, nomePaisNotificacao, ofertaNotificacao, recusaNotificacao, assinaturaNotificacao } from './dados-notificacao';
import { ehEmailDeReserva, nomeProduto } from "./produto-gorjeta";
const GATEWAY_URL = "https://connector-gateway.lovable.dev/telegram";

type Tipo = "pendente" | "aprovada" | "falhou";

function cabecalhos(lovableKey: string, telegramKey: string) {
  return {
    Authorization: `Bearer ${lovableKey}`,
    "X-Connection-Api-Key": telegramKey,
    "Content-Type": "application/json",
  };
}

async function descobrirChatId(headers: Record<string, string>) {
  const fixo = process.env["TELEGRAM_CHAT_ID"];
  if (fixo) return fixo;
  // Sem chat definido: usa a última conversa privada que falou com o bot.
  const res = await fetch(`${GATEWAY_URL}/getUpdates`, { method: "POST", headers, body: "{}" });
  if (!res.ok) return null;
  const json = (await res.json()) as { result?: { message?: { chat?: { id: number; type: string } } }[] };
  const chats = (json.result ?? []).map((u) => u.message?.chat).filter((c) => c?.type === "private");
  const ultimo = chats.at(-1);
  return ultimo ? String(ultimo.id) : null;
}

function escapar(texto: string) {
  return texto.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export async function notificarTransacao(pedidoId: string, tipo: Tipo, criado?: PedidoAviso, aceito?: () => void) {
  try {
    const lovableKey = process.env["LOVABLE_API_KEY"];
    const telegramKey = process.env["TELEGRAM_API_KEY"];
    const botToken = process.env["TELEGRAM_BOT_TOKEN"]?.trim();
    const destino = process.env["TELEGRAM_CHAT_ID"]?.trim();
    if (botToken && (!/^\d+:[A-Za-z0-9_-]+$/.test(botToken) || !destino || !/^[1-9]\d*$/.test(destino))) return;
    if (!botToken && (!lovableKey || !telegramKey)) return;
    let p = criado?.id === pedidoId ? criado : null;
    if (!p) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: registro } = await supabaseAdmin
        .from("pedidos")
        .select("id, email, nome, produto, upsell, metodo, total, itens, raw_payload, utm_campaign, gateway_session_id")
        .eq("id", pedidoId)
        .maybeSingle();
      p = registro;
    }
    if (!p) return;
    const atribuicao = dadosNotificacao(p.raw_payload, p.utm_campaign);
    const oferta = ofertaNotificacao(p.raw_payload);
    const recusa = recusaNotificacao(p.raw_payload);
    const assinatura = assinaturaNotificacao(p.raw_payload, p.gateway_session_id);
    const moeda = (p.raw_payload as { moeda_cobranca?: string } | null)?.moeda_cobranca ?? "BRL";
    const valor = new Intl.NumberFormat(({ EUR: "pt-PT", USD: "en-US", CAD: "en-CA" } as Record<string, string>)[moeda] ?? "pt-BR", { style: "currency", currency: moeda }).format(p.total / 100);
    const email = ehEmailDeReserva(p.email) ? "sem e-mail" : p.email;
    const linhas = [
      tipo === "aprovada" ? "✅ <b>Transação APROVADA</b>" : tipo === "falhou" ? "❌ <b>Transação RECUSADA</b>" : "⏳ <b>Transação pendente</b>",
      `💰 ${escapar(valor)}`,
      ...(assinatura ? [
        `🔁 Tipo: ${assinatura.mensal ? 'Assinatura mensal' : 'Assinatura (frequência não registada)'}`,
        ...(assinatura.renovacao ? ['🔄 Cobrança: Renovação mensal'] : []),
      ] : []),
      `📦 ${escapar(nomeProduto(p.produto))}${p.itens?.length ? ` (${escapar(p.itens.join(", "))})` : ""}`,
      ...(oferta.adicional ? [
        `🛍️ Oferta: ${oferta.tipo === 'order_bump' ? 'Order bump' : oferta.tipo === 'upsell' ? 'Upsell' : 'Apoio extra (tipo não registado)'}`,
        `🤝 Beneficiário(s): ${escapar(oferta.destinatarios.join(', ') || 'Não identificado')}`,
      ] : []),
      ...(p.upsell && p.upsell !== 'none' ? [`🛍️ Upsell incluído: ${escapar(nomeProduto(p.upsell))}`] : []),
      ...(['oracao30', 'diario'].includes(p.produto) ? [`🛍️ Oferta: Upsell (${escapar(nomeProduto(p.produto))})`] : []),
      `👤 ${escapar(p.nome ?? "-")} · ${escapar(email)}`,
      `🎯 Campanha: ${escapar(atribuicao.campanha ?? 'Não identificada')}`,
      `📣 Campanha do anúncio: ${escapar(atribuicao.anuncio ?? 'Não informada no link')}`,
      `🌍 País do visitante: ${escapar(nomePaisNotificacao(atribuicao.pais))}`,
      `💳 ${escapar(p.metodo ?? "-")}`,
      ...(tipo === 'falhou' ? [
        `⚠️ Motivo da recusa: ${escapar(recusa.motivo)}`,
        ...(recusa.codigo ? [`🔎 Código Stripe: <code>${escapar(recusa.codigo)}</code>`] : []),
      ] : []),
      `🆔 <code>${p.id}</code>`,
    ];
    const headers = botToken ? { "Content-Type": "application/json" } : cabecalhos(lovableKey ?? "", telegramKey ?? "");
    const chatId = botToken ? destino : await descobrirChatId(headers);
    if (!chatId) return;
    async function enviarAviso() {
      if (botToken && destino) {
        const aviso = { tipo, token: botToken, chat: destino, texto: linhas.join("\n"), html: true };
        const id = await enviarTelegram(aviso);
        if (id) aceito?.();
        if (id && tipo !== "pendente" && assinatura && p?.metodo === "stripe") {
          await completarResumo(aviso, id, process.env["STRIPE_SECRET_KEY"] ?? "");
        }
        return;
      }
      if (tipo !== "pendente" && assinatura && p?.metodo === "stripe" && destino && chatId === destino) {
        const { resumoAssinaturas } = await import("./resumo-assinaturas.server");
        const resumo = await resumoAssinaturas(process.env["STRIPE_SECRET_KEY"] ?? "");
        linhas.push("", ...resumo.map(escapar));
      }
      const res = await fetch(`${GATEWAY_URL}/sendMessage`, {
        method: "POST",
        headers,
        body: JSON.stringify({ chat_id: chatId, text: linhas.join("\n"), parse_mode: "HTML" }),
      });
      if (!res.ok) console.error(`Telegram [${res.status}]`);
      else if (aceito && (await res.json() as { ok?: boolean }).ok) aceito();
    }
    if (!assinatura || tipo === "pendente") return await enviarAviso();
    const tarefa = enviarAviso().catch(() => console.error("Falha ao enviar aviso de assinatura"));
    try {
      const { waitUntil } = await import("cloudflare:workers");
      waitUntil(tarefa);
    } catch {
      await tarefa;
    }
  } catch {
    console.error("Falha ao notificar no Telegram");
  }
}
