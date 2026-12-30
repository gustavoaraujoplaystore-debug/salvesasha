import type { PedidoAviso } from "./notificacoes.server";
/**
 * Envio server-side de conversões: Meta Conversions API (CAPI) e Utmify.
 * O mesmo `event_id` do pedido é usado no Pixel (browser) e na CAPI (servidor),
 * o que faz o Meta deduplicar as duas ocorrências da mesma venda.
 */

import { SITE_PUBLICO } from "./site-publico";
import { EUR_PARA_BRL } from "./moedas";
import { ehGorjeta } from "./produto-gorjeta";
import { moedaDoEvento, paginaDaCampanha, pixelDaCampanha } from "./pixels";

type PedidoTracking = {
  id: string;
  event_id: string;
  email: string;
  nome: string | null;
  status: string;
  metodo: string | null;
  produto: string;
  upsell: string | null;
  total: number;
  itens?: string[] | null;
  contribuicao: number | null;
  preco_principal: number | null;
  fbp: string | null;
  fbc: string | null;
  client_ip: string | null;
  client_user_agent: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  created_at: string;
  pago_em: string | null;
  meta_enviado_em: string | null;
  utmify_enviado_em: string | null;
  raw_payload?: { campanha?: string | null; moeda_cobranca?: string | null } | null;
};

const COLUNAS =
  "id, event_id, email, nome, status, metodo, produto, upsell, itens, total, contribuicao, preco_principal, fbp, fbc, client_ip, client_user_agent, utm_source, utm_medium, utm_campaign, utm_content, utm_term, created_at, pago_em, meta_enviado_em, utmify_enviado_em, raw_payload";

/** Campana registada no pedido: "shamila", "betty", "scarlett", ... */
export function campanhaDoPedido(pedido: PedidoTracking) {
  const campanha = pedido.raw_payload?.campanha;
  return typeof campanha === "string" ? campanha : "";
}

