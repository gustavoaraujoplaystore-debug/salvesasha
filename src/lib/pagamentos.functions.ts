import { SITE_PUBLICO } from "./site-publico";
import { createServerFn } from "@tanstack/react-start";
import { PRODUTO_GORJETA, ehEmailDeReserva, ehGorjeta, emailDeReserva, nomeProduto, utmDaCampanha } from "./produto-gorjeta";
import { getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import type Stripe from "stripe";
import { CATALOGO, liberadosPor, precoCentavos, type ProdutoId } from "@/content/produtos";
import { MOEDAS_CAMPANHA, eMoedaCampanha, metodosPagamentoCampanha, type MoedaCampanha } from "@/lib/moedas";

import { PAISES_CAMPANHA, idiomaDoAcesso, paisDoPedido, resolverPaisCampanha, moedaDoPais, type PaisCampanha } from "@/lib/pais-campanha";
import { codigoPaisNotificacao, tipoOfertaDaCampanha } from './dados-notificacao';

const PRECO_BASE = 1990; // centavos
const PRECO_UPSELL_1 = 1490;
const PRECO_UPSELL_2 = 990;

/**
 * Nome que a Stripe mostra ao cliente (recibo, extrato e painel).
 * Vale para todas as cobranças: checkout, complementos e doações.
 */
const NOME_PRODUTO_STRIPE = "21 Dias com Deus";

const checkoutInput = z.object({
  email: z
    .string()
    .transform((v) => v.trim().toLowerCase())
    .refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), { message: "E-mail inválido" }),
  nome: z.string().min(2).max(120).optional(),
  produto: z.enum(["21dias", "oracao30", "bonus7", "diario"]).default("21dias"),
  /** Itens escolhidos na vitrine do checkout. O preço vem sempre do catálogo. */
  itens: z.array(z.enum(["21dias", "caixinha"])).min(1).max(2).default(["21dias"]),
  contribuicao: z.number().int().min(0).max(100000).default(0),
  upsell: z.enum(["none", "oracao30", "diario"]).default("none"),
  /** Repetir a mesma tentativa não pode criar outro pedido ou outra cobrança. */
  chaveIdempotencia: z.string().uuid().optional(),
  utm_source: z.string().max(120).optional(),
  utm_medium: z.string().max(120).optional(),
  utm_campaign: z.string().max(120).optional(),
  utm_content: z.string().max(120).optional(),
  utm_term: z.string().max(120).optional(),
  fbp: z.string().max(200).optional(),
  fbc: z.string().max(400).optional(),
});

function itensUnicos(itens: ProdutoId[]): ProdutoId[] {
  return [...new Set(itens)];
}

async function dadosDoNavegador() {
  try {
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    const ip =
      getRequestHeader("cf-connecting-ip") ||
      getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ||
      null;
    return { ip, ua: getRequestHeader("user-agent") ?? null };
  } catch {
    return { ip: null, ua: null };
  }
}

async function carregarSupabaseAdmin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

function totalPedido(data: z.infer<typeof checkoutInput>) {
  let total = precoCentavos(itensUnicos(data.itens));
  if (data.upsell === "oracao30") total += PRECO_UPSELL_1;
  if (data.upsell === "diario") total += PRECO_UPSELL_2;
  total += data.contribuicao;
  return total;
}

async function criarPedidoInicial(data: z.infer<typeof checkoutInput>, metodo: "stripe" | "mercadopago") {
  const supabaseAdmin = await carregarSupabaseAdmin();
  const itens = itensUnicos(data.itens);
  const total = totalPedido(data);
  const chave = data.chaveIdempotencia ?? null;

  async function buscarExistente() {
    if (!chave) return null;
    const { data: existente, error } = await supabaseAdmin
      .from("pedidos")
      .select("id, email, total, itens, upsell, status")
      .eq("idempotency_key", chave)
      .maybeSingle();
    if (error) throw new Error("Não foi possível verificar a tentativa anterior.");
    if (!existente) return null;
    const mesmosItens = JSON.stringify(existente.itens ?? []) === JSON.stringify(itens);
    const mesmoUpsell = (existente.upsell ?? "none") === data.upsell;
    if (
      existente.email !== data.email ||
      existente.total !== total ||
      !mesmosItens ||
      !mesmoUpsell
    ) {
      throw new Error("Os dados mudaram. Volta ao início para criar uma nova tentativa.");
    }
    if (existente.status === "paid") throw new Error("Este pedido já foi confirmado.");
    return existente.id;
  }

  // O índice único pedidos_idempotency_key_unique arbitra tentativas simultâneas. Ler só em 23505.

  const navegador = await dadosDoNavegador();
  const { data: pedido, error } = await supabaseAdmin
    .from("pedidos")
    .insert({
      email: data.email.toLowerCase().trim(),
      nome: data.nome ?? null,
      status: "pending",
      metodo,
      // Produto principal do pedido (compatibilidade com o histórico).
      produto: itens.includes("21dias") ? "21dias" : (itens[0] ?? data.produto),
      raw_payload: { pais_visitante: codigoPaisNotificacao(getRequestHeader('cf-ipcountry')) },
      itens,
      idempotency_key: chave,
      upsell: data.upsell === "none" ? null : data.upsell,
      preco_principal: precoCentavos(itens),
      contribuicao: data.contribuicao,
      total,
      utm_source: data.utm_source ?? null,
      utm_medium: data.utm_medium ?? null,
      utm_campaign: data.utm_campaign ?? null,
      utm_content: data.utm_content ?? null,
      utm_term: data.utm_term ?? null,
      fbp: data.fbp ?? null,
      fbc: data.fbc ?? null,
      client_ip: navegador.ip,
      client_user_agent: navegador.ua,
    })
    .select("id, email, nome, produto, upsell, metodo, total, itens, raw_payload, utm_campaign, gateway_session_id")
    .single();
  if (error?.code === "23505") {
    const repetido = await buscarExistente();
    if (repetido) return repetido;
  }
  if (error || !pedido) throw new Error(`Erro ao criar pedido: ${error?.message ?? "desconhecido"}`);
  const { agendarPedidoCriado } = await import("./tracking.server");
  await agendarPedidoCriado(pedido.id, pedido);
  return pedido.id;
}

