import { SITE_PUBLICO } from "./site-publico";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { ehEmailDeReserva, ehGorjeta, nomeProduto } from "./produto-gorjeta";
import { dadosCartaoReutilizavel, valoresRetentativa } from "./retentativas.utils";
import { metodosPagamentoCampanha } from "./moedas";

const NOME_PRODUTO_STRIPE = "21 Dias com Deus";
const SETE_DIAS_MS = 7 * 24 * 60 * 60 * 1000;
const COLUNAS_PEDIDO =
  "id, email, nome, status, metodo, produto, total, itens, raw_payload, provider_payment_id, gateway_session_id, created_at";

type PedidoRetentativa = {
  id: string;
  email: string;
  nome: string | null;
  status: string;
  metodo: string | null;
  produto: string;
  total: number;
  itens: string[] | null;
  raw_payload: { moeda_cobranca?: string } | null;
  provider_payment_id: string | null;
  gateway_session_id: string | null;
  created_at: string;
};

async function obterStripe() {
  const Stripe = (await import("stripe")).default;
  const secret = process.env["STRIPE_SECRET_KEY"];
  const publishableKey = process.env["STRIPE_PUBLISHABLE_KEY"];
  if (!secret || !publishableKey) throw new Error("Stripe não configurada.");
  return {
    stripe: new Stripe(secret, { apiVersion: "2026-07-29.dahlia" }),
    publishableKey,
  };
}

async function buscarPedido(pedidoId: string) {
  const { data, error } = await supabaseAdmin.from("pedidos").select(COLUNAS_PEDIDO).eq("id", pedidoId).maybeSingle();
  if (error || !data) throw new Error("Pedido não encontrado.");
  return data as unknown as PedidoRetentativa;
}

function valoresPedido(pedido: PedidoRetentativa) {
  return valoresRetentativa(pedido);
}

function emailRecibo(pedido: PedidoRetentativa) {
  return ehEmailDeReserva(pedido.email) ? null : pedido.email;
}

export async function listarCobrancasPendentes() {
  const { data: pedidos, error } = await supabaseAdmin
    .from("pedidos")
    .select(COLUNAS_PEDIDO)
    .eq("status", "pending")
    .eq("metodo", "stripe")
    .like("provider_payment_id", "pi_%")
    .order("created_at", { ascending: false })
    .limit(60);
  if (error) throw new Error("Não foi possível consultar as cobranças.");

  const { stripe } = await obterStripe();
  const linhas = await Promise.all(
    ((pedidos ?? []) as unknown as PedidoRetentativa[]).map(async (pedido) => {
      try {
        const intent = await stripe.paymentIntents.retrieve(pedido.provider_payment_id!);
        if (intent.status === "succeeded") {
          const { sincronizarPedidoStripePorId } = await import("./pagamentos.functions");
          await sincronizarPedidoStripePorId(pedido.id);
          return null;
        }
        if (!intent.last_payment_error && !["requires_payment_method", "requires_action"].includes(intent.status)) return null;
        const valores = valoresPedido(pedido);
        return {
          pedidoId: pedido.id,
          email: pedido.email,
          nome: pedido.nome,
          produto: nomeProduto(pedido.produto),
          criadoEm: pedido.created_at,
          statusStripe: intent.status,
          codigoErro: intent.last_payment_error?.code ?? null,
          erro: intent.last_payment_error?.message ?? "Pagamento iniciado, mas não concluído.",
          podeAutomatico: Boolean(dadosCartaoReutilizavel(intent)),
          ...valores,
        };
      } catch {
        return null;
      }
    }),
  );
  return linhas.filter((linha) => linha !== null);
}

function base64Url(bytes: Uint8Array) {
  let binario = "";
  for (const byte of bytes) binario += String.fromCharCode(byte);
  return btoa(binario).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/g, "");
}

function decodificarBase64Url(valor: string) {
  const normalizado = valor.replaceAll("-", "+").replaceAll("_", "/");
  const binario = atob(normalizado + "=".repeat((4 - (normalizado.length % 4)) % 4));
  return Uint8Array.from(binario, (letra) => letra.charCodeAt(0));
}

async function chaveAssinatura(usos: ("sign" | "verify")[]) {
  const segredo = process.env["PAYMENT_RETRY_SIGNING_SECRET"];
  if (!segredo) throw new Error("Assinatura de retentativas não configurada.");
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(segredo),
    { name: "HMAC", hash: "SHA-256" },
    false,
    usos,
  );
}