async function sha256(valor: string) {
  const bytes = new TextEncoder().encode(valor.trim().toLowerCase());
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function nomeSeparado(nome: string | null) {
  if (!nome) return { fn: undefined as string | undefined, ln: undefined as string | undefined };
  const partes = nome.trim().split(/\s+/);
  return { fn: partes[0], ln: partes.length > 1 ? partes.slice(1).join(" ") : undefined };
}

/** Meta Conversions API — evento Purchase com event_id compartilhado com o Pixel. */
async function enviarMetaPurchase(pedido: PedidoTracking) {
  // Campanhas usam o mesmo pixel que a página mostrou ao visitante; o resto usa o pixel principal.
  const ehDoacao = ehGorjeta(pedido.produto);
  const campanha = campanhaDoPedido(pedido);
  const moedaDoacao = moedaDoEvento(ehDoacao, pedido.itens, pedido.raw_payload?.moeda_cobranca);
  const pixelId = ehDoacao ? pixelDaCampanha(campanha) : process.env["META_PIXEL_ID"];
  const token = process.env["META_CAPI_ACCESS_TOKEN"];
  if (!pixelId || !token) return false;

  const { fn, ln } = nomeSeparado(pedido.nome);
  const userData: Record<string, unknown> = { em: [await sha256(pedido.email)] };
  if (fn) userData["fn"] = [await sha256(fn)];
  if (ln) userData["ln"] = [await sha256(ln)];
  if (pedido.fbp) userData["fbp"] = pedido.fbp;
  if (pedido.fbc) userData["fbc"] = pedido.fbc;
  if (pedido.client_ip) userData["client_ip_address"] = pedido.client_ip;
  if (pedido.client_user_agent) userData["client_user_agent"] = pedido.client_user_agent;

  const origin = new URL(process.env["PUBLIC_URL"] || SITE_PUBLICO).origin;
  const body = {
    data: [
      {
        event_name: "Purchase",
        event_time: Math.floor(new Date(pedido.pago_em ?? Date.now()).getTime() / 1000),
        event_id: pedido.event_id,
        event_source_url: `${origin}${ehDoacao ? paginaDaCampanha(campanha) : "/obrigado"}`,
        action_source: "website",
        user_data: userData,
        custom_data: {
          currency: moedaDoacao,
          value: Number((pedido.total / 100).toFixed(2)),
          content_type: "product",
          content_ids: [ehDoacao ? "21-dias-com-deus" : pedido.produto, ...(pedido.upsell ? [pedido.upsell] : [])],
          order_id: pedido.id,
        },
      },
    ],
  };

  const res = await fetch(`https://graph.facebook.com/v21.0/${pixelId}/events?access_token=${token}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    console.error("Meta CAPI erro:", res.status, await res.text());
    return false;
  }
  return true;
}

/** Utmify — API de credenciais (pedidos). */
async function enviarUtmify(pedidoOriginal: PedidoTracking, status: "waiting_payment" | "paid") {
  const token = process.env["UTMIFY_API_TOKEN"];
  if (!token) return false;
  // As campanhas apresentam EUR/USD; a Utmify recebe o equivalente em BRL.
  const pedido: PedidoTracking =
    ehGorjeta(pedidoOriginal.produto) && ((pedidoOriginal.itens ?? []).includes("usd") || (pedidoOriginal.itens ?? []).includes("eur"))
      ? {
          ...pedidoOriginal,
          total: Math.round(pedidoOriginal.total * ((pedidoOriginal.itens ?? []).includes("eur") ? EUR_PARA_BRL : 5.5)),
          contribuicao: Math.round((pedidoOriginal.contribuicao ?? 0) * ((pedidoOriginal.itens ?? []).includes("eur") ? EUR_PARA_BRL : 5.5)),
        }
      : pedidoOriginal;

  const iso = (d: string | null) =>
    d ? new Date(d).toISOString().replace("T", " ").slice(0, 19) : null;

  const produtos = [
    {
      id: pedido.produto,
      name: "21 Dias Mais Perto de Deus",
      planId: null,
      planName: null,
      quantity: 1,
      priceInCents: pedido.preco_principal ?? pedido.total,
    },
  ];
  if (pedido.upsell) {
    produtos.push({
      id: pedido.upsell,
      name: pedido.upsell === "oracao30" ? "30 Dias de Oração" : "Diário de Gratidão e Reflexão",
      planId: null,
      planName: null,
      quantity: 1,
      priceInCents: pedido.upsell === "oracao30" ? 1490 : 990,
    });
  }
  if ((pedido.contribuicao ?? 0) > 0) {
    produtos.push({
      id: "contribuicao",
      name: "Contribuição voluntária",
      planId: null,
      planName: null,
      quantity: 1,
      priceInCents: pedido.contribuicao ?? 0,
    });
  }

  const payload = {
    orderId: pedido.id,
    platform: "21DiasMaisPertoDeDeus",
    paymentMethod: pedido.metodo === "mercadopago" ? "pix" : "credit_card",
    status,
    createdAt: iso(pedido.created_at),
    approvedDate: status === "paid" ? iso(pedido.pago_em ?? new Date().toISOString()) : null,
    refundedAt: null,
    customer: {
      name: pedido.nome ?? pedido.email,
      email: pedido.email,
      phone: null,
      document: null,
      // A Utmify rejeita o pedido (400) quando customer.ip vem nulo.
      ip: pedido.client_ip ?? "0.0.0.0",
    },
    products: produtos,
    trackingParameters: {
      src: null,
      sck: null,
      utm_source: pedido.utm_source,
      utm_medium: pedido.utm_medium,
      utm_campaign: pedido.utm_campaign,
      utm_content: pedido.utm_content,
      utm_term: pedido.utm_term,
    },
    commission: {
      totalPriceInCents: pedido.total,
      gatewayFeeInCents: 0,
      userCommissionInCents: pedido.total,
    },
    isTest: false,
  };

  const res = await fetch("https://api.utmify.com.br/api-credentials/orders", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-token": token },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    console.error("Utmify erro:", res.status, await res.text());
    return false;
  }
  return true;
}

/** Mantém o aviso pendente ativo após a resposta, sem bloquear o Stripe. */
export async function agendarPedidoCriado(pedidoId: string, criado?: PedidoAviso, aviso?: Promise<boolean>) {
  const tarefa = rastrearPedidoCriado(pedidoId, criado, aviso).catch(() => {
    console.error("Falha ao notificar pedido pendente", pedidoId);
  });
  try {
    const { waitUntil } = await import("cloudflare:workers");
    waitUntil(tarefa);
  } catch {
    // Local execution without a Workers request context.
    await tarefa;
  }
}

export async function rastrearPedidoCriado(pedidoId: string, criado?: PedidoAviso, aviso?: Promise<boolean>) {
  const telegram = async () => {
    if (!aviso || !(await aviso)) await (await import("./notificacoes.server")).notificarTransacao(pedidoId, "pendente", criado);
  };
  await Promise.all([telegram(), rastrearUtmPendente(pedidoId)]);
}

async function rastrearUtmPendente(pedidoId: string) {
  if (!process.env["UTMIFY_API_TOKEN"]) return;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.from("pedidos").select(COLUNAS).eq("id", pedidoId).maybeSingle();
    if (!data) return;
    await enviarUtmify(data as unknown as PedidoTracking, "waiting_payment");
  } catch (e) {
    console.error("rastrearPedidoCriado:", e);
  }
}

/** Envia a venda confirmada para Meta CAPI e Utmify (idempotente). */
export async function rastrearVendaAprovada(pedidoId: string, pedidoAtual?: PedidoAviso) {
  await (await import("./notificacoes.server")).notificarTransacao(pedidoId, "aprovada", pedidoAtual);
  try {
    await (await import("./envio-ebook.server")).registarEnvioEbook(pedidoId);
  } catch (e) {
    console.error("registarEnvioEbook:", e);
  }
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.from("pedidos").select(COLUNAS).eq("id", pedidoId).maybeSingle();
    if (!data) return;
    const pedido = data as unknown as PedidoTracking;

    const update: { meta_enviado_em?: string; utmify_enviado_em?: string } = {};
    // Cada envio é isolado: falha em um não pode impedir o outro nem derrubar o handler.
    if (!pedido.meta_enviado_em) {
      try {
        if (await enviarMetaPurchase(pedido)) update.meta_enviado_em = new Date().toISOString();
      } catch (e) {
        console.error("Meta CAPI exceção:", e);
      }
    }
    if (!pedido.utmify_enviado_em) {
      try {
        if (await enviarUtmify(pedido, "paid")) update.utmify_enviado_em = new Date().toISOString();
      } catch (e) {
        console.error("Utmify exceção:", e);
      }
    }

    if (Object.keys(update).length > 0) {
      await supabaseAdmin.from("pedidos").update(update).eq("id", pedidoId);
    }
  } catch (e) {
    console.error("rastrearVendaAprovada:", e);
  }
}
