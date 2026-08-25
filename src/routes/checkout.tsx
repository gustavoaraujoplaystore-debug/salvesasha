import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { PRECO_PRINCIPAL, PRECO_UPSELL_1, PRECO_UPSELL_2, brl, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { criarPagamentoCartao, criarPixMercadoPago } from "@/lib/pagamentos.functions";
import { CartaoForm } from "@/components/cartao-form";
import { getFbCookies, trackPixel } from "@/components/meta-pixel";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — 21 Dias Mais Perto de Deus" },
      {
        name: "description",
        content: "Finalize a compra do programa digital 21 Dias Mais Perto de Deus por R$ 19,90.",
      },
      { property: "og:title", content: "Checkout — 21 Dias Mais Perto de Deus" },
      { property: "og:description", content: "Produto digital por R$ 19,90, com acesso imediato." },
    ],
  }),
  validateSearch: z.object({
    upsell: z.enum(["none", "oracao30", "diario"]).optional(),
  }),
  component: Checkout,
});

const opcoes = [0, 5, 10, 20];

function useUtmParams() {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  return {
    utm_source: params.get("utm_source") || undefined,
    utm_medium: params.get("utm_medium") || undefined,
    utm_campaign: params.get("utm_campaign") || undefined,
    utm_content: params.get("utm_content") || undefined,
    utm_term: params.get("utm_term") || undefined,
  };
}

