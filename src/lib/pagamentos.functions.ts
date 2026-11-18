import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import type Stripe from "stripe";
import { CATALOGO, liberadosPor, precoCentavos, type ProdutoId } from "@/content/produtos";

const PRECO_BASE = 1990; // centavos
const PRECO_UPSELL_1 = 1490;
const PRECO_UPSELL_2 = 990;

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
      itens,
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
    .select("id")
    .single();
  if (error || !pedido) throw new Error(`Erro ao criar pedido: ${error?.message ?? "desconhecido"}`);
  const { rastrearPedidoCriado } = await import("./tracking.server");
  await rastrearPedidoCriado(pedido.id);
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
    produto === "doacao"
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

async function marcarPedidoPago(
  pedidoId: string,
  payload: { gateway_id?: string; gateway_session_id?: string; gateway_link?: string },
) {
  const supabaseAdmin = await carregarSupabaseAdmin();
  const { data: pedido, error } = await supabaseAdmin
    .from("pedidos")
    .update({
      status: "paid",
      provider_payment_id: payload.gateway_id ?? null,
      gateway_session_id: payload.gateway_session_id ?? null,
      gateway_link: payload.gateway_link ?? null,
      pago_em: new Date().toISOString(),
    })
    .eq("id", pedidoId)
    .eq("status", "pending")
    .select("id, email, produto, upsell, itens")
    .single();
  if (error || !pedido) return null;
  await criarAcessosAposPagamento(pedido.email, pedido.produto, pedido.upsell, pedido.id, pedido.itens);

  const { rastrearVendaAprovada } = await import("./tracking.server");
  await rastrearVendaAprovada(pedido.id);
  return pedido;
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

    const customer = await stripe.customers.create(
      data.nome ? { email: data.email.toLowerCase().trim(), name: data.nome } : { email: data.email.toLowerCase().trim() },
    );

    const intent = await stripe.paymentIntents.create({
      amount: total,
      currency: "brl",
      customer: customer.id,
      setup_future_usage: "off_session",
      receipt_email: data.email.toLowerCase().trim(),
      description: itensUnicos(data.itens)
        .map((id) => CATALOGO[id].nome)
        .join(" + "),
      automatic_payment_methods: { enabled: true, allow_redirects: "never" },
      metadata: {
        pedido_id: pedidoId,
        produto: data.produto,
        itens: itensUnicos(data.itens).join(","),
        upsell: data.upsell,
        contribuicao: String(data.contribuicao),
      },
    });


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
      .select("id, status, email")
      .eq("id", data.pedidoId)
      .maybeSingle();
    return { status: pedido?.status ?? "unknown" };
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
          product_data: { name: CATALOGO[id].nome },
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

    const origin = process.env["PUBLIC_URL"] || "https://localhost:8080";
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
    });

    const supabaseAdmin = await carregarSupabaseAdmin();
    await supabaseAdmin
      .from("pedidos")
      .update({ gateway_session_id: session.id, gateway_link: session.url })
      .eq("id", pedidoId);

    return { url: session.url, pedidoId, totalCentavos: totalPedido(data) };
  });

export const criarPixMercadoPago = createServerFn({ method: "POST" })
  .inputValidator((input) => checkoutInput.parse(input))
  .handler(async ({ data }) => {
    const accessToken = process.env["MERCADOPAGO_ACCESS_TOKEN"];
    if (!accessToken) throw new Error("Mercado Pago não configurado.");
    const { MercadoPagoConfig, Payment } = await import("mercadopago");
    const client = new MercadoPagoConfig({ accessToken });

    const pedidoId = await criarPedidoInicial(data, "mercadopago");
    const total = totalPedido(data);
    const descricao = itensUnicos(data.itens).includes("21dias")
      ? "21 Dias mais perto de Deus"
      : CATALOGO["caixinha"].nome;


    const payment = await new Payment(client).create({
      body: {
        transaction_amount: total / 100,
        description: descricao,
        payment_method_id: "pix",
        payer: {
          email: data.email.toLowerCase().trim(),
          first_name: data.nome?.split(" ")[0] ?? "",
          last_name: data.nome?.split(" ").slice(1).join(" ") ?? "",
        },
        external_reference: pedidoId,
        notification_url: `${process.env["PUBLIC_URL"] || "https://localhost:8080"}/api/public/webhooks/mercadopago`,
      },
    });

    if (!payment.id) throw new Error("Erro ao criar pagamento Pix.");

    const supabaseAdmin = await carregarSupabaseAdmin();
    await supabaseAdmin
      .from("pedidos")
      .update({ provider_payment_id: String(payment.id), gateway_link: payment.point_of_interaction?.transaction_data?.ticket_url ?? null })
      .eq("id", pedidoId);

    const qr = payment.point_of_interaction?.transaction_data?.qr_code_base64 ?? null;
    const copiaCola = payment.point_of_interaction?.transaction_data?.qr_code ?? null;

    return {
      pedidoId,
      paymentId: String(payment.id),
      totalCentavos: total,
      qrBase64: qr,
      copiaCola,
      ticketUrl: payment.point_of_interaction?.transaction_data?.ticket_url ?? null,
    };
  });

