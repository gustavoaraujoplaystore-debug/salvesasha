import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Check, Copy, RefreshCw, RotateCcw, ShieldCheck } from "lucide-react";
import { formatarCentavosCampanha } from "@/lib/moedas";
import {
  gerarLinkCobranca,
  listarCobrancasComErro,
  tentarCobrancaNovamente,
} from "@/lib/retentativas.functions";

const titulo = "Recuperar cobranças — 21 Dias com Deus";

export const Route = createFileRoute("/_authenticated/admin/cobrancas")({
  head: () => ({
    meta: [
      { title: titulo },
      { name: "description", content: "Área administrativa para recuperar pagamentos recusados ou não concluídos." },
      { property: "og:title", content: titulo },
      { property: "og:description", content: "Gestão segura de novas tentativas de pagamento." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminCobrancas,
});

type Cobranca = Awaited<ReturnType<typeof listarCobrancasComErro>>[number];

function AdminCobrancas() {
  const [cobrancas, setCobrancas] = useState<Cobranca[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [copiado, setCopiado] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setCobrancas(await listarCobrancasComErro());
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar as cobranças.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function guardarLink(pedidoId: string, retryUrl: string) {
    setLinks((atual) => ({ ...atual, [pedidoId]: retryUrl }));
  }

  async function gerarLink(pedidoId: string) {
    setOcupado(pedidoId);
    setErro(null);
    setAviso(null);
    try {
      const resultado = await gerarLinkCobranca({ data: { pedidoId } });
      await guardarLink(pedidoId, resultado.retryUrl);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível gerar a ligação.");
    } finally {
      setOcupado(null);
    }
  }

  async function tentar(cobranca: Cobranca) {
    const confirmado = window.confirm(
      `Confirmar uma nova tentativa de ${formatarCentavosCampanha(cobranca.totalCobrancaCentavos, cobranca.moedaCobranca)} no cartão previamente autorizado?`,
    );
    if (!confirmado) return;
    setOcupado(cobranca.pedidoId);
    setErro(null);
    setAviso(null);
    try {
      const resultado = await tentarCobrancaNovamente({ data: { pedidoId: cobranca.pedidoId } });
      if ("retryUrl" in resultado) await guardarLink(cobranca.pedidoId, resultado.retryUrl);
      if (resultado.status === "pago") {
        setCobrancas((atual) => atual.filter((item) => item.pedidoId !== cobranca.pedidoId));
        setAviso("Pagamento confirmado. O pedido foi atualizado sem criar uma segunda compra.");
      } else if (resultado.status === "processando") {
        setAviso("O pagamento está em processamento. Aguarda a confirmação antes de tentar novamente.");
      } else {
        setAviso(("motivo" in resultado ? resultado.motivo : null) ?? "Este pagamento precisa da confirmação do cliente pela ligação gerada.");
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível tentar novamente.");
    } finally {
      setOcupado(null);
    }
  }

  async function copiar(pedidoId: string) {
    const link = links[pedidoId];
    if (!link) return;
    await navigator.clipboard.writeText(link);
    setCopiado(pedidoId);
    window.setTimeout(() => setCopiado(null), 1800);
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary">
            <ShieldCheck className="size-4" /> Área administrativa
          </p>
          <h1 className="text-3xl">Recuperar cobranças</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Consulta pagamentos recusados ou não concluídos. A mesma cobrança é reutilizada para evitar duplicação.
          </p>
          <Link to="/admin/ebooks" className="mt-3 inline-block text-sm font-semibold text-primary underline">
            Ver envios do ebook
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
      {aviso ? <p className="mt-6 rounded-xl bg-accent p-4 text-sm text-accent-foreground">{aviso}</p> : null}

      {!carregando && cobrancas.length === 0 && !erro ? (
        <div className="card-soft mt-8 p-8 text-center">
          <h2 className="text-xl">Nenhuma cobrança pendente</h2>
          <p className="mt-2 text-sm text-muted-foreground">Quando um pagamento falhar ou ficar incompleto, ele aparecerá aqui.</p>
        </div>
      ) : null}

      <div className="mt-8 space-y-4">
        {cobrancas.map((cobranca) => (
          <article key={cobranca.pedidoId} className="card-soft p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="break-all text-lg font-semibold">{cobranca.nome || cobranca.email}</h2>
                <p className="mt-1 break-all text-sm text-muted-foreground">{cobranca.email}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {new Date(cobranca.criadoEm).toLocaleString("pt-BR")} · {cobranca.produto}
                </p>
              </div>
              <div className="text-right">
                <strong className="text-lg">{formatarCentavosCampanha(cobranca.totalCobrancaCentavos, cobranca.moedaCobranca)}</strong>
                {cobranca.moedaApresentada !== cobranca.moedaCobranca ? (
                  <p className="text-xs text-muted-foreground">
                    Original: {formatarCentavosCampanha(cobranca.valorApresentadoCentavos, cobranca.moedaApresentada)}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-muted/50 p-3 text-sm">
              <p><span className="font-semibold">Estado:</span> {cobranca.statusStripe}</p>
              <p className="mt-1 text-muted-foreground">{cobranca.erro}</p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {cobranca.podeAutomatico ? (
                <button
                  type="button"
                  onClick={() => void tentar(cobranca)}
                  disabled={ocupado === cobranca.pedidoId}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
                >
                  <RotateCcw className="size-4" />
                  {ocupado === cobranca.pedidoId ? "A processar..." : "Tentar cartão autorizado"}
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => void gerarLink(cobranca.pedidoId)}
                disabled={ocupado === cobranca.pedidoId}
                className="rounded-full border border-border px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                Gerar ligação de pagamento
              </button>
            </div>

            {links[cobranca.pedidoId] ? (
              <div className="mt-4 rounded-xl border border-border p-3">
                <p className="break-all text-xs text-muted-foreground">{links[cobranca.pedidoId]}</p>
                <button
                  type="button"
                  onClick={() => void copiar(cobranca.pedidoId)}
                  className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary"
                >
                  {copiado === cobranca.pedidoId ? <Check className="size-4" /> : <Copy className="size-4" />}
                  {copiado === cobranca.pedidoId ? "Ligação copiada" : "Copiar ligação"}
                </button>
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </main>
  );
}
