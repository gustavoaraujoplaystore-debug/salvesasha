import { enviarTelegram } from "./telegram-aviso.server";
import { nomePaisNotificacao, tipoOfertaDaCampanha } from "./dados-notificacao";

type Clique = {
  campanha: string; valorCentavos: number; mensal: boolean; moeda: string;
  chaveIdempotencia?: string | undefined; ofertaPara?: string | undefined; pais: string | null;
};
const nomes = new Map([["nepal", "Scarlett"], ["scarlett", "Scarlett"], ["betty", "Betty"], ["shamila", "Shamila"], ["ayla", "Ayla"]]);
const recentes = new Map<string, number>();
function reservar(chave: string, ms: number) {
  const agora = Date.now();
  if ((recentes.get(chave) ?? 0) > agora) return false;
  if (recentes.size >= 4096) recentes.delete(recentes.keys().next().value!);
  recentes.set(chave, agora + ms);
  return true;
}

export async function avisarClique(d: Clique, origem?: string, consultar = fetch) {
  const token = process.env["TELEGRAM_BOT_TOKEN"]?.trim();
  const chat = process.env["TELEGRAM_CHAT_ID"]?.trim();
  if (!token || !chat || !/^[1-9]\d*$/.test(chat)) return false;
  const nome = nomes.get(d.campanha.split("-oferta-")[0]!);
  if (!nome) return false;
  if (d.chaveIdempotencia && !reservar("id:" + d.chaveIdempotencia, 60000)) return true;
  if (origem && !reservar("ip:" + origem + ":" + nome, 1500)) return true;
  const oferta = tipoOfertaDaCampanha(d.campanha);
  const alvos = d.ofertaPara?.split("+").map(k => nomes.get(k)).filter(Boolean).join(", ");
  const valor = new Intl.NumberFormat("pt-BR", { style: "currency", currency: d.moeda }).format(d.valorCentavos / 100);
  const texto = [
    "🛒 Checkout iniciado",
    "⏳ Intenção de doação · pagamento não confirmado",
    "🎯 Campanha: " + nome,
    ...(oferta ? ["🛍️ " + (oferta === "upsell" ? "Upsell" : "Oferta adicional") + (alvos ? " · " + alvos : "")] : []),
    "💰 " + valor + (d.mensal ? " · Mensal" : " · Uma vez"),
    "🌍 " + nomePaisNotificacao(d.pais),
  ].join("\n");
  await enviarTelegram({ token, chat, texto, tipo: "clique" }, undefined, consultar);
  return true;
}
