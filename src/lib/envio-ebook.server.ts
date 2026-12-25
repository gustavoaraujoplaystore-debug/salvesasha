import { emailParaEbook, FICHEIRO_EBOOK, MAX_TENTATIVAS_EBOOK, dataEnvioEbook, recebeEbook } from "./envio-ebook";

/**
 * Regista o envio do ebook para um donativo confirmado. Cada email recebe o
 * ebook uma única vez: donativos seguintes, ofertas extra e renovações mensais
 * não criam um segundo registo.
 */
export async function registarEnvioEbook(pedidoId: string) {
  const { supabaseAdmin } = await import("../integrations/supabase/client.server");
  const { data: pedido } = await supabaseAdmin
    .from("pedidos")
    .select("id, email, nome, produto, status, pago_em")
    .eq("id", pedidoId)
    .maybeSingle();
  if (!pedido || pedido.status !== "paid" || !recebeEbook(pedido.produto)) return;

  const email = emailParaEbook(pedido.email);
  if (!email) return;
  const pagoEm = pedido.pago_em ? new Date(pedido.pago_em) : new Date();
  const { error } = await supabaseAdmin.from("envios_ebook").insert({
    pedido_id: pedido.id,
    email,
    nome: pedido.nome,
    pago_em: pagoEm.toISOString(),
    enviar_em: dataEnvioEbook(pagoEm).toISOString(),
  });
  // 23505: este email já tem o ebook registado.
  if (error && error.code !== "23505") console.error("registarEnvioEbook:", error.message);
}

export async function listarEnvios() {
  const { supabaseAdmin } = await import("../integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("envios_ebook")
    .select("id, pedido_id, email, nome, pago_em, enviar_em, status, enviado_em, erro, resend_id, arquivo, versao, historico")
    .order("pago_em", { ascending: false })
    .limit(500);
  if (error) throw new Error("Não foi possível carregar os envios.");
  return (data ?? []).map((e) => ({
    id: e.id,
    pedidoId: e.pedido_id,
    resendId: e.resend_id,
    arquivo: e.arquivo,
    versao: e.versao,
    historico: (Array.isArray(e.historico) ? e.historico : []) as { em: string; estado: string; erro: string | null }[],
    email: e.email,
    nome: e.nome,
    pagoEm: e.pago_em,
    enviarEm: e.enviar_em,
    status: e.status,
    enviadoEm: e.enviado_em,
    erro: e.erro,
  }));
}

const LOTE = 8;

/**
 * Envia o ebook aos registos cuja data já chegou e regista o resultado real de
 * cada um. Pára o lote quando o serviço de email não está disponível, para os
 * registos continuarem agendados em vez de falharem.
 */
export async function enviarEbooksPendentes() {
  const { supabaseAdmin } = await import("../integrations/supabase/client.server");
  // Uma execução interrompida libera a reserva após 30 minutos.
  const limite = new Date(Date.now() - 30 * 60_000).toISOString();
  const { data: pendentes, error } = await supabaseAdmin
    .from("envios_ebook")
    .select("id, email, nome, tentativas, updated_at")
    .or(`status.eq.agendado,and(status.eq.a_enviar,updated_at.lt.${limite})`)
    .not("email", "like", "%.sem-email")
    .lte("enviar_em", new Date().toISOString())
    .order("enviar_em", { ascending: true })
    .limit(LOTE);
  if (error) throw new Error(`envios_ebook: ${error.message}`);
  if (!pendentes || pendentes.length === 0) return { enviados: 0, pendentes: 0 };

  const { data: pdf, error: erroPdf } = await supabaseAdmin.storage.from(FICHEIRO_EBOOK.bucket).download(FICHEIRO_EBOOK.caminho);
  if (erroPdf || !pdf) throw new Error(`ebook: ${erroPdf?.message ?? "ficheiro em falta"}`);
  const conteudo = new Uint8Array(await pdf.arrayBuffer());

  const digest = await crypto.subtle.digest("SHA-256", conteudo);
  const versao = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, "0")).join("");
  const { sendTemplateEmail } = await import("./email-templates/send-email");
  const { DeliveryPaused } = await import("./email-templates/resend.server");
  const { EmailAPIError } = await import("@lovable.dev/email-js");
  let enviados = 0;
  for (const envio of pendentes) {
    // A atualização condicional reserva a linha para um único executor.
    const { data: reserva, error: erroReserva } = await supabaseAdmin
      .from("envios_ebook").update({ status: "a_enviar", arquivo: FICHEIRO_EBOOK.caminho, versao, updated_at: new Date().toISOString() })
      .eq("id", envio.id).eq("updated_at", envio.updated_at)
      .in("status", ["agendado", "a_enviar"]).select("updated_at").maybeSingle();
    if (erroReserva) throw new Error("Não foi possível reservar o envio.");
    if (!reserva) continue;
    const salvar = async (dados: { status: string; erro: string | null; enviado_em?: string; tentativas?: number; resend_id?: string }) => {
      const { error } = await supabaseAdmin.from("envios_ebook").update(dados)
        .eq("id", envio.id).eq("status", "a_enviar").eq("updated_at", reserva.updated_at).select("id").single();
      if (error) throw new Error("Não foi possível confirmar o estado do envio.");
    };
    const email = emailParaEbook(envio.email);
    if (!email) {
      await salvar({ status: "bloqueado", erro: "Falta um e-mail válido." });
      continue;
    }
    let enviado: boolean;
    let resendId: string | undefined;
    try {
      const resultado = await sendTemplateEmail("ebook-doador", email, {
        templateData: { nome: envio.nome ?? undefined },
        idempotencyKey: `ebook-doador-${envio.id}`,
        attachments: [{ filename: FICHEIRO_EBOOK.caminho, content: conteudo, content_type: "application/pdf" }],
      });
      enviado = resultado.sent;
      if (resultado.sent) resendId = resultado.resendId;
    } catch (e) {
      const api = e instanceof EmailAPIError ? e : null;
      if (e instanceof DeliveryPaused || (api && (api.code === "domain_not_verified" || api.code === "emails_disabled" || api.status === 429))) {
        await salvar({ status: "agendado", erro: "Serviço de envio temporariamente indisponível." });
        console.warn("ebook-cron: envio adiado", api?.code ?? "provedor indisponível");
        break;
      }
      const tentativas = envio.tentativas + 1;
      await salvar({
        status: tentativas >= MAX_TENTATIVAS_EBOOK ? "falhou" : "agendado",
        tentativas,
        erro: "O envio falhou" + (api?.code ? ` (${api.code})` : "") + ".",
      });
      continue;
    }
    if (enviado) {
      await salvar({ status: "enviado", ...(resendId ? { resend_id: resendId } : {}), enviado_em: new Date().toISOString(), erro: null });
      enviados++;
    } else {
      await salvar({ status: "bloqueado", erro: "Este endereço não aceita emails nossos." });
    }
  }
  return { enviados, pendentes: pendentes.length };
}