async function criarToken(pedidoId: string) {
  const payload = `${pedidoId}.${Date.now() + SETE_DIAS_MS}`;
  const assinatura = await crypto.subtle.sign(
    "HMAC",
    await chaveAssinatura(["sign"]),
    new TextEncoder().encode(payload),
  );
  return `${base64Url(new TextEncoder().encode(payload))}.${base64Url(new Uint8Array(assinatura))}`;
}

async function validarToken(token: string) {
  try {
    const [payloadCodificado, assinaturaCodificada, extra] = token.split(".");
    if (!payloadCodificado || !assinaturaCodificada || extra) throw new Error("Formato inválido");
    const payload = new TextDecoder().decode(decodificarBase64Url(payloadCodificado));
    const valido = await crypto.subtle.verify(
      "HMAC",
      await chaveAssinatura(["verify"]),
      decodificarBase64Url(assinaturaCodificada),
      new TextEncoder().encode(payload),
    );
    const [pedidoId, expiraEm, campoExtra] = payload.split(".");
    if (!valido || !pedidoId || !expiraEm || campoExtra || Number(expiraEm) <= Date.now()) {
      throw new Error("Ligação inválida ou expirada");
    }
    return pedidoId;
  } catch {
    throw new Error("Esta ligação de pagamento é inválida ou expirou.");
  }
}

export async function gerarLinkRetentativa(pedidoId: string) {
  const pedido = await buscarPedido(pedidoId);
  if (pedido.status === "paid") throw new Error("Este pedido já está pago.");
  if (pedido.status !== "pending" || pedido.metodo !== "stripe") throw new Error("Este pedido não permite nova tentativa.");
  const token = await criarToken(pedido.id);
  const origem = process.env["PUBLIC_URL"] || SITE_PUBLICO;
  const url = new URL("/retentar", origem);
  url.searchParams.set("token", token);
  return url.toString();
}

export async function obterResumoRetentativa(token: string) {
  const pedidoId = await validarToken(token);
  const pedido = await buscarPedido(pedidoId);
  if (pedido.status === "paid") return { status: "pago" as const, pedidoId: pedido.id, produto: pedido.produto, ...valoresPedido(pedido) };
  if (pedido.status !== "pending") throw new Error("Este pedido não permite nova tentativa.");
  return {
    status: "pendente" as const,
    pedidoId: pedido.id,
    produto: pedido.produto,
    ...valoresPedido(pedido),
  };
}

async function prepararIntent(pedido: PedidoRetentativa) {
  if (pedido.metodo !== "stripe") throw new Error("Este pedido não permite pagamento pela Stripe.");
  const { stripe, publishableKey } = await obterStripe();
  const valores = valoresPedido(pedido);
  const metodosPagamento: ("card" | "pix")[] = ehGorjeta(pedido.produto) ? metodosPagamentoCampanha(valores.moedaCobranca) : ["card"];
  let intent = pedido.provider_payment_id?.startsWith("pi_")
    ? await stripe.paymentIntents.retrieve(pedido.provider_payment_id)
    : null;

  if (intent?.status === "succeeded") return { tipo: "pago" as const, pedidoId: pedido.id, produto: pedido.produto, ...valoresPedido(pedido) };
  if (intent && ["processing", "requires_capture"].includes(intent.status)) {
    throw new Error("Já existe um pagamento em processamento para este pedido.");
  }

  const metadata = {
    ...(intent?.metadata ?? {}),
    pedido_id: pedido.id,
    produto: NOME_PRODUTO_STRIPE,
    moeda_apresentada: valores.moedaApresentada,
    moeda_cobranca: valores.moedaCobranca,
    valor_cobranca: String(valores.totalCobrancaCentavos),
    retentativa: "true",
  };
  const recibo = emailRecibo(pedido);

  if (intent && ["requires_payment_method", "requires_confirmation"].includes(intent.status)) {
    intent = await stripe.paymentIntents.update(
      intent.id,
      {
        amount: valores.totalCobrancaCentavos,
        currency: valores.moedaCobranca.toLowerCase(),
        payment_method_types: metodosPagamento,
        description: NOME_PRODUTO_STRIPE,
        metadata,
        ...(recibo ? { receipt_email: recibo } : {}),
      },
      { idempotencyKey: `retentativa-prepara:${intent.id}:${valores.totalCobrancaCentavos}` },
    );
  } else if (!intent || intent.status === "canceled") {
    intent = await stripe.paymentIntents.create(
      {
        amount: valores.totalCobrancaCentavos,
        currency: valores.moedaCobranca.toLowerCase(),
        payment_method_types: metodosPagamento,
        description: NOME_PRODUTO_STRIPE,
        metadata,
        ...(recibo ? { receipt_email: recibo } : {}),
      },
      { idempotencyKey: `retentativa-nova:${pedido.id}:${intent?.id ?? "inicial"}` },
    );
  } else if (intent.status !== "requires_action" || intent.currency !== valores.moedaCobranca.toLowerCase() || intent.amount !== valores.totalCobrancaCentavos) {
    throw new Error("O estado atual deste pagamento não permite uma nova tentativa.");
  }

  if (!intent.client_secret) throw new Error("Não foi possível abrir a nova tentativa.");
  await supabaseAdmin
    .from("pedidos")
    .update({ provider_payment_id: intent.id, gateway_session_id: intent.id, status: "pending" })
    .eq("id", pedido.id)
    .eq("status", "pending");

  return {
    tipo: "aberto" as const,
    clientSecret: intent.client_secret,
    publishableKey,
    pedidoId: pedido.id,
    providerPaymentId: intent.id,
    produto: pedido.produto,
    ...valores,
  };
}

