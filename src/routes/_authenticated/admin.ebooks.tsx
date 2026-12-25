import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { BookOpen, RefreshCw } from "lucide-react";
import { emailParaEbook, estadoEnvioEbook, type EstadoEnvioEbook } from "@/lib/envio-ebook";
import { listarEnviosEbook } from "@/lib/envio-ebook.functions";

const titulo = "Envios do ebook — 21 Days Closer to God";

export const Route = createFileRoute("/_authenticated/admin/ebooks")({
  head: () => ({
    meta: [
      { title: titulo },
      { name: "description", content: "Registo dos envios do ebook 21 Days Closer to God aos doadores." },
      { property: "og:title", content: titulo },
      { property: "og:description", content: "Registo dos envios do ebook aos doadores." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminEbooks,
});

type Envio = Awaited<ReturnType<typeof listarEnviosEbook>>[number];

const ROTULOS: Record<EstadoEnvioEbook | "sem_email", { texto: string; classe: string }> = {
  sem_email: { texto: "Sem e-mail válido", classe: "bg-accent text-accent-foreground" },
  agendado: { texto: "Agendado", classe: "bg-muted text-muted-foreground" },
  a_enviar: { texto: "Em processamento", classe: "bg-accent text-accent-foreground" },
  enviado: { texto: "Aceito pelo Resend", classe: "bg-primary text-primary-foreground" },
  falhou: { texto: "Falhou", classe: "bg-destructive/10 text-destructive" },
  bloqueado: { texto: "Bloqueado", classe: "bg-destructive/10 text-destructive" },
};

const data = (iso: string) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

function AdminEbooks() {
  const [envios, setEnvios] = useState<Envio[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setEnvios(await listarEnviosEbook());
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar os envios.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const agora = new Date();
  const linhas = envios.map((e) => ({
    ...e,
    estado: !emailParaEbook(e.email) && e.status !== "enviado"
      ? "sem_email" as const
      : estadoEnvioEbook(e.status, new Date(e.enviarEm), agora),
  }));
  const semEmail = linhas.filter((e) => e.estado === "sem_email").length;
  const enviados = linhas.filter((e) => e.estado === "enviado").length;

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary">
            <BookOpen className="size-4" /> Área administrativa
          </p>
          <h1 className="text-3xl">Envios do ebook</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Cada doador recebe o ebook «21 Days Closer to God» uma única vez. A fila é verificada a cada 15 minutos e o envio fica disponível 48 horas após a confirmação do pagamento.
          </p>
          <Link to="/admin/cobrancas" className="mt-3 inline-block text-sm font-semibold text-primary underline">
            Ver cobranças
          </Link>
        </div>
        <button
          type="button"
          onClick={() => void carregar()}
          disabled={carregando}
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold disabled:opacity-60"
        >
          <RefreshCw className={`size-4 ${carregando ? "animate-spin" : ""}`} /> Atualizar
        </button>
      </div>

      {erro ? <p role="alert" className="mt-6 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{erro}</p> : null}

      {!carregando && !erro ? (
        <p className="mt-6 text-sm text-muted-foreground">
          {linhas.length} registados · {enviados} aceitos pelo Resend · {semEmail} sem e-mail válido
        </p>
      ) : null}

      {!carregando && linhas.length === 0 && !erro ? (
        <div className="card-soft mt-4 p-8 text-center">
          <h2 className="text-xl">Ainda não há envios registados</h2>
          <p className="mt-2 text-sm text-muted-foreground">O primeiro pagamento confirmado com e-mail válido entra na fila.</p>
        </div>
      ) : null}

      <div className="mt-4 space-y-3">
        {linhas.map((e) => (
          <article key={e.id} className="card-soft grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 p-5">
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold">{e.nome || emailParaEbook(e.email) || "Doador sem e-mail"}</h2>
              <p className="break-all text-sm text-muted-foreground">{emailParaEbook(e.email) || "Endereço não informado"}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                Pago em {data(e.pagoEm)} · {e.estado === "sem_email" ? "Envio indisponível" : e.enviadoEm ? `Aceito em ${data(e.enviadoEm)}` : `Envio previsto para ${data(e.enviarEm)}`}
              </p>
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer font-semibold">Histórico do envio</summary>
                <div className="mt-2 space-y-1 break-all text-xs text-muted-foreground">
                  <p>Pedido · {e.pedidoId}</p>
                  {e.arquivo && <p>{e.arquivo} · versão {e.versao?.slice(0, 12)}</p>}
                  {e.resendId && <p>Resend · {e.resendId}</p>}
                  <ol className="space-y-1">
                    {e.historico.map((item, i) => (
                      <li key={i}>{data(item.em)} · {ROTULOS[item.estado as EstadoEnvioEbook]?.texto ?? item.estado}{item.erro ? " — " + item.erro : ""}</li>
                    ))}
                  </ol>
                  {!e.historico.length && <p>Sem tentativas registradas.</p>}
                </div>
              </details>
              {e.erro ? <p className="mt-1 text-xs text-destructive">{e.erro}</p> : null}
            </div>
            <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${ROTULOS[e.estado].classe}`}>
              {ROTULOS[e.estado].texto}
            </span>
          </article>
        ))}
      </div>
    </main>
  );
}