export const consultarStatusPix = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ paymentId: z.string().regex(/^\d{1,32}$/), pedidoId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const accessToken = process.env["MERCADOPAGO_ACCESS_TOKEN"];
    if (!accessToken) throw new Error("Mercado Pago não configurado.");
    const { MercadoPagoConfig, Payment } = await import("mercadopago");
    const client = new MercadoPagoConfig({ accessToken });
    const payment = await new Payment(client).get({ id: data.paymentId });

    // O pagamento consultado precisa pertencer ao pedido informado; caso contrário
    // alguém poderia usar um pagamento aprovado próprio para liberar o pedido de outra pessoa.
    if (payment.external_reference !== data.pedidoId) {
      return { status: "unknown", detalhe: null };
    }

    const status = payment.status;
    if (status === "approved") {
      await marcarPedidoPago(data.pedidoId, { gateway_id: String(payment.id) });
    }
    return { status, detalhe: payment.status_detail ?? null };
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


type ComplementoId = "oracao30" | "diario" | "doacao";

/** Cobra um complemento (ou doação) reaproveitando o cartão do pedido original. */
async function iniciarComplemento(
  pedidoOrigemId: string,
  produto: ComplementoId,
  valorCentavos?: number,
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

  if (produto !== "doacao") {
    const { data: jaTem } = await supabaseAdmin
      .from("acessos")
      .select("id")
      .eq("email", origem.email)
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

  const nome =
    produto === "oracao30"
      ? "30 Dias de Oração"
      : produto === "diario"
        ? "Diário de Gratidão e Reflexão"
        : "Contribuição voluntária";

  const { data: pedido, error: erroPedido } = await supabaseAdmin
    .from("pedidos")
    .insert({
      email: origem.email,
      nome: origem.nome,
      status: "pending",
      metodo: "stripe",
      produto,
      upsell: null,
      preco_principal: produto === "doacao" ? 0 : valor,
      contribuicao: produto === "doacao" ? valor : 0,
      total: valor,
      utm_source: origem.utm_source,
      utm_medium: origem.utm_medium,
      utm_campaign: origem.utm_campaign,
      utm_content: origem.utm_content,
      utm_term: origem.utm_term,
      fbp: origem.fbp,
      fbc: origem.fbc,
      client_ip: origem.client_ip,
      client_user_agent: origem.client_user_agent,
    })
    .select("id")
    .single();
  if (erroPedido || !pedido) throw new Error("Não foi possível iniciar a compra do complemento.");
  const { rastrearPedidoCriado } = await import("./tracking.server");
  await rastrearPedidoCriado(pedido.id);

  // Tenta cobrar no mesmo cartão usado na compra original (1 clique).
  let customerId: string | null = null;
  let paymentMethodId: string | null = null;
  if (origem.provider_payment_id?.startsWith("pi_")) {
    try {
      const anterior = await stripe.paymentIntents.retrieve(origem.provider_payment_id);
      customerId = typeof anterior.customer === "string" ? anterior.customer : null;
      paymentMethodId =
        typeof anterior.payment_method === "string" ? anterior.payment_method : null;
    } catch {
      customerId = null;
      paymentMethodId = null;
    }
  }

  const metadata = {
    pedido_id: pedido.id,
    produto,
    upsell: "none",
    contribuicao: produto === "doacao" ? String(valor) : "0",
  };

  if (customerId && paymentMethodId) {
    try {
      const cobranca = await stripe.paymentIntents.create({
        amount: valor,
        currency: "brl",
        customer: customerId,
        payment_method: paymentMethodId,
        off_session: true,
        confirm: true,
        receipt_email: origem.email,
        description: nome,
        metadata,
      });
      await supabaseAdmin
        .from("pedidos")
        .update({ provider_payment_id: cobranca.id, gateway_session_id: cobranca.id })
        .eq("id", pedido.id);
      if (cobranca.status === "succeeded") {
        await marcarPedidoPago(pedido.id, { gateway_id: cobranca.id });
        return { status: "pago" as const, pedidoId: pedido.id, totalCentavos: valor };
      }
    } catch {
      // cai para o formulário de cartão abaixo
    }
  }

  const intent = await stripe.paymentIntents.create({
    amount: valor,
    currency: "brl",
    ...(customerId ? { customer: customerId } : {}),
    receipt_email: origem.email,
    description: nome,
    automatic_payment_methods: { enabled: true, allow_redirects: "never" },
    metadata,
  });
  await supabaseAdmin
    .from("pedidos")
    .update({ provider_payment_id: intent.id, gateway_session_id: intent.id })
    .eq("id", pedido.id);

  return {
    status: "cartao" as const,
    clientSecret: intent.client_secret,
    publishableKey,
    pedidoId: pedido.id,
    totalCentavos: valor,
    email: origem.email,
  };
}

/** Upsell pós-compra: cobra com 1 clique no cartão salvo ou devolve um novo formulário. */
export const comprarUpsell = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        pedidoOrigem: z.string().uuid(),
        produto: z.enum(["oracao30", "diario", "doacao"]),
        valorCentavos: z.number().int().min(100).max(500000).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) =>
    iniciarComplemento(data.pedidoOrigem, data.produto, data.valorCentavos),
  );