export async function prepararRetentativaPorToken(token: string) {
  const pedidoId = await validarToken(token);
  const pedido = await buscarPedido(pedidoId);
  if (pedido.status === "paid") return { tipo: "pago" as const, pedidoId: pedido.id, produto: pedido.produto, ...valoresPedido(pedido) };
  if (pedido.status !== "pending") throw new Error("Este pedido não permite nova tentativa.");
  return prepararIntent(pedido);
}

export async function tentarNovamenteComCartao(pedidoId: string) {
  const pedido = await buscarPedido(pedidoId);
  if (pedido.status === "paid") return { status: "pago" as const, pedidoId: pedido.id };
  if (pedido.status !== "pending" || !pedido.provider_payment_id?.startsWith("pi_")) {
    throw new Error("Este pedido não permite nova cobrança.");
  }

  const { stripe } = await obterStripe();
  const original = await stripe.paymentIntents.retrieve(pedido.provider_payment_id);
  if (original.status === "succeeded") return { status: "pago" as const, pedidoId: pedido.id };
  const reutilizavel = dadosCartaoReutilizavel(original);
  if (!reutilizavel) {
    return { status: "precisa_link" as const, pedidoId: pedido.id, retryUrl: await gerarLinkRetentativa(pedido.id) };
  }

  try {
    const preparado = await prepararIntent(pedido);
    if (preparado.tipo === "pago") return { status: "pago" as const, pedidoId: pedido.id };
    await stripe.paymentIntents.update(
      preparado.providerPaymentId,
      {
        customer: reutilizavel.customerId,
        payment_method: reutilizavel.paymentMethodId,
      },
      { idempotencyKey: `retentativa-cartao:${preparado.providerPaymentId}:${reutilizavel.paymentMethodId}` },
    );
    const confirmado = await stripe.paymentIntents.confirm(
      preparado.providerPaymentId,
      { off_session: true },
      { idempotencyKey: `retentativa-confirma:${preparado.providerPaymentId}:${reutilizavel.paymentMethodId}` },
    );

    if (confirmado.status === "succeeded") {
      try {
        const { marcarPedidoPago } = await import("./pagamentos.functions");
        await marcarPedidoPago(pedido.id, { gateway_id: confirmado.id, gateway_session_id: confirmado.id });
        return { status: "pago" as const, pedidoId: pedido.id };
      } catch {
        return {
          status: "processando" as const,
          pedidoId: pedido.id,
          motivo: "A Stripe aprovou o pagamento; aguarda a sincronização antes de qualquer nova tentativa.",
        };
      }
    }
    if (confirmado.status === "processing") return { status: "processando" as const, pedidoId: pedido.id };
    return {
      status: "precisa_link" as const,
      pedidoId: pedido.id,
      retryUrl: await gerarLinkRetentativa(pedido.id),
      motivo: "O banco pediu uma confirmação do titular do cartão.",
    };
  } catch {
    return {
      status: "falhou" as const,
      pedidoId: pedido.id,
      retryUrl: await gerarLinkRetentativa(pedido.id),
      motivo: "O cartão voltou a ser recusado. Envia a ligação para o cliente confirmar o pagamento.",
    };
  }
}
