import { useIdiomaCheckout } from "@/hooks/use-idioma-checkout";
import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { PRECO_UPSELL_1, PRECO_UPSELL_2, brl, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { criarPagamentoCartao } from "@/lib/pagamentos.functions";
import { CartaoForm, usePreviaPagamento, PreparandoPagamento, aquecerPagamento } from "@/components/cartao-form-lazy";
import { getFbCookies, trackPixelUnico } from "@/components/meta-pixel";
import { lerUtms } from "@/lib/utm";
import { interpretarValorMonetario } from "@/lib/moedas";
import { manterChaveDaTentativa } from "@/lib/tentativa-pagamento";
import { PRODUTOS_VITRINE, CATALOGO, type ProdutoId } from "@/content/produtos";


export const Route = createFileRoute("/checkout")({
  head: () => ({
    links: [{ rel: "preconnect", href: "https://js.stripe.com" }],
    meta: [
      { title: "Checkout — 21 Dias Mais Perto de Deus" },
      {
        name: "description",
        content:
          "Finalize sua compra: devocional 21 Dias Mais Perto de Deus e Caixinha Café com Jesus, produtos digitais.",
      },
      { property: "og:title", content: "Checkout — 21 Dias Mais Perto de Deus" },
      { property: "og:description", content: "Produtos digitais com acesso após a confirmação do pagamento." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: z.object({
    upsell: z.enum(["none", "oracao30", "diario"]).optional(),
    produto: z.enum(["21dias", "caixinha"]).optional(),
  }),
  component: Checkout,
});

const opcoes = [0, 5, 10, 20];

const IMAGENS: Record<ProdutoId, string> = {
  "21dias": "/media/devocional.webp",
  caixinha: "/media/caixinha.webp",
};

function Checkout() {
  const { t, lang, pais, en } = useIdiomaCheckout();
  useEffect(() => {
    const title = en ? "Checkout — 21 Days Closer to God" : "Checkout — 21 Dias Mais Perto de Deus";
    const description = en ? "Complete your digital product purchase with secure payment." : "Finaliza a compra dos produtos digitais com pagamento seguro.";
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", title);
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", description);
  }, [en]);
  const { upsell = "none", produto } = useSearch({ from: "/checkout" });
  const [itens, setItens] = useState<ProdutoId[]>(produto ? [produto] : ["21dias"]);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [contribuicao, setContribuicao] = useState(0);
  const [outro, setOutro] = useState("");
  const [usarOutro, setUsarOutro] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const navigate = useNavigate();
  const criarCartao = useServerFn(criarPagamentoCartao);
  const tentativaRef = useRef<{ assinatura: string; chave: string } | null>(null);
  const [cartao, setCartao] = useState<{
    clientSecret: string;
    publishableKey: string;
    pedidoId: string;
    totalCentavos: number;
  } | null>(null);

  const donationInformada = usarOutro ? interpretarValorMonetario(outro) : contribuicao;
  const formatoDonationValido = /^(?:\d{1,7}(?:[.,]\d{1,2})?|\d{1,3}(?:\.\d{3})+,\d{1,2})$/.test(outro.trim());
  const doacaoInvalida = usarOutro && outro.trim() !== "" && (!formatoDonationValido || !Number.isFinite(donationInformada) || donationInformada > 1000);
  const donation = doacaoInvalida ? 0 : donationInformada;
  const utms = lerUtms();

  const upsellPreco = upsell === "oracao30" ? PRECO_UPSELL_1 : upsell === "diario" ? PRECO_UPSELL_2 : 0;
  const subtotal = itens.reduce((s, id) => s + CATALOGO[id].precoCentavos / 100, 0) + upsellPreco;
  const total = subtotal + donation;

  useEffect(() => {
    trackPixelUnico("ViewContent", "checkout", {
      currency: "BRL",
      content_type: "product",
      content_ids: PRODUTOS_VITRINE.map((p) => p.id),
    });
  }, []);

  const bloqueado = carregando || !!cartao;
  const erroRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (erro) erroRef.current?.scrollIntoView({ behavior: "instant", block: "center" });
  }, [erro]);

  function alternar(id: ProdutoId) {
    if (bloqueado) return;
    setErro(null);
    setItens((atual) => {
      if (atual.includes(id)) return atual.filter((i) => i !== id);
      trackPixelUnico("AddToCart", `add:${id}`, {
        currency: "BRL",
        value: CATALOGO[id].precoCentavos / 100,
        content_type: "product",
        content_ids: [id],
      });
      window.__lovableEvents?.track?.("project.product_added", { product: id });
      return [...atual, id];
    });
  }

  async function pagar() {
    if (bloqueado) return;
    setErro(null);
    if (itens.length === 0) {
      setErro(t("Escolha pelo menos um produto para continuar."));
      return;
    }
    if (doacaoInvalida) {
      setErro(t("Digite uma contribuição válida de até R$ 1.000,00, com no máximo duas casas decimais."));
      return;
    }
    const emailLimpo = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailLimpo)) {
      setErro(t("Digite um e-mail válido (ex.: voce@email.com)."));
      return;
    }
    setCarregando(true);
    aquecerPagamento();
    try {
      window.__lovableEvents?.track?.("project.checkout_started", { page: "checkout", items: itens.length });
      const fb = getFbCookies();
      trackPixelUnico("InitiateCheckout", `${itens.join("+")}:${upsell}:${total.toFixed(2)}`, {
        currency: "BRL",
        value: Number(total.toFixed(2)),
        content_type: "product",
        content_ids: [...itens, ...(upsell !== "none" ? [upsell] : [])],
      });
      const assinatura = JSON.stringify({ email: emailLimpo, itens, contribuicao: Math.round(donation * 100), upsell });
      tentativaRef.current = manterChaveDaTentativa(tentativaRef.current, assinatura, crypto.randomUUID());
      const base = {
        email: emailLimpo,
        nome: nome.trim().length >= 2 ? nome.trim() : undefined,
        produto: "21dias" as const,
        itens,
        contribuicao: Math.round(donation * 100),
        upsell,
        chaveIdempotencia: tentativaRef.current.chave,
        ...utms,
        ...fb,
      };
      const intent = await criarCartao({ data: base });
      if (intent.clientSecret) {
        setCartao({
          clientSecret: intent.clientSecret,
          publishableKey: intent.publishableKey,
          pedidoId: intent.pedidoId,
          totalCentavos: intent.totalCentavos,
        });
      } else {
        setErro(t("Não foi possível iniciar o pagamento."));
      }
    } catch (e) {
      setErro(en ? t("Erro ao iniciar pagamento.") : ((e as Error)?.message ?? t("Erro ao iniciar pagamento.")));
    } finally {
      setCarregando(false);
    }
  }

  const rotuloBotao = carregando
    ? t("Processando...")
    : `${t("Finalizar compra")} · ${brl(total)}`;

  const previa = usePreviaPagamento(carregando ? Math.round(total * 100) : null, "BRL", false);
  const exibido = cartao ?? previa;

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main data-checkout data-etapa className="mx-auto grid max-w-5xl gap-8 px-5 pt-10 pb-28 md:grid-cols-[1.2fr_1fr] md:py-12">
        <section>
          <h1 className="text-3xl">{t("Finalize sua compra")}</h1>
          <p className="mt-2 text-muted-foreground">{t("Produtos 100% digitais. O acesso é liberado após a confirmação do pagamento.")}</p>

          {/* Vitrine */}
          <div inert={bloqueado} className="mt-8">
            <h2 className="font-display text-xl text-primary">{t("Escolha sua experiência")}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {PRODUTOS_VITRINE.map((p, index) => {
                const ativo = itens.includes(p.id);
                return (
                  <div
                    key={p.id}
                    className={`card-soft overflow-hidden p-0 transition ${
                      ativo ? "ring-2 ring-gold" : ""
                    }`}
                  >
                    <img
                      src={IMAGENS[p.id]}
                      alt={t(p.nome)}
                      loading={index === 0 ? "eager" : "lazy"}
                      fetchPriority={index === 0 ? "high" : "auto"}
                      width={1024}
                      height={1024}
                      className="aspect-square w-full object-cover"
                    />
                    <div className="space-y-2 p-4">
                      <h3 className="text-base leading-snug">
                        {p.emoji} {t(p.nome)}
                      </h3>
                      <p className="text-xs text-muted-foreground">{t(p.descricao)}</p>
                      <p className="font-display text-xl text-primary">
                        {brl(p.precoCentavos / 100)}
                      </p>
                      <button
                        type="button"
                        onClick={() => alternar(p.id)}
                        aria-pressed={ativo}
                        className={`w-full rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                          ativo
                            ? "bg-gold text-primary"
                            : "bg-primary text-primary-foreground hover:opacity-90"
                        }`}
                      >
                        {ativo ? t("ADICIONADO ✓") : t("ADICIONAR")}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div inert={bloqueado} className="card-soft mt-6 space-y-4 p-6">
            <h2 className="text-xl">{t("Seus dados")}</h2>
            <label className="block text-sm">{t("Nome completo")}<input
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2"
                autoComplete="name"
                autoCapitalize="words"
                enterKeyHint="next"
                placeholder={t("Seu nome")}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
            </label>
            <label className="block text-sm">{t("E-mail para receber o acesso")}<input
                type="email"
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2"
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                placeholder={t("voce@email.com")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
          </div>

          <div className="card-soft mt-6 p-6">
            <h2 className="text-xl">{t("Forma de pagamento")}</h2>
            <div className="mt-4 rounded-lg border border-gold bg-accent px-4 py-3">
              <span className="block font-medium">{t("Cartão ou Stripe Link")}</span>
              <span className="block text-xs text-muted-foreground">{t("Pagamento rápido e seguro")}</span>
            </div>

            {carregando && !exibido ? (
              <PreparandoPagamento titulo={t("Pagamento rápido e seguro")} valor={brl(total)} />
            ) : exibido ? (
              <div data-etapa className="mt-6 border-t border-border pt-6">
                <h3 className="mb-4 text-lg">{t("Cartão ou Stripe Link")}</h3>
                <CartaoForm moedaAntecipada={"BRL"} mensalAntecipado={false}
            lang={lang}
            pais={pais}
                  clientSecret={exibido.clientSecret}
                  publishableKey={exibido.publishableKey}
                  pedidoId={exibido.pedidoId}
                  totalCentavos={exibido.totalCentavos}
                  email={email}
                  onPago={(pedidoId) => {
                    void navigate({ to: "/obrigado", search: { pedido: pedidoId } });
                  }}
                  onVoltar={() => setCartao(null)}
                />
              </div>
            ) : null}
          </div>

          <div inert={bloqueado} className="card-soft mt-6 p-6">
            <h2 className="text-xl">{t("❤️ Quer aumentar seu impacto?")}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{t("Contribuição voluntária e opcional. Ela é separada do preço do produto e não é obrigatória para concluir a compra.")}</p>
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
                  {v === 0 ? t("Nenhuma") : brl(v)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setUsarOutro(true)}
                className={`rounded-full border px-4 py-2 text-sm transition ${
                  usarOutro ? "border-gold bg-accent" : "border-border"
                }`}
              >{t("Outro valor")}</button>
            </div>
            {usarOutro ? (
              <input data-etapa
                autoFocus
                inputMode="decimal"
                value={outro}
                onChange={(e) => setOutro(e.target.value)}
                placeholder={t("Ex.: 15,00")}
                className="mt-3 w-40 rounded-md border border-input bg-background px-3 py-2"
              />
            ) : null}
          </div>
        </section>

        <aside className="h-fit md:sticky md:top-24">
          <div className="card-soft p-6">
            <h2 className="text-xl">{t("Seu pedido")}</h2>

            <ul className="mt-4 space-y-3">
              {itens.length === 0 ? (
                <li className="rounded-lg bg-accent px-4 py-3 text-sm text-muted-foreground">{t("Nenhum produto selecionado. Escolha uma experiência acima.")}</li>
              ) : null}
              {itens.map((id) => (
                <li key={id} className="flex items-center gap-3">
                  <img
                    src={IMAGENS[id].replace(".webp", "-mini.webp")}
                    alt=""
                    loading="lazy"
                    width={1024}
                    height={1024}
                    className="h-12 w-12 rounded-md object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{t(CATALOGO[id].nome)}</p>
                    <button
                      type="button"
                      disabled={bloqueado}
                      onClick={() => alternar(id)}
                      className="text-xs text-muted-foreground underline hover:text-primary"
                    >{t("Remover")}</button>
                  </div>
                  <span className="text-sm font-medium">{brl(CATALOGO[id].precoCentavos / 100)}</span>
                </li>
              ))}
            </ul>

            <dl className="mt-5 space-y-2 border-t border-border pt-4 text-sm">
              {upsellPreco > 0 ? (
                <div className="flex justify-between">
                  <dt>{t(upsell === "oracao30" ? "30 Dias de Oração" : "Diário de Gratidão e Reflexão")}</dt>
                  <dd>{brl(upsellPreco)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between text-muted-foreground">
                <dt>{t("Subtotal")}</dt>
                <dd>{brl(subtotal)}</dd>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <dt>{t("Contribuição voluntária")}</dt>
                <dd>{brl(donation)}</dd>
              </div>
              <div className="mt-3 flex justify-between border-t border-border pt-3 text-base font-semibold">
                <dt>{t("Total")}</dt>
                <dd>{brl(total)}</dd>
              </div>
            </dl>

            {erro ? <p role="alert" ref={erroRef} className="mt-4 scroll-my-24 text-sm text-red-600">{erro}</p> : null}

            {cartao ? (
              <p className="mt-6 rounded-lg bg-accent px-4 py-3 text-sm">{t("Preencha os dados do cartão ao lado para concluir com segurança, sem sair do site.")}</p>
            ) : (
              <button
                type="button"
                onClick={pagar}
                disabled={carregando || itens.length === 0}
                className="mt-6 w-full rounded-full bg-primary py-3.5 font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {rotuloBotao}
              </button>
            )}
            <p className="mt-3 text-xs text-muted-foreground">{t("Cartão processado com segurança pela Stripe dentro deste site.")}</p>
            <p className="mt-4 text-xs text-muted-foreground">
              {t("Ao continuar você concorda com os")}{" "}
              <Link to="/termos" className="underline">{t("termos")}</Link>
              ,{" "}
              <Link to="/privacidade" className="underline">{t("privacidade")}</Link>{" "}
              {t("e")}{" "}
              <Link to="/reembolso" className="underline">{t("reembolso")}</Link>
              .
            </p>
          </div>
        </aside>
      </main>

      {!cartao && !carregando ? (
        <div data-checkout className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
          <button
            type="button"
            onClick={pagar}
            disabled={carregando || itens.length === 0}
            className="w-full rounded-full bg-primary py-4 text-base font-semibold text-primary-foreground disabled:opacity-60"
          >
            {rotuloBotao}
          </button>
        </div>
      ) : null}

      <SiteFooter />
    </div>
  );
}