/** Mesma compra de complemento, para quem já está logado (usa o último pedido pago). */
export const comprarComplementoLogado = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({
        produto: z.enum(["oracao30", "diario", "doacao"]),
        valorCentavos: z.number().int().min(100).max(500000).optional(),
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
      .ilike("email", email.trim())
      .eq("status", "paid")
      .order("pago_em", { ascending: false })
      .limit(20);
    // Prefere um pedido pago no cartão (permite 1 clique); senão usa qualquer pedido pago.
    const pedido = (pedidos ?? []).find((p) => p.metodo === "stripe") ?? (pedidos ?? [])[0];
    if (!pedido) throw new Error("Não encontramos uma compra confirmada nesta conta.");

    return iniciarComplemento(pedido.id, data.produto, data.valorCentavos);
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
      .select("id, status, email")
      .eq("id", data.pedidoId)
      .maybeSingle();
    if (!pedido || pedido.status !== "paid") return { elegivel: false, produtos: [] as string[] };
    const { data: acessos } = await supabaseAdmin
      .from("acessos")
      .select("produto")
      .eq("email", pedido.email);
    return { elegivel: true, produtos: (acessos ?? []).map((a) => a.produto) };
  });


/** Cria uma cobrança Pix (Mercado Pago) para um complemento ou doação. */
async function iniciarComplementoPix(
  pedidoOrigemId: string,
  produto: ComplementoId,
  valorCentavos?: number,
) {
  const accessToken = process.env["MERCADOPAGO_ACCESS_TOKEN"];
  if (!accessToken) throw new Error("Pix não configurado.");
  const supabaseAdmin = await carregarSupabaseAdmin();

  const { data: origem } = await supabaseAdmin
    .from("pedidos")
    .select(
      "id, email, nome, status, utm_source, utm_medium, utm_campaign, utm_content, utm_term, fbp, fbc, client_ip, client_user_agent",
    )
    .eq("id", pedidoOrigemId)
    .maybeSingle();
  if (!origem || origem.status !== "paid") {
    throw new Error("Pedido original não encontrado ou ainda não confirmado.");
  }

  if (produto !== "doacao") {
    const { data: jaTem } = await supabaseAdmin
      .from("acessos")
      .select("id")
      .eq("email", origem.email)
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

  const nome =
    produto === "oracao30"
      ? "30 Dias de Oração"
      : produto === "diario"
        ? "Diário de Gratidão e Reflexão"
        : "Contribuição voluntária";

  const { data: pedido, error: erroPedido } = await supabaseAdmin
    .from("pedidos")
    .insert({
      email: origem.email,
      nome: origem.nome,
      status: "pending",
      metodo: "mercadopago",
      produto,
      upsell: null,
      preco_principal: produto === "doacao" ? 0 : valor,
      contribuicao: produto === "doacao" ? valor : 0,
      total: valor,
      utm_source: origem.utm_source,
      utm_medium: origem.utm_medium,
      utm_campaign: origem.utm_campaign,
      utm_content: origem.utm_content,
      utm_term: origem.utm_term,
      fbp: origem.fbp,
      fbc: origem.fbc,
      client_ip: origem.client_ip,
      client_user_agent: origem.client_user_agent,
    })
    .select("id")
    .single();
  if (erroPedido || !pedido) throw new Error("Não foi possível iniciar o Pix agora.");
  const { rastrearPedidoCriado } = await import("./tracking.server");
  await rastrearPedidoCriado(pedido.id);

  const { MercadoPagoConfig, Payment } = await import("mercadopago");
  const client = new MercadoPagoConfig({ accessToken });
  const pagamento = await new Payment(client).create({
    body: {
      transaction_amount: valor / 100,
      description: nome,
      payment_method_id: "pix",
      payer: {
        email: origem.email,
        first_name: origem.nome?.split(" ")[0] ?? "",
        last_name: origem.nome?.split(" ").slice(1).join(" ") ?? "",
      },
      external_reference: pedido.id,
      notification_url: `${process.env["PUBLIC_URL"] || "https://localhost:8080"}/api/public/webhooks/mercadopago`,
    },
  });
  if (!pagamento.id) throw new Error("Erro ao gerar o Pix.");

  const dadosPix = pagamento.point_of_interaction?.transaction_data;
  await supabaseAdmin
    .from("pedidos")
    .update({
      provider_payment_id: String(pagamento.id),
      gateway_link: dadosPix?.ticket_url ?? null,
    })
    .eq("id", pedido.id);

  return {
    status: "pix" as const,
    pedidoId: pedido.id,
    paymentId: String(pagamento.id),
    totalCentavos: valor,
    qrBase64: dadosPix?.qr_code_base64 ?? null,
    copiaCola: dadosPix?.qr_code ?? null,
    ticketUrl: dadosPix?.ticket_url ?? null,
  };
}

const complementoPixInput = z.object({
  produto: z.enum(["oracao30", "diario", "doacao"]),
  valorCentavos: z.number().int().min(100).max(500000).optional(),
});

/** Pix de complemento a partir de um pedido pago (páginas de upsell / obrigado). */
export const pixComplemento = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    complementoPixInput.extend({ pedidoOrigem: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data }) =>
    iniciarComplementoPix(data.pedidoOrigem, data.produto, data.valorCentavos),
  );

