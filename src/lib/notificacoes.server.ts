// Avisos no Telegram do administrador para cada mudança de transação.
import { dadosNotificacao, nomePaisNotificacao } from './dados-notificacao';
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

export async function notificarTransacao(pedidoId: string, tipo: Tipo) {
  try {
    const lovableKey = process.env["LOVABLE_API_KEY"];
    const telegramKey = process.env["TELEGRAM_API_KEY"];
    if (!lovableKey || !telegramKey) return;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: p } = await supabaseAdmin
      .from("pedidos")
      .select("id, email, nome, produto, metodo, total, itens, raw_payload, utm_campaign")
      .eq("id", pedidoId)
      .maybeSingle();
    if (!p) return;
    const atribuicao = dadosNotificacao(p.raw_payload, p.utm_campaign);
    const moeda = (p.raw_payload as { moeda_cobranca?: string } | null)?.moeda_cobranca ?? "BRL";
    const valor = new Intl.NumberFormat(({ EUR: "pt-PT", USD: "en-US", CAD: "en-CA" } as Record<string, string>)[moeda] ?? "pt-BR", { style: "currency", currency: moeda }).format(p.total / 100);
    const email = ehEmailDeReserva(p.email) ? "sem e-mail" : p.email;
    const linhas = [
      tipo === "aprovada" ? "✅ <b>Transação APROVADA</b>" : tipo === "falhou" ? "❌ <b>Transação RECUSADA</b>" : "⏳ <b>Transação pendente</b>",
      `💰 ${escapar(valor)}`,
      `📦 ${escapar(nomeProduto(p.produto))}${p.itens?.length ? ` (${escapar(p.itens.join(", "))})` : ""}`,
      `👤 ${escapar(p.nome ?? "-")} · ${escapar(email)}`,
      `🎯 Campanha: ${escapar(atribuicao.campanha ?? 'Não identificada')}`,
      `📣 Campanha do anúncio: ${escapar(atribuicao.anuncio ?? 'Não informada no link')}`,
      `🌍 País do visitante: ${escapar(nomePaisNotificacao(atribuicao.pais))}`,
      `💳 ${escapar(p.metodo ?? "-")}`,
      `🆔 <code>${p.id}</code>`,
    ];
    const headers = cabecalhos(lovableKey, telegramKey);
    const chatId = await descobrirChatId(headers);
    if (!chatId) return;
    const res = await fetch(`${GATEWAY_URL}/sendMessage`, {
      method: "POST",
      headers,
      body: JSON.stringify({ chat_id: chatId, text: linhas.join("\n"), parse_mode: "HTML" }),
    });
    if (!res.ok) console.error(`Telegram [${res.status}]: ${await res.text()}`);
  } catch (e) {
    console.error("Falha ao notificar no Telegram:", e);
  }
}