async function criarAcessosAposPagamento(
  email: string,
  produto: string,
  upsell: string | null,
  pedidoId: string,
  itens?: string[] | null,
) {
  const supabaseAdmin = await carregarSupabaseAdmin();
  // Doações não liberam nenhum produto.
  const base =
    ehGorjeta(produto)
      ? []
      : liberadosPor(itens && itens.length > 0 ? itens : [produto]);
  const acessos: { email: string; produto: string; pedido_id: string }[] = base.map((p) => ({
    email,
    produto: p,
    pedido_id: pedidoId,
  }));
  if (produto === "oracao30" || upsell === "oracao30") {
    acessos.push({ email, produto: "oracao30", pedido_id: pedidoId });
  }
  if (produto === "diario" || upsell === "diario") {
    acessos.push({ email, produto: "diario", pedido_id: pedidoId });
  }

  const unicos = new Map<string, { email: string; produto: string; pedido_id: string }>();
  for (const a of acessos) unicos.set(`${a.email}|${a.produto}`, a);

  for (const a of unicos.values()) {
    const { data: existe } = await supabaseAdmin
      .from("acessos")
      .select("id")
      .eq("email", a.email)
      .eq("produto", a.produto)
      .maybeSingle();
    if (!existe) {
      await supabaseAdmin.from("acessos").insert(a);
    }
  }
}

export async function marcarPedidoPago(
  pedidoId: string,
  payload: { gateway_id?: string; gateway_session_id?: string; gateway_link?: string },
) {
  const supabaseAdmin = await carregarSupabaseAdmin();
  const { data: pedido, error } = await supabaseAdmin
    .from("pedidos")
    .update({
      status: "paid",
      provider_payment_id: payload.gateway_id ?? null,
      ...(payload.gateway_session_id !== undefined ? { gateway_session_id: payload.gateway_session_id } : {}),
      ...(payload.gateway_link !== undefined ? { gateway_link: payload.gateway_link } : {}),
      pago_em: new Date().toISOString(),
    })
    .eq("id", pedidoId)
    .eq("status", "pending")
    .select("id, email, nome, produto, upsell, metodo, total, itens, raw_payload, utm_campaign, gateway_session_id")
    .single();
  if (error || !pedido) return null;
  await criarAcessosAposPagamento(pedido.email, pedido.produto, pedido.upsell, pedido.id, pedido.itens);

  const { rastrearVendaAprovada } = await import("./tracking.server");
  await rastrearVendaAprovada(pedido.id, pedido);
  const { id, email, produto, upsell, itens } = pedido;
  return { id, email, produto, upsell, itens };
}

/** Cartão dentro do site: cria um PaymentIntent e devolve o client_secret + chave publicável. */
export const criarPagamentoCartao = createServerFn({ method: "POST" })
  .inputValidator((input) => checkoutInput.parse(input))
  .handler(async ({ data }) => {
    const Stripe = (await import("stripe")).default;
    const stripeSecret = process.env["STRIPE_SECRET_KEY"];
    const publishableKey = process.env["STRIPE_PUBLISHABLE_KEY"];
    if (!stripeSecret) throw new Error("Stripe não configurado.");
    if (!publishableKey) throw new Error("Chave publicável da Stripe não configurada.");
    const stripe = new Stripe(stripeSecret, { apiVersion: "2026-07-29.dahlia" });

    const pedidoId = await criarPedidoInicial(data, "stripe");
    const total = totalPedido(data);
    const chaveOperacao = data.chaveIdempotencia ?? pedidoId;

    const customer = await stripe.customers.create(
      data.nome ? { email: data.email.toLowerCase().trim(), name: data.nome } : { email: data.email.toLowerCase().trim() },
      { idempotencyKey: `checkout-cliente:${chaveOperacao}` },
    );

    const intent = await stripe.paymentIntents.create({
      amount: total,
      currency: "brl",
      customer: customer.id,
      setup_future_usage: "off_session",
      receipt_email: data.email.toLowerCase().trim(),
      description: NOME_PRODUTO_STRIPE,
      payment_method_types: ["card"],
      metadata: {
        pedido_id: pedidoId,
        produto: NOME_PRODUTO_STRIPE,
        itens: itensUnicos(data.itens).join(","),
        upsell: data.upsell,
        contribuicao: String(data.contribuicao),
      },
    }, { idempotencyKey: `checkout-pagamento:${chaveOperacao}` });


    const supabaseAdmin = await carregarSupabaseAdmin();
    await supabaseAdmin
      .from("pedidos")
      .update({ gateway_session_id: intent.id, provider_payment_id: intent.id })
      .eq("id", pedidoId);

    return {
      clientSecret: intent.client_secret,
      publishableKey,
      pedidoId,
      totalCentavos: total,
    };
  });

/** Consulta o status de um pedido (usado após confirmar o cartão no site). */
export const consultarStatusPedido = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ pedidoId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const supabaseAdmin = await carregarSupabaseAdmin();
    const { data: pedido } = await supabaseAdmin
      .from("pedidos")
      .select("id, status, produto, total, itens, raw_payload, utm_campaign")
      .eq("id", data.pedidoId)
      .maybeSingle();
    if (!pedido) return { status: "unknown" as const };
    const payload = pedido.raw_payload as { moeda_cobranca?: unknown; campanha?: unknown } | null;
    const moedaBruta = payload?.moeda_cobranca ?? pedido.itens?.[0];
    const detalhes = {
      produto: pedido.produto,
      total: pedido.total,
      campanha: typeof payload?.campanha === "string" ? payload.campanha : pedido.utm_campaign,
      ...(eMoedaCampanha(moedaBruta) ? { moeda: moedaBruta } : {}),
    };
    if (pedido.status === "pending") {
      try {
        return { status: await sincronizarPedidoStripePorId(data.pedidoId), ...detalhes };
      } catch {
        return { status: pedido.status, ...detalhes };
      }
    }
    return { status: pedido.status, ...detalhes };
  });

