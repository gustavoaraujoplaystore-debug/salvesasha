import { useTraducaoCampanha } from "@/hooks/use-idioma-checkout";
import { ehGorjeta } from "@/lib/produto-gorjeta";
import type { MoedaCampanha } from "@/lib/moedas";
import { createFileRoute, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { CheckCircle2, LockKeyhole } from "lucide-react";
import { CartaoForm } from "@/components/cartao-form-lazy";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { obterRetentativa, prepararRetentativa } from "@/lib/retentativas.functions";
import { dispararPurchase } from "@/lib/purchase-track";
import { formatarCentavosCampanha, idiomaDaMoeda } from "@/lib/moedas";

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
type ContextoCampanha = { produto: string; moeda: MoedaCampanha };

function eur(centavos: number) {
  return (centavos / 100).toLocaleString("pt-PT", { style: "currency", currency: "EUR" });
}

function RetentarPagamento() {
  const { token } = useSearch({ from: "/retentar" });
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [cartao, setCartao] = useState<Cartao | null>(null);
  const [contexto, setContexto] = useState<ContextoCampanha | null>(null);
  const [pago, setPago] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const { en, lang, pais, t, traduzir } = useTraducaoCampanha(contexto?.moeda ?? "EUR");

  useEffect(() => {
    if (!ehGorjeta(contexto?.produto)) return;
    const idiomaAnterior = document.documentElement.lang;
    const tituloPagina = traduzir(en ? "Complete payment — 21 Dias com Deus" : titulo);
    const descricaoPagina = traduzir(en
      ? "Securely complete a payment that was not finished."
      : "Nova tentativa segura de um pagamento que não foi concluído.");
    document.documentElement.lang = lang;
    document.title = tituloPagina;
    document.querySelector('meta[name="description"]')?.setAttribute("content", descricaoPagina);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", tituloPagina);
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", descricaoPagina);
    return () => {
      document.documentElement.lang = idiomaAnterior;
    };
  }, [contexto, en, lang]);

  useEffect(() => {
    if (!token) {
      setErro("A ligação de pagamento está incompleta.");
      setCarregando(false);
      return;
    }
    obterRetentativa({ data: { token } })
      .then((resultado) => {
        setContexto({ produto: resultado.produto, moeda: resultado.moedaApresentada });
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
      setContexto({ produto: resultado.produto, moeda: resultado.moedaApresentada });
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
      setErro(traduzir(en ? "We couldn't open the payment. Please try again." : e instanceof Error ? e.message : "Não foi possível abrir o pagamento."));
    } finally {
      setCarregando(false);
    }
  }

  const campanha = ehGorjeta(contexto?.produto);

  return (
    <div className={campanha ? "donation-page min-h-screen" : "min-h-screen"}>
      {campanha ? (
        <header className="border-b border-border bg-card">
          <div className="mx-auto flex max-w-lg items-center gap-2 px-5 py-4 text-sm font-bold text-primary">
            <LockKeyhole className="size-4" aria-hidden="true" /> 21 Dias com Deus
          </div>
        </header>
      ) : <SiteHeader />}
      <main data-checkout data-etapa className="mx-auto max-w-lg px-5 py-14">
        <div className="card-soft p-6">
          {pago ? (
            <div className="py-8 text-center">
              <CheckCircle2 className="mx-auto size-12 text-primary" />
              <h1 className="mt-4 text-2xl">{t("Pagamento confirmado", "Payment confirmed")}</h1>
              <p className="mt-2 text-sm text-muted-foreground">{t("Esta ligação já não permite outra cobrança.", "This link can no longer be used for another charge.")}</p>
            </div>
          ) : (
            <>
              <p className="flex items-center gap-2 text-sm font-semibold text-primary">
                <LockKeyhole className="size-4" /> {t("Pagamento seguro", "Secure payment")}
              </p>
              <h1 className="mt-3 text-2xl">{campanha ? t("Concluir o teu donativo", "Complete your donation") : "Concluir a tua compra"}</h1>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {t("A tentativa anterior não foi concluída. Confirma agora sem criar um segundo pedido.", "The previous attempt wasn't completed. Confirm now without creating a second order.")}
              </p>

              {resumo ? (
                <div className="mt-6 rounded-xl bg-accent/60 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm font-semibold">{t("Total da cobrança", "Payment total")}</span>
                    <strong className="text-xl">{formatarCentavosCampanha(resumo.totalCobrancaCentavos, resumo.moedaCobranca)}</strong>
                  </div>
                  {resumo.moedaApresentada !== resumo.moedaCobranca ? (
                    <p className="mt-1 text-right text-xs text-muted-foreground">
                      {t("Valor original", "Original amount")}: {eur(resumo.valorApresentadoCentavos)} · {t("conversão 1 € = R$ 6,00", "conversion €1 = R$ 6.00")}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {erro ? <p role="alert" className="mt-5 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{erro}</p> : null}

              {cartao ? (
                <div data-etapa className="mt-6">
                  <CartaoForm
                    clientSecret={cartao.clientSecret}
                    publishableKey={cartao.publishableKey}
                    pedidoId={cartao.pedidoId}
                    totalCentavos={cartao.totalCobrancaCentavos}
                    lang={ehGorjeta(cartao.produto) ? lang : "pt"}
                    pais={pais}
                    variant={ehGorjeta(cartao.produto) ? "cause" : "default"}
                    somenteLink={ehGorjeta(cartao.produto)}
                    permitirPix={ehGorjeta(cartao.produto) && cartao.moedaCobranca === "BRL"}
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
                  {carregando ? t("A carregar...", "Loading...") : t("Continuar para o pagamento", "Continue to payment")}
                </button>
              )}
            </>
          )}
        </div>
      </main>
      {campanha ? (
        <footer className="px-5 pb-8 text-center text-xs text-muted-foreground">
          {t("Pagamento seguro processado pela Stripe.", "Secure payment processed by Stripe.")}
        </footer>
      ) : <SiteFooter />}
    </div>
  );
}
