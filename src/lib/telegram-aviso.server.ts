import { resumoAssinaturas } from "./resumo-assinaturas.server";

type Destino = { token: string; chat: string; texto: string; tipo: string; html?: boolean };

export async function enviarTelegram({ token, chat, texto, tipo, html }: Destino, mensagem?: number, consultar = fetch) {
  const inicio = Date.now();
  const metodo = mensagem ? "editMessageText" : "sendMessage";
  const res = await consultar(`https://api.telegram.org/bot${token}/${metodo}`, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(6000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text: texto, message_id: mensagem, parse_mode: html ? "HTML" : undefined }),
  });
  const dados = await res.json() as { ok: boolean; result?: { message_id?: number }; parameters?: { retry_after?: number } };
  console.info("telegram", { tipo, metodo, ms: Date.now() - inicio, status: res.status, retry: dados.parameters?.retry_after });
  if (!res.ok || !dados.ok) throw new Error("Telegram indisponível");
  return dados.result?.message_id;
}

// Falhar na edição nunca deve repetir a notificação original.
export async function completarResumo(destino: Destino, mensagem: number, chave: string, consultar = fetch) {
  try {
    const linhas = await resumoAssinaturas(chave, consultar);
    const resumo = linhas.join("\n");
    const seguro = destino.html ? resumo.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;") : resumo;
    await enviarTelegram({ ...destino, texto: destino.texto + "\n\n" + seguro }, mensagem, consultar);
  } catch {
    console.error("Não foi possível atualizar o resumo no Telegram");
  }
}