export const criarCheckoutStripe = createServerFn({ method: "POST" })
  .inputValidator((input) => checkoutInput.parse(input))
  .handler(async ({ data }) => {
    const Stripe = (await import("stripe")).default;
    const stripeSecret = process.env["STRIPE_SECRET_KEY"];
    if (!stripeSecret) throw new Error("Stripe não configurado.");
    const stripe = new Stripe(stripeSecret, { apiVersion: "2026-07-29.dahlia" });

    const pedidoId = await criarPedidoInicial(data, "stripe");
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = itensUnicos(data.itens).map(
      (id) => ({
        price_data: {
          currency: "brl",
          product_data: { name: NOME_PRODUTO_STRIPE },
          unit_amount: CATALOGO[id].precoCentavos,
        },
        quantity: 1,
      }),
    );
    if (data.upsell === "oracao30") {
      lineItems.push({
        price_data: {
          currency: "brl",
          product_data: { name: "30 Dias de Oração — complemento" },
          unit_amount: PRECO_UPSELL_1,
        },
        quantity: 1,
      });
    }
    if (data.upsell === "diario") {
      lineItems.push({
        price_data: {
          currency: "brl",
          product_data: { name: "Diário de Gratidão e Reflexão — complemento" },
          unit_amount: PRECO_UPSELL_2,
        },
        quantity: 1,
      });
    }
    if (data.contribuicao > 0) {
      lineItems.push({
        price_data: {
          currency: "brl",
          product_data: {
            name: "Contribuição voluntária para a causa",
            description: "Valor separado do produto e destinado integralmente à causa apoiada.",
          },
          unit_amount: data.contribuicao,
        },
        quantity: 1,
      });
    }

    const origin = new URL(process.env["PUBLIC_URL"] || SITE_PUBLICO).origin;
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: data.email,
      line_items: lineItems,
      locale: "pt-BR",
      payment_method_types: ["card"],
      billing_address_collection: "auto",
      adaptive_pricing: { enabled: false },
      success_url: `${origin}/obrigado?pedido=${pedidoId}`,
      cancel_url: `${origin}/checkout?cancelado=1`,
      metadata: { pedido_id: pedidoId },
    }, { idempotencyKey: `checkout-hospedado:${data.chaveIdempotencia ?? pedidoId}` });

    const supabaseAdmin = await carregarSupabaseAdmin();
    await supabaseAdmin
      .from("pedidos")
      .update({ gateway_session_id: session.id, gateway_link: session.url })
      .eq("id", pedidoId);

    return { url: session.url, pedidoId, totalCentavos: totalPedido(data) };
  });

export const getMeusAcessos = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const email = (context.claims as Record<string, unknown>)["email"] as string | undefined;
    if (!email) throw new Error("E-mail não encontrado na sessão.");
    const { data, error } = await context.supabase.from("acessos").select("produto, created_at").eq("email", email);
    if (error) throw new Error(`Erro ao buscar acessos: ${error.message}`);
    return data ?? [];
  });

export const getProgresso = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("progresso").select("produto, dias").eq("user_id", context.userId);
    if (error) throw new Error(`Erro ao buscar progresso: ${error.message}`);
    return (data ?? []) as { produto: string; dias: number[] }[];
  });

export const salvarProgresso = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ produto: z.enum(["21dias", "bonus7", "oracao30", "diario"]), dias: z.array(z.number().int().min(1).max(366)) }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("progresso")
      .upsert({ user_id: context.userId, produto: data.produto, dias: data.dias }, { onConflict: "user_id, produto" });
    if (error) throw new Error(`Erro ao salvar progresso: ${error.message}`);
    return { ok: true };
  });

export const garantirAcessosAposCadastro = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const email = (context.claims as Record<string, unknown>)["email"] as string | undefined;
    if (!email) throw new Error("E-mail não encontrado na sessão.");
    const supabaseAdmin = await carregarSupabaseAdmin();
    const { data: pedidos, error } = await supabaseAdmin
      .from("pedidos")
      .select("id, produto, upsell, itens")
      .eq("email", email)
      .eq("status", "paid");
    if (error) throw new Error(`Erro ao buscar pedidos: ${error.message}`);
    for (const p of pedidos ?? []) {
      await criarAcessosAposPagamento(email, p.produto, p.upsell, p.id, p.itens);
    }
    return { liberados: pedidos?.length ?? 0 };
  });

export { PRECO_BASE, PRECO_UPSELL_1, PRECO_UPSELL_2 };


type ComplementoId = "oracao30" | "diario" | "gorjeta";

