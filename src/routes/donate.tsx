import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { doarCartao } from "@/lib/pagamentos.functions";
import { CartaoForm } from "@/components/cartao-form";
import { getFbCookies, trackPixelUnico } from "@/components/meta-pixel";
import { lerUtms } from "@/lib/utm";
import nepalMudslide from "@/assets/nepal-mudslide.png";
import nepalSatelite from "@/assets/nepal-satelite.jpg";
import nepalFloodsAsset from "@/assets/nepal-floods.gif.asset.json";

export const Route = createFileRoute("/donate")({
  head: () => ({
    meta: [
      { title: "Donate to Nepal — 21 Days Closer to God" },
      {
        name: "description",
        content:
          "Help the victims of the natural disaster in Nepal. 100% voluntary donation by card, with security and transparency.",
      },
      { property: "og:title", content: "Donate to Nepal — Humanitarian Emergency" },
      {
        property: "og:description",
        content:
          "Your donation helps families affected by the natural disaster in Nepal with water, food and shelter.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Doacao,
});

// Fixed display rate: donations are shown in USD and charged in BRL (Stripe account currency).
const USD_PARA_BRL = 5.5;
const valoresUsd = [5, 10, 25, 50];

function usd(v: number) {
  return v.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function Doacao() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [valor, setValor] = useState(10);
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
    const emailLimpo = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailLimpo)) {
      setErro("Please enter a valid email address (e.g. you@email.com).");
      return;
    }
    if (valorUsd < 1) {
      setErro("Please choose an amount of at least US$ 1.00.");
      return;
    }
    setCarregando(true);
    const fb = getFbCookies();
    trackPixelUnico("InitiateCheckout", `doacao-nepal:${valorUsd.toFixed(2)}`, {
      currency: "USD",
      value: Number(valorUsd.toFixed(2)),
      content_type: "product",
      content_ids: ["doacao-nepal"],
    });
    const utms = lerUtms();
    try {
      const dados = {
        email: emailLimpo,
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

      <section className="relative">
        <img
          src={nepalMudslide}
          alt="Real footage of the landslide at the Nepal–Tibet border on August 26, 2026"
          className="h-64 w-full object-cover md:h-96"
          width={1280}
          height={647}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-4xl px-5 pb-6">
          <p className="text-xs tracking-[0.22em] text-gold uppercase">Humanitarian emergency</p>
          <h1 className="mt-2 text-3xl md:text-5xl">Donate to the victims of the Nepal disaster</h1>
        </div>
      </section>

      <main className="mx-auto grid max-w-4xl gap-8 px-5 pt-8 pb-28 md:grid-cols-[1.2fr_1fr] md:pt-12">
        <section>
          <p className="text-muted-foreground">
            On August 26, 2026, a flash flood struck the Nepal–Tibet border region, sweeping away
            homes, roads and bridges in the Rasuwa district and leaving families without drinking
            water, food and shelter. Your donation — of any amount — helps bring immediate relief
            to those who need it most.
          </p>

          <div className="mt-6 grid gap-4">
            <figure>
              <img
                src={nepalMudslide}
                alt="Real security camera image showing the mudslide cloud at the Nepal–Tibet border, 08/26/2026"
                className="w-full rounded-xl object-cover"
                loading="lazy"
                width={1280}
                height={647}
              />
              <figcaption className="mt-2 text-xs text-muted-foreground">
                Real footage of the landslide at the Nepal–Tibet border, 08/26/2026 (public domain
                image — Wikimedia Commons).
              </figcaption>
            </figure>
            <figure>
              <img
                src={nepalFloodsAsset.url}
                alt="Real video of the 2026 floods in Nepal"
                className="w-full rounded-xl object-cover"
                loading="lazy"
              />
              <figcaption className="mt-2 text-xs text-muted-foreground">
                Real footage of the floods in Nepal (public domain — Wikimedia Commons).
              </figcaption>
            </figure>
            <figure>
              <img
                src={nepalSatelite}
                alt="Satellite images showing the areas hit by the flood in the Rasuwa district, Nepal, before and after"
                className="w-full rounded-xl object-cover"
                loading="lazy"
                width={1280}
                height={905}
              />
              <figcaption className="mt-2 text-xs text-muted-foreground">
                Satellite: areas hit in the Rasuwa district before (04/04) and after (08/26) the
                flood (NRSC/ISRO — CC BY-SA 3.0).
              </figcaption>
            </figure>
          </div>

          <div className="card-soft mt-6 p-6">
            <h2 className="text-xl">Where your donation goes</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
              <li>Drinking water and hygiene kits for displaced families;</li>
              <li>Food and blankets for emergency camps;</li>
              <li>Support for rebuilding homes in the affected communities.</li>
            </ul>
            <p className="mt-4 text-sm text-muted-foreground">
              The donation is <strong>100% voluntary</strong> and independent of the e-book
              purchase. Your donation will be used entirely to help with the disaster and to
              support our team.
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
            <label className="block text-sm">
              Email for the receipt
              <input
                type="email"
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2"
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                placeholder="you@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                  email={email}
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
                placeholder="E.g. 30.00"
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
