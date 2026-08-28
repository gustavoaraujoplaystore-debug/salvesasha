import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { brl, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { doarCartao, doarPix } from "@/lib/pagamentos.functions";
import { CartaoForm } from "@/components/cartao-form";
import { getFbCookies, trackPixel } from "@/components/meta-pixel";
import { lerUtms } from "@/lib/utm";
import nepalMudslide from "@/assets/nepal-mudslide.png";
import nepalSatelite from "@/assets/nepal-satelite.jpg";
import nepalFloodsAsset from "@/assets/nepal-floods.gif.asset.json";

export const Route = createFileRoute("/doacao")({
  head: () => ({
    meta: [
      { title: "Doe para o Nepal — 21 Dias Mais Perto de Deus" },
      {
        name: "description",
        content:
          "Ajude as vítimas do desastre natural no Nepal. Doação 100% voluntária via Pix ou cartão, com segurança e transparência.",
      },
      { property: "og:title", content: "Doe para o Nepal — Emergência Humanitária" },
      {
        property: "og:description",
        content:
          "Sua doação ajuda famílias afetadas pelo desastre natural no Nepal com água, alimento e abrigo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Doacao,
});

const valores = [10, 25, 50, 100];

function Doacao() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [valor, setValor] = useState(25);
  const [outro, setOutro] = useState("");
  const [usarOutro, setUsarOutro] = useState(false);
  const [metodo, setMetodo] = useState<"pix" | "cartao">("pix");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const navigate = useNavigate();
  const fnCartao = useServerFn(doarCartao);
  const fnPix = useServerFn(doarPix);
  const [cartao, setCartao] = useState<{
    clientSecret: string;
    publishableKey: string;
    pedidoId: string;
    totalCentavos: number;
  } | null>(null);

  const valorFinal = usarOutro ? Math.max(0, Number(outro.replace(",", ".")) || 0) : valor;

  async function doar() {
    setErro(null);
    const emailLimpo = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailLimpo)) {
      setErro("Digite um e-mail válido (ex.: voce@email.com).");
      return;
    }
    if (valorFinal < 1) {
      setErro("Escolha um valor de pelo menos R$ 1,00.");
      return;
    }
    setCarregando(true);
    const fb = getFbCookies();
    trackPixel("InitiateCheckout", {
      currency: "BRL",
      value: Number(valorFinal.toFixed(2)),
      content_type: "product",
      content_ids: ["doacao-nepal"],
    });
    const utms = lerUtms();
    try {
      const dados = {
        email: emailLimpo,
        nome: nome.trim().length >= 2 ? nome.trim() : undefined,
        valorCentavos: Math.round(valorFinal * 100),
        campanha: "nepal",
        ...utms,
        ...fb,
      };
      if (metodo === "cartao") {
        const intent = await fnCartao({ data: dados });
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
        const pix = await fnPix({ data: dados });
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
      setErro((e as Error)?.message ?? "Erro ao iniciar a doação.");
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
          alt="Registro real do deslizamento de terra na fronteira Nepal–Tibete em 26 de agosto de 2026"
          className="h-64 w-full object-cover md:h-96"
          width={1280}
          height={647}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-4xl px-5 pb-6">
          <p className="text-xs tracking-[0.22em] text-gold uppercase">Emergência humanitária</p>
          <h1 className="mt-2 text-3xl md:text-5xl">Doe para as vítimas do desastre no Nepal</h1>
        </div>
      </section>

      <main className="mx-auto grid max-w-4xl gap-8 px-5 pt-8 pb-28 md:grid-cols-[1.2fr_1fr] md:pt-12">
        <section>
          <p className="text-muted-foreground">
            No dia 26 de agosto de 2026, uma enchente relâmpago atingiu a região da fronteira
            entre o Nepal e o Tibete, arrastando casas, estradas e pontes no distrito de Rasuwa e
            deixando famílias sem água potável, alimento e abrigo. Sua doação — de qualquer valor
            — ajuda a levar socorro imediato a quem mais precisa.
          </p>

          <div className="mt-6 grid gap-4">
            <figure>
              <img
                src={nepalMudslide}
                alt="Imagem real de câmera de segurança mostrando a nuvem de lama do deslizamento na fronteira Nepal–Tibete, 26/08/2026"
                className="w-full rounded-xl object-cover"
                loading="lazy"
                width={1280}
                height={647}
              />
              <figcaption className="mt-2 text-xs text-muted-foreground">
                Registro real do deslizamento na fronteira Nepal–Tibete, 26/08/2026 (imagem de
                domínio público — Wikimedia Commons).
              </figcaption>
            </figure>
            <figure>
              <img
                src={nepalFloodsAsset.url}
                alt="Vídeo real das enchentes de 2026 no Nepal"
                className="w-full rounded-xl object-cover"
                loading="lazy"
              />
              <figcaption className="mt-2 text-xs text-muted-foreground">
                Imagens reais das enchentes no Nepal (domínio público — Wikimedia Commons).
              </figcaption>
            </figure>
            <figure>
              <img
                src={nepalSatelite}
                alt="Imagens de satélite mostrando as áreas atingidas pela enchente no distrito de Rasuwa, Nepal, antes e depois"
                className="w-full rounded-xl object-cover"
                loading="lazy"
                width={1280}
                height={905}
              />
              <figcaption className="mt-2 text-xs text-muted-foreground">
                Satélite: áreas atingidas no distrito de Rasuwa antes (04/04) e depois (26/08) da
                enchente (NRSC/ISRO — CC BY-SA 3.0).
              </figcaption>
            </figure>
          </div>

          <div className="card-soft mt-6 p-6">
            <h2 className="text-xl">Para onde vai a sua doação</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
              <li>Água potável e kits de higiene para famílias desabrigadas;</li>
              <li>Alimentos e cobertores para os acampamentos de emergência;</li>
              <li>Apoio à reconstrução de casas nas comunidades atingidas.</li>
            </ul>
            <p className="mt-4 text-sm text-muted-foreground">
              A doação é <strong>100% voluntária</strong> e independente da compra do e-book. O
              valor arrecadado é destinado integralmente à causa, e a prestação de contas fica
              disponível na página de{" "}
              <a href="/transparencia" className="underline">
                transparência
              </a>
              .
            </p>
          </div>

          <div className="card-soft mt-6 space-y-4 p-6">
            <h2 className="text-xl">Seus dados</h2>
            <label className="block text-sm">
              Nome (opcional)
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
              E-mail para o recibo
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
        </section>

        <aside className="h-fit md:sticky md:top-24">
          <div className="card-soft p-6">
            <h2 className="text-xl">❤️ Quanto você quer doar?</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {valores.map((v) => (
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
                  {brl(v)}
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
                placeholder="Ex.: 30,00"
                className="mt-3 w-40 rounded-md border border-input bg-background px-3 py-2"
              />
            ) : null}

            <div className="mt-4 flex justify-between border-t border-border pt-3 text-base font-semibold">
              <span>Sua doação</span>
              <span>{brl(valorFinal)}</span>
            </div>

            {erro ? <p className="mt-4 text-sm text-red-600">{erro}</p> : null}

            {metodo === "cartao" && cartao ? (
              <p className="mt-6 rounded-lg bg-accent px-4 py-3 text-sm">
                Preencha os dados do cartão ao lado para concluir com segurança, sem sair do site.
              </p>
            ) : (
              <button
                type="button"
                onClick={doar}
                disabled={carregando}
                className="mt-6 w-full rounded-full bg-primary py-3.5 font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {carregando
                  ? "Processando..."
                  : metodo === "cartao"
                    ? `Continuar para o cartão · ${brl(valorFinal)}`
                    : `Doar ${brl(valorFinal)} com Pix`}
              </button>
            )}
            <p className="mt-3 text-xs text-muted-foreground">
              Cartão processado com segurança pela Stripe dentro deste site. Pix via Mercado Pago.
            </p>
            <p className="mt-4 text-xs text-muted-foreground">
              A doação é voluntária, não é uma compra e não gera acesso a produtos digitais.
            </p>
          </div>
        </aside>
      </main>

      {!(metodo === "cartao" && cartao) ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
          <button
            type="button"
            onClick={doar}
            disabled={carregando}
            className="w-full rounded-full bg-primary py-3.5 font-semibold text-primary-foreground disabled:opacity-60"
          >
            {carregando
              ? "Processando..."
              : metodo === "cartao"
                ? `Continuar para o cartão · ${brl(valorFinal)}`
                : `Doar ${brl(valorFinal)} com Pix`}
          </button>
        </div>
      ) : null}

      <SiteFooter />
    </div>
  );
}