/** Cobra um complemento (ou doação) reaproveitando o cartão do pedido original. */
async function iniciarComplemento(
  pedidoOrigemId: string,
  produto: ComplementoId,
  valorCentavos?: number,
  permitirUmClique = false,
  chaveIdempotencia?: string,
) {
  const Stripe = (await import("stripe")).default;
  const stripeSecret = process.env["STRIPE_SECRET_KEY"];
  const publishableKey = process.env["STRIPE_PUBLISHABLE_KEY"];
  if (!stripeSecret) throw new Error("Stripe não configurado.");
  if (!publishableKey) throw new Error("Chave publicável da Stripe não configurada.");
  const stripe = new Stripe(stripeSecret, { apiVersion: "2026-07-29.dahlia" });
  const supabaseAdmin = await carregarSupabaseAdmin();

  const { data: origem } = await supabaseAdmin
    .from("pedidos")
    .select(
      "id, email, nome, status, provider_payment_id, utm_source, utm_medium, utm_campaign, utm_content, utm_term, fbp, fbc, client_ip, client_user_agent",
    )
    .eq("id", pedidoOrigemId)
    .maybeSingle();
  if (!origem || origem.status !== "paid") {
    throw new Error("Pedido original não encontrado ou ainda não confirmado.");
  }
  const origemPedido = origem;
  const chavePublicavel = publishableKey;

  if (!ehGorjeta(produto)) {
    const { data: jaTem } = await supabaseAdmin
      .from("acessos")
      .select("id")
      .eq("email", origemPedido.email)
      .eq("produto", produto)
      .maybeSingle();
    if (jaTem) return { status: "ja_possui" as const };
  }

  const valor =
    produto === "oracao30"
      ? PRECO_UPSELL_1
      : produto === "diario"
        ? PRECO_UPSELL_2
        : (valorCentavos ?? 0);
  if (valor < 100) throw new Error("Valor inválido.");
  const chave = chaveIdempotencia ?? null;

  type PedidoComplemento = {
    id: string;
    status: string;
    total: number;
    provider_payment_id: string | null;
    gateway_session_id: string | null;
  };

  async function buscarExistente(): Promise<PedidoComplemento | null> {
    if (!chave) return null;
    const { data: existente, error } = await supabaseAdmin
      .from("pedidos")
      .select("id, email, produto, total, status, provider_payment_id, gateway_session_id")
      .eq("idempotency_key", chave)
      .maybeSingle();
    if (error) throw new Error("Não foi possível verificar a tentativa anterior.");
    if (!existente) return null;
    if (existente.email !== origemPedido.email || existente.produto !== produto || existente.total !== valor) {
      throw new Error("Os dados mudaram. Volta ao início para criar uma nova tentativa.");
    }
    return existente;
  }

  let pedido: PedidoComplemento | null = null;
  {
    const { data: criado, error: erroPedido } = await supabaseAdmin
      .from("pedidos")
      .insert({
        email: origemPedido.email,
        nome: origemPedido.nome,
        status: "pending",
        metodo: "stripe",
        produto,
        idempotency_key: chave,
        upsell: null,
        preco_principal: ehGorjeta(produto) ? 0 : valor,
        contribuicao: ehGorjeta(produto) ? valor : 0,
        total: valor,
        utm_source: origemPedido.utm_source,
        utm_medium: origemPedido.utm_medium,
        utm_campaign: origemPedido.utm_campaign,
        utm_content: origemPedido.utm_content,
        utm_term: origemPedido.utm_term,
        fbp: origemPedido.fbp,
        fbc: origemPedido.fbc,
        client_ip: origemPedido.client_ip,
        client_user_agent: origemPedido.client_user_agent,
      })
      .select("id, email, nome, produto, upsell, metodo, total, itens, raw_payload, utm_campaign, gateway_session_id, status, provider_payment_id")
      .single();
    if (erroPedido?.code === "23505") pedido = await buscarExistente();
    else if (!erroPedido && criado) {
      pedido = criado;
      const { agendarPedidoCriado } = await import("./tracking.server");
      await agendarPedidoCriado(criado.id, criado);
    }
    if (!pedido) throw new Error("Não foi possível iniciar a compra do complemento.");
    if (pedido.status === "paid") return { status: "pago" as const, pedidoId: pedido.id, totalCentavos: pedido.total };
  }

  const metadata = {
    pedido_id: pedido.id,
    produto: NOME_PRODUTO_STRIPE,
    upsell: "none",
    contribuicao: ehGorjeta(produto) ? String(valor) : "0",
  };
  const chaveOperacao = chave ?? pedido.id;

  async function guardarIntent(intent: Stripe.PaymentIntent) {
    await supabaseAdmin
      .from("pedidos")
      .update({ provider_payment_id: intent.id, gateway_session_id: intent.id })
      .eq("id", pedido!.id);
  }

  async function respostaIntent(intent: Stripe.PaymentIntent) {
    await guardarIntent(intent);
    if (intent.status === "succeeded") {
      await marcarPedidoPago(pedido!.id, { gateway_id: intent.id, gateway_session_id: intent.id });
      return { status: "pago" as const, pedidoId: pedido!.id, totalCentavos: valor };
    }
    if (intent.status === "processing" || intent.status === "requires_capture") {
      return { status: "processando" as const, pedidoId: pedido!.id, totalCentavos: valor };
    }
    if (!intent.client_secret) throw new Error("Não foi possível abrir o pagamento do complemento.");
    return {
      status: "cartao" as const,
      clientSecret: intent.client_secret,
      publishableKey: chavePublicavel,
      pedidoId: pedido!.id,
      totalCentavos: valor,
      email: origemPedido.email,
    };
  }

  // Se a tentativa anterior já criou a cobrança, reutiliza exatamente a mesma.
  if (pedido.provider_payment_id?.startsWith("pi_")) {
    const existente = await stripe.paymentIntents.retrieve(pedido.provider_payment_id);
    if (existente.status !== "canceled") return respostaIntent(existente);
  }

  // Tenta cobrar no mesmo cartão usado na compra original (1 clique).
  let customerId: string | null = null;
  let paymentMethodId: string | null = null;
  if (origemPedido.provider_payment_id?.startsWith("pi_")) {
    try {
      const anterior = await stripe.paymentIntents.retrieve(origemPedido.provider_payment_id);
      customerId = typeof anterior.customer === "string" ? anterior.customer : null;
      paymentMethodId = typeof anterior.payment_method === "string" ? anterior.payment_method : null;
    } catch {
      customerId = null;
      paymentMethodId = null;
    }
  }

  if (permitirUmClique && customerId && paymentMethodId) {
    try {
      const cobranca = await stripe.paymentIntents.create({
        amount: valor,
        currency: "brl",
        customer: customerId,
        payment_method: paymentMethodId,
        off_session: true,
        confirm: true,
        receipt_email: origemPedido.email,
        description: NOME_PRODUTO_STRIPE,
        metadata,
      }, { idempotencyKey: `complemento-automatico:${chaveOperacao}` });
      return await respostaIntent(cobranca);
    } catch (erro) {
      // Falhas de rede são repetidas com a mesma chave; nunca abrem outra cobrança às cegas.
      if (!(erro instanceof Stripe.errors.StripeCardError)) throw erro;
      const intentErro = (erro as { payment_intent?: Stripe.PaymentIntent }).payment_intent;
      if (intentErro) return respostaIntent(intentErro);
    }
  }

  const intent = await stripe.paymentIntents.create({
    amount: valor,
    currency: "brl",
    ...(customerId ? { customer: customerId } : {}),
    receipt_email: origemPedido.email,
    description: NOME_PRODUTO_STRIPE,
    payment_method_types: ["card"],
    metadata,
  }, { idempotencyKey: `complemento-formulario:${chaveOperacao}` });
  return respostaIntent(intent);
}