function Checkout() {
  const { upsell = "none" } = useSearch({ from: "/checkout" });
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [contribuicao, setContribuicao] = useState(0);
  const [outro, setOutro] = useState("");
  const [usarOutro, setUsarOutro] = useState(false);
  const [metodo, setMetodo] = useState<"cartao" | "pix">("pix");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const navigate = useNavigate();
  const criarCartao = useServerFn(criarPagamentoCartao);
  const [cartao, setCartao] = useState<{
    clientSecret: string;
    publishableKey: string;
    pedidoId: string;
    totalCentavos: number;
  } | null>(null);
  const checkoutPix = useServerFn(criarPixMercadoPago);

  const donation = usarOutro ? Math.max(0, Number(outro.replace(",", ".")) || 0) : contribuicao;
  const utms = useUtmParams();

  const upsellPreco = upsell === "oracao30" ? PRECO_UPSELL_1 : upsell === "diario" ? PRECO_UPSELL_2 : 0;
  const total = PRECO_PRINCIPAL + upsellPreco + donation;

  async function pagar() {
    setErro(null);
    const emailLimpo = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailLimpo)) {
      setErro("Digite um e-mail válido (ex.: voce@email.com).");
      return;
    }
    setCarregando(true);
    const fb = getFbCookies();
    trackPixel("InitiateCheckout", { currency: "BRL", value: Number(total.toFixed(2)) });
    try {
      if (metodo === "cartao") {
        const intent = await criarCartao({
          data: {
            email: emailLimpo,
            nome: nome.trim().length >= 2 ? nome.trim() : undefined,
            produto: "21dias",
            contribuicao: Math.round(donation * 100),
            upsell,
            ...utms,
            ...fb,
          },
        });
        if (intent.clientSecret) {
          setCartao({
            clientSecret: intent.clientSecret,
            publishableKey: intent.publishableKey,
            pedidoId: intent.pedidoId,
            totalCentavos: intent.totalCentavos,
          });
        } else {
          setErro("Não foi possível iniciar o pagamento.");
        }
      } else {
        const pix = await checkoutPix({
          data: {
            email: emailLimpo,
            nome: nome.trim().length >= 2 ? nome.trim() : undefined,
            produto: "21dias",
            contribuicao: Math.round(donation * 100),
            upsell,
            ...utms,
            ...fb,
          },
        });
        await navigate({
          to: "/pix",
          search: {
            pedido: pix.pedidoId,
            payment: pix.paymentId,
            qr: pix.qrBase64 ?? "",
            copia: pix.copiaCola ?? "",
            total: pix.totalCentavos,
          },
        });
      }
    } catch (e) {
      setErro((e as Error)?.message ?? "Erro ao iniciar pagamento.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto grid max-w-4xl gap-8 px-5 pt-10 pb-28 md:grid-cols-[1.2fr_1fr] md:py-12">
        <section>
          <h1 className="text-3xl">Finalizar compra</h1>
          <p className="mt-2 text-muted-foreground">
            Você está comprando um produto digital. O acesso é liberado após a confirmação do
            pagamento.
          </p>

          <div className="card-soft mt-8 space-y-4 p-6">
            <h2 className="text-xl">Seus dados</h2>
            <label className="block text-sm">
              Nome completo
              <input
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2"
                autoComplete="name"
                autoCapitalize="words"
                enterKeyHint="next"
                placeholder="Seu nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
            </label>
            <label className="block text-sm">
              E-mail para receber o acesso
              <input
                type="email"
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2"
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                placeholder="voce@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
          </div>

          <div className="card-soft mt-6 p-6">
            <h2 className="text-xl">Forma de pagamento</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(["pix", "cartao"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMetodo(m);
                    setCartao(null);
                  }}
                  className={`rounded-lg border px-4 py-3 text-left transition ${
                    metodo === m ? "border-gold bg-accent" : "border-border"
                  }`}
                >
                  <span className="block font-medium">{m === "pix" ? "Pix" : "Cartão de crédito"}</span>
                  <span className="block text-xs text-muted-foreground">
                    {m === "pix" ? "Confirmação automática" : "Stripe — pagamento seguro"}
                  </span>
                </button>
              ))}
            </div>

            {metodo === "cartao" && cartao ? (
              <div className="mt-6 border-t border-border pt-6">
                <h3 className="mb-4 text-lg">Dados do cartão</h3>
                <CartaoForm
                  clientSecret={cartao.clientSecret}
                  publishableKey={cartao.publishableKey}
                  pedidoId={cartao.pedidoId}
                  totalCentavos={cartao.totalCentavos}
                  email={email}
                  onPago={(pedidoId) => {
                    void navigate({ to: "/obrigado", search: { pedido: pedidoId } });
                  }}
                  onVoltar={() => setCartao(null)}
                />
              </div>
            ) : null}
          </div>

          <div className="card-soft mt-6 p-6">
            <h2 className="text-xl">❤️ Quer aumentar seu impacto?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Contribuição voluntária e opcional para a causa da campanha. Ela é separada do preço
              do produto e não é obrigatória para concluir a compra.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {opcoes.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    setUsarOutro(false);
                    setContribuicao(v);
                  }}
                  className={`rounded-full border px-4 py-2 text-sm transition ${
                    !usarOutro && contribuicao === v ? "border-gold bg-accent" : "border-border"
                  }`}
                >
                  {v === 0 ? "Nenhuma" : brl(v)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setUsarOutro(true)}
                className={`rounded-full border px-4 py-2 text-sm transition ${
                  usarOutro ? "border-gold bg-accent" : "border-border"
                }`}
              >
                Outro valor
              </button>
            </div>
            {usarOutro ? (
              <input
                inputMode="decimal"
                value={outro}
                onChange={(e) => setOutro(e.target.value)}
                placeholder="Ex.: 15,00"
                className="mt-3 w-40 rounded-md border border-input bg-background px-3 py-2"
              />
            ) : null}
          </div>
        </section>

        <aside className="h-fit md:sticky md:top-24">
          <div className="card-soft p-6">
            <h2 className="text-xl">Resumo</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt>Produto: 21 Dias Mais Perto de Deus</dt>
                <dd>{brl(PRECO_PRINCIPAL)}</dd>
              </div>
              {upsellPreco > 0 ? (
                <div className="flex justify-between">
                  <dt>
                    {upsell === "oracao30"
                      ? "30 Dias de Oração"
                      : "Diário de Gratidão e Reflexão"}
                  </dt>
                  <dd>{brl(upsellPreco)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between text-muted-foreground">
                <dt>Contribuição voluntária</dt>
                <dd>{brl(donation)}</dd>
              </div>
              <div className="mt-3 flex justify-between border-t border-border pt-3 text-base font-semibold">
                <dt>Total</dt>
                <dd>{brl(total)}</dd>
              </div>
            </dl>

            {erro ? <p className="mt-4 text-sm text-red-600">{erro}</p> : null}

            {metodo === "cartao" && cartao ? (
              <p className="mt-6 rounded-lg bg-accent px-4 py-3 text-sm">
                Preencha os dados do cartão ao lado para concluir com segurança, sem sair do site.
              </p>
            ) : (
              <button
                type="button"
                onClick={pagar}
                disabled={carregando}
                className="mt-6 w-full rounded-full bg-primary py-3.5 font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {carregando
                  ? "Processando..."
                  : metodo === "cartao"
                    ? `Continuar para o cartão · ${brl(total)}`
                    : `Pagar ${brl(total)} com Pix`}
              </button>
            )}
            <p className="mt-3 text-xs text-muted-foreground">
              Cartão processado com segurança pela Stripe dentro deste site. Pix via Mercado Pago.
            </p>
            <p className="mt-4 text-xs text-muted-foreground">
              Ao continuar você concorda com os{" "}
              <Link to="/termos" className="underline">
                termos
              </Link>
              ,{" "}
              <Link to="/privacidade" className="underline">
                privacidade
              </Link>{" "}
              e{" "}
              <Link to="/reembolso" className="underline">
                reembolso
              </Link>
              .
            </p>
          </div>
        </aside>
      </main>

      {!(metodo === "cartao" && cartao) ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
          <button
            type="button"
            onClick={pagar}
            disabled={carregando}
            className="w-full rounded-full bg-primary py-3.5 font-semibold text-primary-foreground disabled:opacity-60"
          >
            {carregando
              ? "Processando..."
              : metodo === "cartao"
                ? `Continuar para o cartão · ${brl(total)}`
                : `Pagar ${brl(total)} com Pix`}
          </button>
        </div>
      ) : null}

      <SiteFooter />
    </div>
  );
}
