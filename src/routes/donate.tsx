import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { doarCartao } from "@/lib/pagamentos.functions";
import { CartaoForm } from "@/components/cartao-form";
import { getFbCookies, trackPixelUnico } from "@/components/meta-pixel";
import { lerUtms } from "@/lib/utm";
import noah2 from "@/assets/noah-2.png.asset.json";
import noah3 from "@/assets/noah-3.png.asset.json";
import noah4 from "@/assets/noah-4.png.asset.json";

export const Route = createFileRoute("/donate")({
  head: () => ({
    meta: [
      { title: "Help Little Noah — Donate with Love" },
      {
        name: "description",
        content:
          "Noah is 4 and depends on a home ICU and breathing support. Your voluntary donation helps his family care for him.",
      },
      { property: "og:title", content: "Help Little Noah 💛" },
      {
        property: "og:description",
        content:
          "Every donation helps Noah's family keep his home ICU, breathing support and care going.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Doacao,
});

// Fixed display rate: donations are shown in USD and charged in BRL (Stripe account currency).
const USD_PARA_BRL = 5.5;
const valoresUsd = [30, 50, 100, 200];

function usd(v: number) {
  return v.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function Doacao() {
  const [nome, setNome] = useState("");
  const [valor, setValor] = useState(30);
  const [outro, setOutro] = useState("");
  const [usarOutro, setUsarOutro] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const navigate = useNavigate();
  const fnCartao = useServerFn(doarCartao);
  const [cartao, setCartao] = useState<{
    clientSecret: string;
    publishableKey: string;
    pedidoId: string;
    totalCentavos: number;
  } | null>(null);
  const cartaoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (cartao) {
      cartaoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [cartao]);

  const valorUsd = usarOutro ? Math.max(0, Number(outro.replace(",", ".")) || 0) : valor;
  const valorCentavosBrl = Math.round(valorUsd * USD_PARA_BRL * 100);

  async function doar() {
    setErro(null);
    if (valorUsd < 30) {
      setErro("Please choose an amount of at least US$ 30.00.");
      return;
    }
    setCarregando(true);
    const fb = getFbCookies();
    trackPixelUnico("InitiateCheckout", `21-dias-com-deus:${valorUsd.toFixed(2)}`, {
      currency: "USD",
      value: Number(valorUsd.toFixed(2)),
      content_type: "product",
      content_ids: ["21-dias-com-deus"],
      content_name: "21 Dias com Deus",
    });
    const utms = lerUtms();
    try {
      const dados = {
        nome: nome.trim().length >= 2 ? nome.trim() : undefined,
        valorCentavos: valorCentavosBrl,
        campanha: "nepal",
        ...utms,
        ...fb,
      };
      const intent = await fnCartao({ data: dados });
      if (intent.clientSecret) {
        setCartao({
          clientSecret: intent.clientSecret,
          publishableKey: intent.publishableKey,
          pedidoId: intent.pedidoId,
          totalCentavos: intent.totalCentavos,
        });
      } else {
        setErro("We could not start the payment. Please try again.");
      }
    } catch (e) {
      setErro((e as Error)?.message ?? "Error starting the donation.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <section className="bg-gradient-to-b from-accent to-background">
        <div className="mx-auto grid max-w-4xl items-center gap-8 px-5 pt-10 pb-6 md:grid-cols-[1fr_1fr] md:pt-16">
          <div className="order-2 md:order-1">
            <p className="inline-flex items-center gap-2 rounded-full bg-background px-4 py-1.5 text-xs tracking-[0.18em] text-gold uppercase shadow-sm">
              💛 Help little Noah
            </p>
            <h1 className="mt-4 text-3xl leading-tight md:text-5xl">
              A little warrior with a big heart
            </h1>
            <p className="mt-4 text-muted-foreground">
              Noah is 4 years old and every day is a brave little battle. With your kindness,
              his family can keep giving him the care and love he needs.
            </p>
          </div>
          <div className="relative order-1 mx-auto w-full max-w-sm md:order-2">
            <div className="absolute -inset-3 -rotate-3 rounded-[2rem] bg-gold/20" />
            <img
              src={noah2.url}
              alt="Noah resting in bed with his breathing support"
              className="relative aspect-square w-full rounded-[2rem] border-4 border-background object-cover shadow-xl"
            />
            <span className="absolute -right-2 -bottom-3 rounded-full bg-background px-4 py-2 text-sm shadow-lg">
              🧸 Noah, 4
            </span>
          </div>
        </div>
      </section>

      <main className="mx-auto grid max-w-4xl gap-8 px-5 pt-8 pb-28 md:grid-cols-[1.2fr_1fr] md:pt-12">
        <section>
          <div className="card-soft rounded-3xl p-6">
            <h2 className="text-xl">🌙 Noah's story</h2>
            <p className="mt-3 text-muted-foreground">
              Noah is 4 years old and lives with severe complications caused by cerebral hypoxia
              at birth. He depends on a home ICU setup, breathing support, and specialized
              medical equipment. Your kindness can help his family give him the stability,
              safety, and care he needs.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4">
            <img
              src={noah3.url}
              alt="Noah sleeping peacefully on his pillow"
              className="aspect-[4/5] w-full rotate-[-2deg] rounded-3xl border-4 border-background object-cover shadow-md"
              loading="lazy"
            />
            <img
              src={noah4.url}
              alt="Noah with his little hat and breathing tube"
              className="mt-6 aspect-[4/5] w-full rotate-[2deg] rounded-3xl border-4 border-background object-cover shadow-md"
              loading="lazy"
            />
          </div>

          <div className="card-soft mt-8 rounded-3xl p-6">
            <h2 className="text-xl">🤍 How your love helps</h2>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              <li className="flex gap-3"><span>🫁</span>Breathing support and medical supplies;</li>
              <li className="flex gap-3"><span>🏠</span>Keeping his home ICU safe and running;</li>
              <li className="flex gap-3"><span>👨‍👩‍👦</span>Stability and care for Noah and his family.</li>
            </ul>
            <p className="mt-4 text-sm text-muted-foreground">
              The donation is <strong>100% voluntary</strong> and independent of any purchase.
              Every dollar, big or small, is a hug for Noah. 💛
            </p>
          </div>

          <div className="card-soft mt-6 space-y-4 p-6">
            <h2 className="text-xl">Your details</h2>
            <label className="block text-sm">
              Name (optional)
              <input
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2"
                autoComplete="name"
                autoCapitalize="words"
                enterKeyHint="next"
                placeholder="Your name"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
            </label>
          </div>

          <div ref={cartaoRef} className="card-soft mt-6 scroll-mt-24 p-6">
            <h2 className="text-xl">Payment method</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Credit card — securely processed by Stripe, without leaving this site.
            </p>

            {cartao ? (
              <div className="mt-6 border-t border-border pt-6">
                <h3 className="mb-4 text-lg">Card details</h3>
                <CartaoForm
                  clientSecret={cartao.clientSecret}
                  publishableKey={cartao.publishableKey}
                  pedidoId={cartao.pedidoId}
                  totalCentavos={cartao.totalCentavos}
                  lang="en"
                  valorFormatado={usd(cartao.totalCentavos / 100 / USD_PARA_BRL)}
                  onPago={(pedidoId) => {
                    void navigate({ to: "/obrigado", search: { pedido: pedidoId } });
                  }}
                  onVoltar={() => setCartao(null)}
                />
              </div>
            ) : null}
          </div>
        </section>

        <aside className="h-fit md:sticky md:top-24">
          <div className="card-soft p-6">
            <h2 className="text-xl">❤️ How much would you like to donate?</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {valoresUsd.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    setUsarOutro(false);
                    setValor(v);
                  }}
                  className={`rounded-full border px-4 py-2 text-sm transition ${
                    !usarOutro && valor === v ? "border-gold bg-accent" : "border-border"
                  }`}
                >
                  {usd(v)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setUsarOutro(true)}
                className={`rounded-full border px-4 py-2 text-sm transition ${
                  usarOutro ? "border-gold bg-accent" : "border-border"
                }`}
              >
                Other amount
              </button>
            </div>
            {usarOutro ? (
              <input
                inputMode="decimal"
                value={outro}
                onChange={(e) => setOutro(e.target.value)}
                placeholder="E.g. 75.00"
                className="mt-3 w-40 rounded-md border border-input bg-background px-3 py-2"
              />
            ) : null}

            <div className="mt-4 flex justify-between border-t border-border pt-3 text-base font-semibold">
              <span>Your donation</span>
              <span>{usd(valorUsd)}</span>
            </div>

            {erro ? <p className="mt-4 text-sm text-red-600">{erro}</p> : null}

            {cartao ? (
              <p className="mt-6 rounded-lg bg-accent px-4 py-3 text-sm">
                Fill in your card details to complete the donation securely, without leaving this
                site.
              </p>
            ) : (
              <button
                type="button"
                onClick={doar}
                disabled={carregando}
                className="mt-6 w-full rounded-full bg-primary py-3.5 font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {carregando ? "Processing..." : `Continue to card · ${usd(valorUsd)}`}
              </button>
            )}
            <p className="mt-3 text-xs text-muted-foreground">
              Card securely processed by Stripe within this site. The charge is made in Brazilian
              Reais (BRL) at the equivalent amount.
            </p>
            <p className="mt-4 text-xs text-muted-foreground">
              The donation is voluntary, it is not a purchase and does not grant access to digital
              products.
            </p>
          </div>
        </aside>
      </main>

      {!cartao ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
          <button
            type="button"
            onClick={doar}
            disabled={carregando}
            className="w-full rounded-full bg-primary py-3.5 font-semibold text-primary-foreground disabled:opacity-60"
          >
            {carregando ? "Processing..." : `Continue to card · ${usd(valorUsd)}`}
          </button>
        </div>
      ) : null}

      <SiteFooter />
    </div>
  );
}