/** Upsell pós-compra: cobra com 1 clique no cartão salvo ou devolve um novo formulário. */
export const comprarUpsell = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        pedidoOrigem: z.string().uuid(),
        // O nome antigo continua aceite para quem tem a página aberta de antes.
        produto: z.enum(["oracao30", "diario", "gorjeta", "doacao"]).transform(nomeProduto),
        valorCentavos: z.number().int().min(100).max(500000).optional(),
        chaveIdempotencia: z.string().uuid().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) =>
    iniciarComplemento(data.pedidoOrigem, data.produto, data.valorCentavos, false, data.chaveIdempotencia),
  );

/** Mesma compra de complemento, para quem já está logado (usa o último pedido pago). */
export const comprarComplementoLogado = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({
        // O nome antigo continua aceite para quem tem a página aberta de antes.
        produto: z.enum(["oracao30", "diario", "gorjeta", "doacao"]).transform(nomeProduto),
        valorCentavos: z.number().int().min(100).max(500000).optional(),
        chaveIdempotencia: z.string().uuid().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const email = (context.claims as Record<string, unknown>)["email"] as string | undefined;
    if (!email) throw new Error("E-mail não encontrado na sessão.");
    const supabaseAdmin = await carregarSupabaseAdmin();
    const { data: pedidos } = await supabaseAdmin
      .from("pedidos")
      .select("id, metodo, pago_em")
      .ilike("email", email.trim().replace(/[\\%_]/g, (c) => `\\${c}`))
      .eq("status", "paid")
      .order("pago_em", { ascending: false })
      .limit(20);
    // Prefere um pedido pago no cartão (permite 1 clique); senão usa qualquer pedido pago.
    const pedido = (pedidos ?? []).find((p) => p.metodo === "stripe") ?? (pedidos ?? [])[0];
    if (!pedido) throw new Error("Não encontramos uma compra confirmada nesta conta.");

    return iniciarComplemento(pedido.id, data.produto, data.valorCentavos, true, data.chaveIdempotencia);
  });

/** Produtos já liberados para a conta logada. */
export const meusComplementos = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const email = (context.claims as Record<string, unknown>)["email"] as string | undefined;
    if (!email) throw new Error("E-mail não encontrado na sessão.");
    const { data } = await context.supabase.from("acessos").select("produto").eq("email", email);
    return { produtos: (data ?? []).map((a) => a.produto) };
  });

/** Dados mínimos do pedido para as páginas de upsell (sem expor nada sensível). */
export const contextoUpsell = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ pedidoId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const supabaseAdmin = await carregarSupabaseAdmin();
    const { data: pedido } = await supabaseAdmin
      .from("pedidos")
      .select("id, status")
      .eq("id", data.pedidoId)
      .maybeSingle();
    // Não revela os produtos do comprador: apenas se o pedido permite oferta de complemento.
    return { elegivel: !!pedido && pedido.status === "paid", produtos: [] as string[] };
  });

// ==================== Pagamentos das campanhas ====================

const doacaoInput = z.object({
  selecaoAvisada: z.boolean().optional(),
  email: z
    .string()
    .transform((v) => v.trim().toLowerCase())
    .refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), { message: "E-mail inválido" })
    .optional(),
  nome: z.string().min(2).max(120).optional(),
  valorCentavos: z.number().int().min(100).max(1000000),
  campanha: z.string().max(120).default("nepal"),
  moedaFallback: z.enum(MOEDAS_CAMPANHA).default("EUR"),
  /** Donativo mensal: cria uma assinatura Stripe com o mesmo valor todos os meses. */
  mensal: z.boolean().default(false),
  /** Quem beneficia quando a oferta vem do order bump ou do upsell. */
  ofertaPara: z.string().max(120).optional(),
  /** A mesma tentativa pode ser repetida sem criar outro pedido ou outra cobrança. */
  chaveIdempotencia: z.string().uuid().optional(),
  utm_source: z.string().max(120).optional(),
  utm_medium: z.string().max(120).optional(),
  utm_campaign: z.string().max(120).optional(),
  utm_content: z.string().max(120).optional(),
  utm_term: z.string().max(120).optional(),
  fbp: z.string().max(200).optional(),
  fbc: z.string().max(400).optional(),
});

function resolverMoedaCampanha(fallback: MoedaCampanha): MoedaCampanha {
  const pais = getRequestHeader("cf-ipcountry")?.toUpperCase();
  if (pais === "BR") return "BRL";
  if (pais === "PT" || pais === "ES" || pais === "FR" || pais === "DE" || pais === "IT") return "EUR";
  if (pais === "US") return "USD";
  if (pais === "CA") return "CAD";
  return fallback;
}