/** Pix de complemento para quem já está logado. */
export const pixComplementoLogado = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => complementoPixInput.parse(input))
  .handler(async ({ data, context }) => {
    const email = (context.claims as Record<string, unknown>)["email"] as string | undefined;
    if (!email) throw new Error("E-mail não encontrado na sessão.");
    const supabaseAdmin = await carregarSupabaseAdmin();
    const { data: pedido } = await supabaseAdmin
      .from("pedidos")
      .select("id")
      .ilike("email", email.trim())
      .eq("status", "paid")
      .order("pago_em", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!pedido) throw new Error("Não encontramos uma compra confirmada nesta conta.");
    return iniciarComplementoPix(pedido.id, data.produto, data.valorCentavos);
  });

// ==================== Doações avulsas (página /doacao) ====================

const doacaoInput = z.object({
  email: z
    .string()
    .transform((v) => v.trim().toLowerCase())
    .refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), { message: "E-mail inválido" })
    .optional(),
  nome: z.string().min(2).max(120).optional(),
  valorCentavos: z.number().int().min(100).max(1000000),
  campanha: z.string().max(120).default("nepal"),
  utm_source: z.string().max(120).optional(),
  utm_medium: z.string().max(120).optional(),
  utm_campaign: z.string().max(120).optional(),
  utm_content: z.string().max(120).optional(),
  utm_term: z.string().max(120).optional(),
  fbp: z.string().max(200).optional(),
  fbc: z.string().max(400).optional(),
});

