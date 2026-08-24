import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PRECO_PRINCIPAL, brl, SiteFooter, SiteHeader } from "@/components/site-chrome";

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
  component: Checkout,
});

const opcoes = [0, 5, 10, 20];

function Checkout() {
  const [contribuicao, setContribuicao] = useState(0);
  const [outro, setOutro] = useState("");
  const [usarOutro, setUsarOutro] = useState(false);
  const [metodo, setMetodo] = useState<"cartao" | "pix">("pix");

  const donation = usarOutro ? Math.max(0, Number(outro.replace(",", ".")) || 0) : contribuicao;
  const total = PRECO_PRINCIPAL + donation;

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto grid max-w-4xl gap-8 px-5 py-12 md:grid-cols-[1.2fr_1fr]">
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
                placeholder="Seu nome"
              />
            </label>
            <label className="block text-sm">
              E-mail para receber o acesso
              <input
                type="email"
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2"
                placeholder="voce@email.com"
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
                  onClick={() => setMetodo(m)}
                  className={`rounded-lg border px-4 py-3 text-left transition ${
                    metodo === m ? "border-gold bg-accent" : "border-border"
                  }`}
                >
                  <span className="block font-medium">{m === "pix" ? "Pix" : "Cartão de crédito"}</span>
                  <span className="block text-xs text-muted-foreground">
                    {m === "pix" ? "Confirmação automática" : "Em até 1x sem juros"}
                  </span>
                </button>
              ))}
            </div>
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
              <div className="flex justify-between text-muted-foreground">
                <dt>Contribuição voluntária</dt>
                <dd>{brl(donation)}</dd>
              </div>
              <div className="mt-3 flex justify-between border-t border-border pt-3 text-base font-semibold">
                <dt>Total</dt>
                <dd>{brl(total)}</dd>
              </div>
            </dl>

            <button
              type="button"
              disabled
              className="mt-6 w-full cursor-not-allowed rounded-full bg-primary py-3.5 font-semibold text-primary-foreground opacity-60"
            >
              Pagar {brl(total)}
            </button>
            <p className="mt-3 text-xs text-muted-foreground">
              Pagamento em configuração: as integrações de cartão (Stripe) e Pix (Mercado Pago) são
              conectadas na próxima etapa do projeto, com as chaves guardadas apenas no servidor.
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
      <SiteFooter />
    </div>
  );
}