export const detectarMoedaCampanha = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ fallback: z.enum(MOEDAS_CAMPANHA).default("EUR"), paisFallback: z.enum(PAISES_CAMPANHA).optional() }).parse(input))
  .handler(async ({ data }) => {
    const paisPorMoeda: Record<MoedaCampanha, PaisCampanha> = { EUR: "PT", BRL: "BR", USD: "US", CAD: "CA" };
    const codigoPais = getRequestHeader("cf-ipcountry");
    const idiomaNavegador = getRequestHeader("accept-language");
    const pais = resolverPaisCampanha(codigoPais, data.paisFallback ?? paisPorMoeda[data.fallback]);
    return { moeda: moedaDoPais(pais), pais, idioma: idiomaDoAcesso(codigoPais, idiomaNavegador) };
  });

/** Resolved while the page is rendered, so campaign pages paint in the right language without waiting for the browser. */
export const detectarLocalDoPedido = createServerFn({ method: "GET" }).handler(async () => {
  const codigoPais = getRequestHeader("cf-ipcountry");
  const idiomaNavegador = getRequestHeader("accept-language");
  const pais = paisDoPedido(codigoPais, idiomaNavegador);
  return { chavePublica: process.env["STRIPE_PUBLISHABLE_KEY"]?.match(/^pk_(?:live|test)_[a-zA-Z0-9]+$/)?.[0], moeda: moedaDoPais(pais), pais, idioma: idiomaDoAcesso(codigoPais, idiomaNavegador) };
});

function iniciarAviso(dados: z.infer<typeof doacaoInput>, moeda: MoedaCampanha) {
  const pais = codigoPaisNotificacao(getRequestHeader("cf-ipcountry"));
  const origem = getRequestHeader("cf-connecting-ip");
  const aviso = import("./clique-telegram.server").then(({ avisarClique }) =>
    avisarClique({ ...dados, moeda, pais }, origem)
  ).catch(() => false);
  void import("cloudflare:workers").then(({ waitUntil }) => waitUntil(aviso)).catch(() => {});
  return aviso;
}

// Em Scarlett a seleção acontece antes da requisição de pagamento.
export const avisarSelecao = createServerFn({ method: "POST" })
  .inputValidator((input) => doacaoInput.pick({ campanha: true, valorCentavos: true, moedaFallback: true, mensal: true, chaveIdempotencia: true }).parse(input))
  .handler(async ({ data }) => {
    if (data.campanha !== "nepal" || !data.chaveIdempotencia) return false;
    return iniciarAviso(data, resolverMoedaCampanha(data.moedaFallback));
  });

async function criarPedidoDoacao(
  data: z.infer<typeof doacaoInput>,
  metodo: "stripe" | "mercadopago",
  moeda: MoedaCampanha,
  aviso: Promise<boolean>,
) {
  const supabaseAdmin = await carregarSupabaseAdmin();
  const chave = data.chaveIdempotencia ?? null;

  async function buscarExistente() {
    if (!chave) return null;
    const { data: existente, error } = await supabaseAdmin
      .from("pedidos")
      .select("id, total, status, raw_payload")
      .eq("idempotency_key", chave)
      .maybeSingle();
    if (error) throw new Error("Não foi possível verificar a tentativa anterior.");
    if (!existente) return null;
    const payload = existente.raw_payload as { moeda_cobranca?: string; mensal?: boolean } | null;
    if (existente.total !== data.valorCentavos || payload?.moeda_cobranca !== moeda || payload?.mensal !== data.mensal) {
      throw new Error("Os dados mudaram. Volta ao início para criar uma nova tentativa.");
    }
    if (existente.status === "paid") throw new Error("Este donativo já foi confirmado.");
    return existente.id;
  }

  // O índice único pedidos_idempotency_key_unique arbitra tentativas simultâneas. Ler só em 23505.

  const navegador = await dadosDoNavegador();
  const { data: pedido, error } = await supabaseAdmin
    .from("pedidos")
    .insert({
      email: data.email?.toLowerCase().trim() || emailDeReserva(),
      nome: data.nome ?? null,
      status: "pending",
      metodo,
      produto: PRODUTO_GORJETA,
      // A moeda e o total guardados são exatamente os apresentados e cobrados.
      itens: [moeda.toLowerCase()],
      raw_payload: { moeda_cobranca: moeda, mensal: data.mensal, campanha: data.campanha, pais_visitante: codigoPaisNotificacao(getRequestHeader('cf-ipcountry')), ...(data.ofertaPara ? { oferta_para: data.ofertaPara } : {}), ...(tipoOfertaDaCampanha(data.campanha) ? { oferta_tipo: tipoOfertaDaCampanha(data.campanha) } : {}) },
      idempotency_key: chave,
      upsell: null,
      preco_principal: 0,
      contribuicao: data.valorCentavos,
      total: data.valorCentavos,
      utm_source: data.utm_source ?? null,
      utm_medium: data.utm_medium ?? null,
      utm_campaign: data.utm_campaign ?? utmDaCampanha(data.campanha),
      utm_content: data.utm_content ?? null,
      utm_term: data.utm_term ?? null,
      fbp: data.fbp ?? null,
      fbc: data.fbc ?? null,
      client_ip: navegador.ip,
      client_user_agent: navegador.ua,
    })
    .select("id, email, nome, produto, upsell, metodo, total, itens, raw_payload, utm_campaign, gateway_session_id")
    .single();
  if (error?.code === "23505") {
    const repetido = await buscarExistente();
    if (repetido) return repetido;
  }
  if (error || !pedido) throw new Error(`Erro ao registrar a doação: ${error?.message ?? "desconhecido"}`);
  const { agendarPedidoCriado } = await import("./tracking.server");
  await agendarPedidoCriado(pedido.id, pedido, aviso);
  return pedido.id;
}

