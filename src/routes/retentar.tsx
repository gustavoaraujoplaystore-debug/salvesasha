import type { MoedaCampanha } from "@/lib/moedas";
import { createFileRoute, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { CheckCircle2, LockKeyhole } from "lucide-react";
import { CartaoForm } from "@/components/cartao-form";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { obterRetentativa, prepararRetentativa } from "@/lib/retentativas.functions";
import { dispararPurchase } from "@/lib/purchase-track";
import { formatarCentavosCampanha } from "@/lib/moedas";

const titulo = "Concluir pagamento — 21 Dias com Deus";

export const Route = createFileRoute("/retentar")({
  head: () => ({
    meta: [
      { title: titulo },
      { name: "description", content: "Nova tentativa segura de um pagamento que não foi concluído." },
      { property: "og:title", content: titulo },
      { property: "og:description", content: "Confirma o pagamento pendente numa página segura." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  validateSearch: z.object({ token: z.string().optional() }),
  component: RetentarPagamento,
});

type Resumo = {
  pedidoId: string;
  produto: string;
  moedaApresentada: MoedaCampanha;
  moedaCobranca: MoedaCampanha;
  valorApresentadoCentavos: number;
  totalCobrancaCentavos: number;
};

type Cartao = Resumo & { clientSecret: string; publishableKey: string };

function eur(centavos: number) {
  return (centavos / 100).toLocaleString("pt-PT", { style: "currency", currency: "EUR" });
}

function RetentarPagamento() {
  const { token } = useSearch({ from: "/retentar" });
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [cartao, setCartao] = useState<Cartao | null>(null);
  const [pago, setPago] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setErro("A ligação de pagamento está incompleta.");
      setCarregando(false);
      return;
    }
    obterRetentativa({ data: { token } })
      .then((resultado) => {
        if (resultado.status === "pago") {
          setPago(true);
        } else {
          setResumo({
            pedidoId: resultado.pedidoId,
            produto: resultado.produto,
            moedaApresentada: resultado.moedaApresentada,
            moedaCobranca: resultado.moedaCobranca,
            valorApresentadoCentavos: resultado.valorApresentadoCentavos,
            totalCobrancaCentavos: resultado.totalCobrancaCentavos,
          });
        }
      })
      .catch((e) => setErro(e instanceof Error ? e.message : "Não foi possível abrir esta tentativa."))
      .finally(() => setCarregando(false));
  }, [token]);

  async function abrirPagamento() {
    if (!token) return;
    setCarregando(true);
    setErro(null);
    try {
      const resultado = await prepararRetentativa({ data: { token } });
      if (resultado.tipo === "pago") {
        setPago(true);
      } else {
        setCartao({
          clientSecret: resultado.clientSecret,
          publishableKey: resultado.publishableKey,
          pedidoId: resultado.pedidoId,
          produto: resultado.produto,
          moedaApresentada: resultado.moedaApresentada,
          moedaCobranca: resultado.moedaCobranca,
          valorApresentadoCentavos: resultado.valorApresentadoCentavos,
          totalCobrancaCentavos: resultado.totalCobrancaCentavos,
        });
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível abrir o pagamento.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-lg px-5 py-14">
        <div className="card-soft p-6">
          {pago ? (
            <div className="py-8 text-center">
              <CheckCircle2 className="mx-auto size-12 text-primary" />
              <h1 className="mt-4 text-2xl">Pagamento confirmado</h1>
              <p className="mt-2 text-sm text-muted-foreground">Esta ligação já não permite outra cobrança.</p>
            </div>
          ) : (
            <>
              <p className="flex items-center gap-2 text-sm font-semibold text-primary">
                <LockKeyhole className="size-4" /> Pagamento seguro
              </p>
              <h1 className="mt-3 text-2xl">Concluir a tua compra</h1>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                A tentativa anterior não foi concluída. Confirma agora sem criar um segundo pedido.
              </p>

              {resumo ? (
                <div className="mt-6 rounded-xl bg-accent/60 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm font-semibold">Total da cobrança</span>
                    <strong className="text-xl">{formatarCentavosCampanha(resumo.totalCobrancaCentavos, resumo.moedaCobranca)}</strong>
                  </div>
                  {resumo.moedaApresentada !== resumo.moedaCobranca ? (
                    <p className="mt-1 text-right text-xs text-muted-foreground">
                      Valor original: {eur(resumo.valorApresentadoCentavos)} · conversão 1 € = R$ 6,00
                    </p>
                  ) : null}
                </div>
              ) : null}

              {erro ? <p role="alert" className="mt-5 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{erro}</p> : null}

              {cartao ? (
                <div className="mt-6">
                  <CartaoForm
                    clientSecret={cartao.clientSecret}
                    publishableKey={cartao.publishableKey}
                    pedidoId={cartao.pedidoId}
                    totalCentavos={cartao.totalCobrancaCentavos}
                    lang={cartao.produto === "doacao" ? "pt-PT" : "pt"}
                    variant={cartao.produto === "doacao" ? "cause" : "default"}
                    somenteLink={cartao.produto === "doacao"}
                    valorFormatado={formatarCentavosCampanha(cartao.totalCobrancaCentavos, cartao.moedaCobranca)}
                    onPago={(pedidoId) => {
                      setPago(true);
                      void dispararPurchase(pedidoId);
                    }}
                    onVoltar={() => setCartao(null)}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void abrirPagamento()}
                  disabled={carregando || !resumo}
                  className="mt-6 w-full rounded-full bg-primary py-3.5 font-semibold text-primary-foreground disabled:opacity-60"
                >
                  {carregando ? "A carregar..." : "Continuar para o pagamento"}
                </button>
              )}
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
