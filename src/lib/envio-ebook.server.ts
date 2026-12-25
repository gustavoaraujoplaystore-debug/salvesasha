import { FICHEIRO_EBOOK, MAX_TENTATIVAS_EBOOK, dataEnvioEbook, recebeEbook } from "./envio-ebook";

/**
 * Regista o envio do ebook para um donativo confirmado. Cada email recebe o
 * ebook uma única vez: donativos seguintes, ofertas extra e renovações mensais
 * não criam um segundo registo.
 */
export async function registarEnvioEbook(pedidoId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: pedido } = await supabaseAdmin
    .from("pedidos")
    .select("id, email, nome, produto, status, pago_em")
    .eq("id", pedidoId)
    .maybeSingle();
  if (!pedido || pedido.status !== "paid" || !recebeEbook(pedido.produto)) return;

  const pagoEm = pedido.pago_em ? new Date(pedido.pago_em) : new Date();
  const { error } = await supabaseAdmin.from("envios_ebook").insert({
    pedido_id: pedido.id,
    email: pedido.email.toLowerCase().trim(),
    nome: pedido.nome,
    pago_em: pagoEm.toISOString(),
    enviar_em: dataEnvioEbook(pagoEm).toISOString(),
  });
  // 23505: este email já tem o ebook registado.
  if (error && error.code !== "23505") console.error("registarEnvioEbook:", error.message);
}

export async function listarEnvios() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("envios_ebook")
    .select("id, email, nome, pago_em, enviar_em, status, enviado_em, erro")
    .order("pago_em", { ascending: false })
    .limit(500);
  if (error) throw new Error("Não foi possível carregar os envios.");
  return (data ?? []).map((e) => ({
    id: e.id,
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
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: pendentes, error } = await supabaseAdmin
    .from("envios_ebook")
    .select("id, email, nome, tentativas")
    .eq("status", "agendado")
    .lte("enviar_em", new Date().toISOString())
    .order("enviar_em", { ascending: true })
    .limit(LOTE);
  if (error) throw new Error(`envios_ebook: ${error.message}`);
  if (!pendentes || pendentes.length === 0) return { enviados: 0, pendentes: 0 };

  const { data: pdf, error: erroPdf } = await supabaseAdmin.storage.from(FICHEIRO_EBOOK.bucket).download(FICHEIRO_EBOOK.caminho);
  if (erroPdf || !pdf) throw new Error(`ebook: ${erroPdf?.message ?? "ficheiro em falta"}`);
  const conteudo = new Uint8Array(await pdf.arrayBuffer());

  const { sendTemplateEmail } = await import("./email-templates/send-email");
  const { DeliveryPaused } = await import("./email-templates/resend.server");
  const { EmailAPIError } = await import("@lovable.dev/email-js");
  let enviados = 0;
  for (const envio of pendentes) {
    try {
      const resultado = await sendTemplateEmail("ebook-doador", envio.email, {
        templateData: { nome: envio.nome ?? undefined },
        idempotencyKey: `ebook-doador-${envio.id}`,
        attachments: [{ filename: "21-dias-com-deus.pdf", content: conteudo, content_type: "application/pdf" }],
      });
      if (resultado.sent) {
        enviados += 1;
        await supabaseAdmin.from("envios_ebook").update({ status: "enviado", enviado_em: new Date().toISOString(), erro: null }).eq("id", envio.id);
      } else {
        await supabaseAdmin.from("envios_ebook").update({ status: "bloqueado", erro: "Este endereço não aceita emails nossos." }).eq("id", envio.id);
      }
    } catch (e) {
      if (e instanceof DeliveryPaused) {
        console.error("Envio de e-books pausado:", e.message);
        break;
      }
      const api = e instanceof EmailAPIError ? e : null;
      // Serviço indisponível ou limite por hora: tenta de novo na próxima hora, sem contar como falha.
      if (api && (api.code === "domain_not_verified" || api.code === "emails_disabled" || api.status === 429)) {
        console.error("enviarEbooksPendentes: envio adiado:", api.code);
        break;
      }
      console.error("enviarEbooksPendentes:", e);
      const tentativas = envio.tentativas + 1;
      await supabaseAdmin
        .from("envios_ebook")
        .update({
          tentativas,
          erro: "O envio falhou" + (api?.code ? ` (${api.code})` : "") + ".",
          ...(tentativas >= MAX_TENTATIVAS_EBOOK ? { status: "falhou" } : {}),
        })
        .eq("id", envio.id);
    }
  }
  return { enviados, pendentes: pendentes.length };
}