/** Doação com autenticação Link dentro do site (PaymentIntent, sem redirecionar). */
// Só memoriza verificações bem-sucedidas neste worker, sem partilhar tarefas entre requisições.
let produtoMensalVerificado: { conta: string; ate: number } | undefined;

export const doarCartao = createServerFn({ method: "POST" })
  .inputValidator((input) => doacaoInput.parse(input))
  .handler(async ({ data }) => {
    const Stripe = (await import("stripe")).default;
    const stripeSecret = process.env["STRIPE_SECRET_KEY"];
    const publishableKey = process.env["STRIPE_PUBLISHABLE_KEY"];
    if (!stripeSecret) throw new Error("Stripe não configurado.");
    if (!publishableKey) throw new Error("Chave publicável da Stripe não configurada.");
    const stripe = new Stripe(stripeSecret, { apiVersion: "2026-07-29.dahlia" });

    // A client that displayed a one-time offer must never start a subscription.
    if (tipoOfertaDaCampanha(data.campanha) === "upsell" && !data.mensal) {
      throw new Error("Atualize a página para consultar as condições do apoio mensal.");
    }
    const moeda = data.campanha === "ayla" ? "EUR" : resolverMoedaCampanha(data.moedaFallback);
    const aviso = data.campanha === "nepal" && data.selecaoAvisada ? Promise.resolve(true) : iniciarAviso(data, moeda);
    const etapas: string[] = [];
    async function medir<T>(nome: string, tarefa: () => PromiseLike<T>): Promise<T> {
      const inicio = Date.now();
      try {
        return await tarefa();
      } finally {
        etapas.push(nome + ";dur=" + (Date.now() - inicio));
      }
    }

    const PRODUTO_MENSAL = "prod_21dias_mensal";
    const produtoEmCache = produtoMensalVerificado?.conta === publishableKey && produtoMensalVerificado.ate > Date.now();
    const consultarProduto = async () => {
      if (produtoEmCache) return true;
      try {
        await medir("stripe_product", () => stripe.products.retrieve(PRODUTO_MENSAL));
        return true;
      } catch (error) {
        if (error instanceof Stripe.errors.StripeInvalidRequestError && error.code === "resource_missing") return false;
        throw error;
      }
    };

    // Apenas a leitura do catálogo é independente da validação do pedido.
    const consulta = data.mensal ? consultarProduto().then(
      (existe) => ({ existe }),
      (erro: unknown) => ({ erro }),
    ) : null;
    const pedidoId = await medir("db_order", () => criarPedidoDoacao(data, "stripe", moeda, aviso));
    const chaveOperacao = data.chaveIdempotencia ?? pedidoId;

    if (consulta) {
      const email = data.email?.toLowerCase().trim();
      const garantirProduto = async () => {
        const resultado = await consulta;
        if ("erro" in resultado) throw resultado.erro;
        if (!resultado.existe) {
          await medir("stripe_product_create", () => stripe.products.create(
            { id: PRODUTO_MENSAL, name: `${NOME_PRODUTO_STRIPE} (mensal)` },
            { idempotencyKey: "produto-mensal-21dias-v1" },
          ));
        }
        if (!produtoEmCache) {
          produtoMensalVerificado = { conta: publishableKey, ate: Date.now() + 300_000 };
        }
      };
      const [customer] = await Promise.all([
        medir("stripe_customer", () => stripe.customers.create(
          {
            ...(email ? { email } : {}),
            ...(data.nome ? { name: data.nome } : {}),
            metadata: { pedido_id: pedidoId },
          },
          { idempotencyKey: `gorjeta-cliente:${chaveOperacao}` },
        )),
        garantirProduto(),
      ]);
      const assinatura = await medir("stripe_subscription", () => stripe.subscriptions.create({
        customer: customer.id,
        items: [
          {
            price_data: {
              currency: moeda.toLowerCase(),
              product: PRODUTO_MENSAL,
              unit_amount: data.valorCentavos,
              recurring: { interval: "month" },
            },
          },
        ],
        description: NOME_PRODUTO_STRIPE,
        payment_behavior: "default_incomplete",
        payment_settings: { save_default_payment_method: "on_subscription", payment_method_types: ["card"] },
        metadata: { pedido_id: pedidoId, produto: NOME_PRODUTO_STRIPE, mensal: "1" },
        expand: ["latest_invoice.confirmation_secret"],
      }, { idempotencyKey: `gorjeta-assinatura:${chaveOperacao}` }));
      const fatura = assinatura.latest_invoice as Stripe.Invoice | null;
      const clientSecret = fatura?.confirmation_secret?.client_secret ?? null;
      if (!clientSecret) throw new Error("Não foi possível preparar o donativo mensal.");
      const supabaseAdmin = await carregarSupabaseAdmin();
      await medir("db_link", () => supabaseAdmin
        .from("pedidos")
        .update({ gateway_session_id: assinatura.id, provider_payment_id: assinatura.id })
        .eq("id", pedidoId));
      setResponseHeader("Server-Timing", etapas.join(", "));
      return { clientSecret, publishableKey, pedidoId, totalCentavos: data.valorCentavos, moeda };
    }

    const intent = await medir("stripe_intent", () => stripe.paymentIntents.create({
      // Portugal paga em EUR; no Brasil a página apresenta e cobra o equivalente em BRL.
      amount: data.valorCentavos,
      currency: moeda.toLowerCase(),
      ...(data.email ? { receipt_email: data.email.toLowerCase().trim() } : {}),
      description: NOME_PRODUTO_STRIPE,
      payment_method_types: metodosPagamentoCampanha(moeda),
      metadata: {
        pedido_id: pedidoId,
        produto: NOME_PRODUTO_STRIPE,
        contribuicao: String(data.valorCentavos),
        moeda_apresentada: moeda,
        valor_cobranca: String(data.valorCentavos),
      },
    }, { idempotencyKey: `gorjeta-pagamento:${chaveOperacao}` }));

    const supabaseAdmin = await carregarSupabaseAdmin();
    await medir("db_link", () => supabaseAdmin
      .from("pedidos")
      .update({ gateway_session_id: intent.id, provider_payment_id: intent.id })
      .eq("id", pedidoId));
    setResponseHeader("Server-Timing", etapas.join(", "));

    return {
      clientSecret: intent.client_secret,
      publishableKey,
      pedidoId,
      totalCentavos: data.valorCentavos,
      moeda,
    };
  });

