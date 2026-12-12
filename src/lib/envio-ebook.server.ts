import { dataEnvioEbook, recebeEbook } from "./envio-ebook";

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