async function criarPedidoDoacao(data: z.infer<typeof doacaoInput>, metodo: "stripe" | "mercadopago") {
  const supabaseAdmin = await carregarSupabaseAdmin();
  const navegador = await dadosDoNavegador();
  const { data: pedido, error } = await supabaseAdmin
    .from("pedidos")
    .insert({
      email: data.email?.toLowerCase().trim() || `anonimo-${crypto.randomUUID()}@doacao.sem-email`,
      nome: data.nome ?? null,
      status: "pending",
      metodo,
      produto: "doacao",
      // Marca doações da página /donate, cobradas em EUR.
      itens: ["eur"],
      upsell: null,
      preco_principal: 0,
      contribuicao: data.valorCentavos,
      total: data.valorCentavos,
      utm_source: data.utm_source ?? null,
      utm_medium: data.utm_medium ?? null,
      utm_campaign: data.utm_campaign ?? `doacao-${data.campanha}`,
      utm_content: data.utm_content ?? null,
      utm_term: data.utm_term ?? null,
      fbp: data.fbp ?? null,
      fbc: data.fbc ?? null,
      client_ip: navegador.ip,
      client_user_agent: navegador.ua,
    })
    .select("id")
    .single();
  if (error || !pedido) throw new Error(`Erro ao registrar a doação: ${error?.message ?? "desconhecido"}`);
  const { rastrearPedidoCriado } = await import("./tracking.server");
  await rastrearPedidoCriado(pedido.id);
  return pedido.id;
}

/** Doação por cartão dentro do site (PaymentIntent, sem redirecionar). */
export const doarCartao = createServerFn({ method: "POST" })
  .inputValidator((input) => doacaoInput.parse(input))
  .handler(async ({ data }) => {
    const Stripe = (await import("stripe")).default;
    const stripeSecret = process.env["STRIPE_SECRET_KEY"];
    const publishableKey = process.env["STRIPE_PUBLISHABLE_KEY"];
    if (!stripeSecret) throw new Error("Stripe não configurado.");
    if (!publishableKey) throw new Error("Chave publicável da Stripe não configurada.");
    const stripe = new Stripe(stripeSecret, { apiVersion: "2026-07-29.dahlia" });

    const pedidoId = await criarPedidoDoacao(data, "stripe");
    const intent = await stripe.paymentIntents.create({
      amount: data.valorCentavos,
      currency: "eur",
      ...(data.email ? { receipt_email: data.email.toLowerCase().trim() } : {}),
      description: "21 Dias com Deus",
      automatic_payment_methods: { enabled: true, allow_redirects: "never" },
      metadata: { pedido_id: pedidoId, produto: "doacao", contribuicao: String(data.valorCentavos) },
    });

    const supabaseAdmin = await carregarSupabaseAdmin();
    await supabaseAdmin
      .from("pedidos")
      .update({ gateway_session_id: intent.id, provider_payment_id: intent.id })
      .eq("id", pedidoId);

    return { clientSecret: intent.client_secret, publishableKey, pedidoId, totalCentavos: data.valorCentavos };
  });

/** Doação por Pix (Mercado Pago). */
export const doarPix = createServerFn({ method: "POST" })
  .inputValidator((input) => doacaoInput.parse(input))
  .handler(async ({ data }) => {
    const accessToken = process.env["MERCADOPAGO_ACCESS_TOKEN"];
    if (!accessToken) throw new Error("Mercado Pago não configurado.");
    const { MercadoPagoConfig, Payment } = await import("mercadopago");
    const client = new MercadoPagoConfig({ accessToken });

    const pedidoId = await criarPedidoDoacao(data, "mercadopago");
    const payment = await new Payment(client).create({
      body: {
        transaction_amount: data.valorCentavos / 100,
        description: "21 Dias com Deus",
        payment_method_id: "pix",
        payer: {
          email: data.email?.toLowerCase().trim() || "doador@anonimo.local",
          first_name: data.nome?.split(" ")[0] ?? "",
          last_name: data.nome?.split(" ").slice(1).join(" ") ?? "",
        },
        external_reference: pedidoId,
        notification_url: `${process.env["PUBLIC_URL"] || "https://localhost:8080"}/api/public/webhooks/mercadopago`,
      },
    });
    if (!payment.id) throw new Error("Erro ao gerar o Pix.");

    const dadosPix = payment.point_of_interaction?.transaction_data;
    const supabaseAdmin = await carregarSupabaseAdmin();
    await supabaseAdmin
      .from("pedidos")
      .update({ provider_payment_id: String(payment.id), gateway_link: dadosPix?.ticket_url ?? null })
      .eq("id", pedidoId);

    return {
      pedidoId,
      paymentId: String(payment.id),
      totalCentavos: data.valorCentavos,
      qrBase64: dadosPix?.qr_code_base64 ?? null,
      copiaCola: dadosPix?.qr_code ?? null,
    };
  });