type PedidoSincronizacao = {
  id: string;
  email: string;
  status: string;
  produto: string;
  metodo: string | null;
  provider_payment_id: string | null;
  gateway_session_id: string | null;
  raw_payload: unknown;
  itens: string[] | null;
};

async function atualizarDadosReaisDoacao(
  supabaseAdmin: Awaited<ReturnType<typeof carregarSupabaseAdmin>>,
  pedido: PedidoSincronizacao,
  moeda: string,
  emailRecibo?: string | null,
) {
  if (!ehGorjeta(pedido.produto)) return;
  const moedaReal = moeda.toUpperCase();
  if (!eMoedaCampanha(moedaReal)) return;
  const anterior = (pedido.raw_payload ?? {}) as Record<string, unknown>;
  const email = emailRecibo && ehEmailDeReserva(pedido.email) ? emailRecibo.toLowerCase().trim() : undefined;
  await supabaseAdmin
    .from("pedidos")
    .update({
      itens: [moedaReal.toLowerCase()],
      raw_payload: { ...anterior, moeda_cobranca: moedaReal },
      ...(email ? { email } : {}),
    })
    .eq("id", pedido.id);
}

/** Confere a fonte de verdade na Stripe e recupera uma confirmação perdida. */
export async function sincronizarPedidoStripePorId(pedidoId: string): Promise<"paid" | "processing" | "pending"> {
  const supabaseAdmin = await carregarSupabaseAdmin();
  const { data: pedido } = await supabaseAdmin
    .from("pedidos")
    .select("id, email, status, produto, metodo, provider_payment_id, gateway_session_id, raw_payload, itens")
    .eq("id", pedidoId)
    .maybeSingle();
  if (!pedido) return "pending";
  if (pedido.status === "paid") return "paid";
  if (pedido.metodo !== "stripe") return "pending";

  const referencia = pedido.provider_payment_id ?? pedido.gateway_session_id;
  if (!referencia) return "pending";
  const Stripe = (await import("stripe")).default;
  const secret = process.env["STRIPE_SECRET_KEY"];
  if (!secret) throw new Error("Stripe não configurado.");
  const stripe = new Stripe(secret, { apiVersion: "2026-07-29.dahlia" });
  const dados = pedido as PedidoSincronizacao;

  if (referencia.startsWith("pi_")) {
    const intent = await stripe.paymentIntents.retrieve(referencia);
    await atualizarDadosReaisDoacao(supabaseAdmin, dados, intent.currency, intent.receipt_email);
    if (intent.status === "succeeded") {
      await marcarPedidoPago(pedido.id, { gateway_id: intent.id, gateway_session_id: intent.id });
      return "paid";
    }
    if (intent.status === "processing" || intent.status === "requires_capture") return "processing";
    return "pending";
  }

  if (referencia.startsWith("sub_")) {
    const assinatura = await stripe.subscriptions.retrieve(referencia, { expand: ["latest_invoice"] });
    const fatura = typeof assinatura.latest_invoice === "object" ? assinatura.latest_invoice : null;
    if (fatura?.status === "paid") {
      await atualizarDadosReaisDoacao(supabaseAdmin, dados, fatura.currency, fatura.customer_email);
      await marcarPedidoPago(pedido.id, { gateway_id: assinatura.id, gateway_session_id: assinatura.id });
      return "paid";
    }
    return "pending";
  }
  return "pending";
}

export const sincronizarPedidoStripe = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ pedidoId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => ({ status: await sincronizarPedidoStripePorId(data.pedidoId) }));

/** Guarda o e-mail do Link apenas num pedido anónimo ainda pendente. */
export const registarEmailPagamento = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({
    pedidoId: z.string().uuid(),
    email: z.string().transform((v) => v.trim().toLowerCase()).refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)),
  }).parse(input))
  .handler(async ({ data }) => {
    const supabaseAdmin = await carregarSupabaseAdmin();
    const { data: pedido } = await supabaseAdmin
      .from("pedidos")
      .select("id, email, status, produto, provider_payment_id")
      .eq("id", data.pedidoId)
      .maybeSingle();
    if (!pedido || !ehGorjeta(pedido.produto) || pedido.status !== "pending") return { ok: false };
    if (!ehEmailDeReserva(pedido.email) && pedido.email !== data.email) return { ok: false };
    await supabaseAdmin.from("pedidos").update({ email: data.email }).eq("id", pedido.id).eq("status", "pending");

    const referencia = pedido.provider_payment_id;
    if (referencia) {
      const Stripe = (await import("stripe")).default;
      const secret = process.env["STRIPE_SECRET_KEY"];
      if (!secret) throw new Error("Stripe não configurado.");
      const stripe = new Stripe(secret, { apiVersion: "2026-07-29.dahlia" });
      if (referencia.startsWith("pi_")) {
        await stripe.paymentIntents.update(referencia, { receipt_email: data.email });
      } else if (referencia.startsWith("sub_")) {
        const assinatura = await stripe.subscriptions.retrieve(referencia);
        if (typeof assinatura.customer === "string") {
          await stripe.customers.update(assinatura.customer, { email: data.email });
        }
      }
    }
    return { ok: true };
  });
