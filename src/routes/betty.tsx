import { tipoOfertaDaCampanha } from "@/lib/dados-notificacao";
import { LINKS_CAMPANHAS } from "@/lib/site-publico";
import { LOCALE_DO_IDIOMA, idiomaTraduzido } from "@/lib/pais-campanha";
import { useLocalInicial, useTraducaoCampanha } from "@/hooks/use-idioma-checkout";
import { UpsellEntradaCampanha } from "@/components/upsell-entrada-campanha";
import { ImagemTopoCampanhas } from "@/components/imagem-topo-campanhas";
import { deveMostrarUpsellNoRegresso, podeMostrarUpsell, TEMPO_UPSELL_INATIVIDADE_MS } from "@/lib/gatilhos-upsell";
import { localizacaoCheckout } from "@/lib/idioma-checkout";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useServerFn } from "@tanstack/react-start";

import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, Link2, LockKeyhole, MessageCircle } from "lucide-react";
import { detectarMoedaCampanha, doarCartao } from "@/lib/pagamentos.functions";
import { CartaoForm, usePreviaPagamento, PreparandoPagamento, aquecerPagamento } from "@/components/cartao-form-lazy";
import { DoacaoAgradecimento } from "@/components/doacao-agradecimento";
import { PosPagamentoCampanha } from "@/components/pos-pagamento-campanha";
import { VALORES_SUGERIDOS_BETTY, calcularDonativoCampanha, idiomaDaMoeda, formatarCentavosCampanha, formatarMoedaCampanha, interpretarValorMonetario, valorSugeridoNaMoedaCampanha, type MoedaCampanha } from "@/lib/moedas";
import { dispararPurchase } from "@/lib/purchase-track";
import { getFbCookies, iniciarCheckoutCampanha } from "@/components/meta-pixel";
import { lerUtms } from "@/lib/utm";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const titulo = "Ajuda a Betty na luta contra o cancro";
const descricao =
  "A Betty tem 3 anos e um neuroblastoma em fase 4. O teu donativo ajuda a família a levá-la ao tratamento em Barcelona.";

export const Route = createFileRoute("/betty")({
  head: () => ({
    links: [{ rel: "preload", as: "image", href: "/media/betty-portrait.webp", fetchPriority: "high" }, { rel: "canonical", href: LINKS_CAMPANHAS.betty }, { rel: "preconnect", href: "https://js.stripe.com" }],
    meta: [
      { title: titulo },
      { name: "description", content: descricao },
      { property: "og:title", content: titulo },
      { property: "og:description", content: descricao },
      { property: "og:url", content: LINKS_CAMPANHAS.betty },
      { property: "og:image", content: new URL("/media/betty-portrait.webp", LINKS_CAMPANHAS.betty).href },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Campanha,
});

const opcoes = VALORES_SUGERIDOS_BETTY.map((v, i) => ({
  v,
  cor: ["var(--sh-plum)", "var(--sh-indigo)", "var(--sh-raspberry)", "var(--sh-violet)"][i],
  texto: [
    { titulo: ["Idas ao hospital", "Hospital trips"], descricao: ["Pode ajudar a pagar o transporte da Betty até ao hospital.", "Can help pay for Betty’s ride to the hospital."] },
    { titulo: ["Viagem a Barcelona", "Trip to Barcelona"], descricao: ["Pode cobrir parte das passagens da Betty e da família.", "Can help cover travel fares for Betty and her family."] },
    { titulo: ["Dias de consulta", "Appointment days"], descricao: ["Pode ajudar com as despesas da família nos dias de consulta em Barcelona.", "Can help with family expenses on appointment days in Barcelona."] },
    { titulo: ["Tratamento da Betty", "Betty's treatment"], descricao: ["Pode ajudar a pagar parte do tratamento do neuroblastoma em Barcelona.", "Can help pay for part of Betty’s neuroblastoma treatment in Barcelona."] },
  ][i]!,
}));
const VALOR_EXTRA = 15; // valor redondo na moeda local; convertido apenas em BRL
const ANGIARIADO = 300;
const META = 2200;
const PESSOAS_DOARAM = 12;
const PERCENTAGEM = Math.round((ANGIARIADO / META) * 100);
const LINK_DOACAO = LINKS_CAMPANHAS.betty;
const CHAVES_LEMBRETE = {
  inatividade: "betty:lembrete-inatividade-visto",
  abandono: "betty:lembrete-abandono-visto",
} as const;
const CHAVE_SAIDA_CHECKOUT = "betty:saida-checkout";
const LINK_WHATSAPP = `https://wa.me/?text=${encodeURIComponent(
  `Vê a história da Betty e ajuda se puderes: ${LINK_DOACAO}`,
)}`;
const LINK_WHATSAPP_EN = `https://wa.me/?text=${encodeURIComponent(
  `See Betty's story and help if you can: ${LINK_DOACAO}`,
)}`;

const fotos = [
  { imagem: { url: "/media/betty.webp" }, miniatura: { url: "/media/betty-mini.webp" }, alt: "Betty a sorrir", altEn: "Betty smiling" },
  { imagem: { url: "/media/betty-casa.webp" }, miniatura: { url: "/media/betty-casa-mini.webp" }, alt: "Betty em casa", altEn: "Betty at home" },
  { imagem: { url: "/media/betty-colo.webp" }, miniatura: { url: "/media/betty-colo-mini.webp" }, alt: "Betty ao colo", altEn: "Betty being held" },
  { imagem: { url: "/media/betty-brinquedo.webp" }, miniatura: { url: "/media/betty-brinquedo-mini.webp" }, alt: "Betty num brinquedo colorido", altEn: "Betty on a colorful ride" },
  { imagem: { url: "/media/betty-passeio.webp" }, miniatura: { url: "/media/betty-passeio-mini.webp" }, alt: "Betty junto a uma vitrina", altEn: "Betty beside a display case" },
  { imagem: { url: "/media/betty-aboboras.webp" }, miniatura: { url: "/media/betty-aboboras-mini.webp" }, alt: "Betty entre abóboras", altEn: "Betty among pumpkins" },
  { imagem: { url: "/media/betty-bone.webp" }, miniatura: { url: "/media/betty-bone-mini.webp" }, alt: "Betty com um boné azul", altEn: "Betty in a blue cap" },
  { imagem: { url: "/media/betty-carrossel.webp" }, miniatura: { url: "/media/betty-carrossel-mini.webp" }, alt: "Betty no carrossel", altEn: "Betty on the carousel" },
  { imagem: { url: "/media/betty-outono.webp" }, miniatura: { url: "/media/betty-outono-mini.webp" }, alt: "Betty entre folhas de outono", altEn: "Betty among autumn leaves" },
];


function eurMeta(v: number) {
  return `${Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")} €`;
}

function Campanha() {
  const [nome, setNome] = useState("");
  const [valor, setValor] = useState<number>(VALORES_SUGERIDOS_BETTY[0]);
  const [outro, setOutro] = useState("");
  const [usarOutro, setUsarOutro] = useState(false);
  const [cobrirTaxas, setCobrirTaxas] = useState(true);
  const [mensal, setMensal] = useState(true);
  const [extraUsado, setExtraUsado] = useState(false);
  const [preparando, setPreparando] = useState<number | null>(null);
  const carregando = preparando !== null;
  const alertaRef = useRef<HTMLParagraphElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [erroCopia, setErroCopia] = useState(false);
  const [fotoAtual, setFotoAtual] = useState(0);
  const [, setFundoAnterior] = useState(0);
  const fotoAtualRef = useRef(0);
  const [lembreteAberto, setLembreteAberto] = useState(false);
  const localInicial = useLocalInicial();
  const [moeda, setMoeda] = useState<MoedaCampanha>(localInicial.moeda);
  const [moedaPronta, setMoedaPronta] = useState(localInicial.pronto);
  const { en, t, traduzir, lang, pais, pronto, moedaContexto } = useTraducaoCampanha(moeda);
  const meta = (v: number) => idiomaTraduzido(lang) ? Math.round(v).toLocaleString(LOCALE_DO_IDIOMA[lang], { style: "currency", currency: "EUR", maximumFractionDigits: 0 }) : en ? `€${Math.round(v).toLocaleString("en-US")}` : eurMeta(v);
  const nomeMoeda = { BRL: t("reais", "Brazilian reais"), EUR: t("euros", "euros"), USD: t("dólares americanos", "US dollars"), CAD: t("dólares canadianos", "Canadian dollars") } as const;
  const simboloMoeda = { BRL: "R$", EUR: "€", USD: "US$", CAD: "CA$" } as const;
  const [doacaoConcluida, setDoacaoConcluida] = useState(false);
  const fnCartao = useServerFn(doarCartao);
  const [cartao, setCartao] = useState<{
    clientSecret: string;
    publishableKey: string;
    pedidoId: string;
    totalCentavos: number;
    moeda: MoedaCampanha;
    mensal: boolean;
  } | null>(null);

  const chaveDoacaoRef = useRef<string | null>(null);
  const chaveExtraRef = useRef<string | null>(null);
  const chaveOfertaRef = useRef<{ dados: string; id: string } | null>(null);
  const lembretesMostradosRef = useRef({ inatividade: false, abandono: false });
  const pagamentoConcluidoRef = useRef(false);
  const checkoutIniciadoRef = useRef(false);

  const [galeriaRef, galeriaApi] = useEmblaCarousel({
    align: "start",
    containScroll: "trimSnaps",
    duration: 22,
    dragFree: false,
  });

  useEffect(() => {
    setMoeda(moedaContexto);
    setMoedaPronta(pronto);
  }, [moedaContexto, pronto]);

  const mostrarLembrete = useCallback((tipo: keyof typeof CHAVES_LEMBRETE) => {
    if (!podeMostrarUpsell(tipo, {
      pago: pagamentoConcluidoRef.current,
      mostrado: lembretesMostradosRef.current[tipo],
      checkoutIniciado: checkoutIniciadoRef.current,
      decorridoMs: TEMPO_UPSELL_INATIVIDADE_MS,
    })) return;
    try {
      if (window.sessionStorage.getItem(CHAVES_LEMBRETE[tipo])) {
        lembretesMostradosRef.current[tipo] = true;
        return;
      }
      window.sessionStorage.setItem(CHAVES_LEMBRETE[tipo], "1");
    } catch {
      // Os lembretes também funcionam quando o armazenamento está bloqueado.
    }
    lembretesMostradosRef.current[tipo] = true;
    setLembreteAberto(true);
  }, []);

  useEffect(() => {
    const idiomaAnterior = document.documentElement.lang;
    const tituloPagina = traduzir(en ? "Help Betty in her fight against cancer" : titulo);
    const descricaoPagina = traduzir(en
      ? "Betty is 3 years old and has stage 4 neuroblastoma. Your donation helps her family take her to treatment in Barcelona."
      : descricao);
    document.documentElement.lang = lang === "pt-PT" && moeda === "BRL" ? "pt-BR" : lang;
    document.title = tituloPagina;
    document.querySelector('meta[name="description"]')?.setAttribute("content", descricaoPagina);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", tituloPagina);
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", descricaoPagina);
    return () => {
      document.documentElement.lang = idiomaAnterior;
    };
  }, [en, moeda, lang]);

  useEffect(() => {
    if (!moedaPronta) return;
    try {
      if (doacaoConcluida) {
        window.sessionStorage.removeItem(CHAVE_SAIDA_CHECKOUT);
      } else if (cartao) {
        // Registar logo ao abrir: também cobre navegação interna e regresso pelo navegador.
        window.sessionStorage.setItem(CHAVE_SAIDA_CHECKOUT, "1");
      } else if (window.sessionStorage.getItem(CHAVE_SAIDA_CHECKOUT)) {
        checkoutIniciadoRef.current = true;
        window.sessionStorage.removeItem(CHAVE_SAIDA_CHECKOUT);
        mostrarLembrete("abandono");
      }
    } catch {
      // Não impede a página de abrir se o armazenamento estiver indisponível.
    }

    const temporizador = window.setTimeout(() => {
      if (!cartao && !checkoutIniciadoRef.current) mostrarLembrete("inatividade");
    }, TEMPO_UPSELL_INATIVIDADE_MS);

    // Entrada persistida não é uma saída: focar os campos Stripe não abandona a página.
    let saiuDaPagina = false;
    const marcarSaidaDoCheckout = () => {
      if (!cartao || pagamentoConcluidoRef.current) return;
      saiuDaPagina = true;
      try {
        window.sessionStorage.setItem(CHAVE_SAIDA_CHECKOUT, "1");
      } catch {
        // A saída e o regresso à aba continuam cobertos sem armazenamento.
      }
    };

    const aoRegressar = () => {
      if (document.visibilityState !== "visible") return;
      if (!deveMostrarUpsellNoRegresso(saiuDaPagina, pagamentoConcluidoRef.current, Boolean(cartao))) return;
      saiuDaPagina = false;
      mostrarLembrete("abandono");
    };

    const aoMudarVisibilidade = () => {
      if (document.visibilityState === "hidden") marcarSaidaDoCheckout();
      else aoRegressar();
    };
    const aoRestaurarPagina = (evento: PageTransitionEvent) => {
      if (evento.persisted) aoRegressar();
    };
    const caminhoAtual = window.location.pathname;
    const aoVoltarNoNavegador = () => {
      if (window.location.pathname === caminhoAtual) aoRegressar();
    };


    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    window.addEventListener("pagehide", marcarSaidaDoCheckout);
    window.addEventListener("pageshow", aoRestaurarPagina);
    window.addEventListener("focus", aoRegressar);
    window.addEventListener("popstate", aoVoltarNoNavegador);
    return () => {
      window.clearTimeout(temporizador);
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
      window.removeEventListener("pagehide", marcarSaidaDoCheckout);
      window.removeEventListener("pageshow", aoRestaurarPagina);
      window.removeEventListener("focus", aoRegressar);
      window.removeEventListener("popstate", aoVoltarNoNavegador);
    };
  }, [cartao, doacaoConcluida, moedaPronta, mostrarLembrete]);

  useEffect(() => {
    if (!galeriaApi) return;
    const atualizarFoto = () => {
      const nova = galeriaApi.selectedScrollSnap();
      if (nova === fotoAtualRef.current) return;
      setFundoAnterior(fotoAtualRef.current);
      fotoAtualRef.current = nova;
      setFotoAtual(nova);
    };
    atualizarFoto();
    galeriaApi.on("select", atualizarFoto);
    galeriaApi.on("reInit", atualizarFoto);
    return () => {
      galeriaApi.off("select", atualizarFoto);
      galeriaApi.off("reInit", atualizarFoto);
    };
  }, [galeriaApi]);

  const formatar = (quantia: number) => formatarMoedaCampanha(quantia, moeda);
  const valorPersonalizado = interpretarValorMonetario(outro);
  const valorEscolhido = usarOutro
    ? Number.isFinite(valorPersonalizado) ? Math.max(0, valorPersonalizado) : 0
    : valorSugeridoNaMoedaCampanha(valor, moeda);
  const { taxaCentavos, totalCentavos: valorCentavos } = calcularDonativoCampanha(valorEscolhido, cobrirTaxas);
  const valorTotal = valorCentavos / 100;
  const fotoSelecionada = fotos[fotoAtual] ?? fotos[0]!;

  function aoUsarTecladoNaGaleria(evento: KeyboardEvent<HTMLDivElement>) {
    if (evento.key !== "ArrowLeft" && evento.key !== "ArrowRight") return;
    evento.preventDefault();
    if (evento.key === "ArrowRight") {
      galeriaApi?.scrollNext();
    } else {
      galeriaApi?.scrollPrev();
    }
  }

  /** Cria a cobrança de uma oferta (order bump ou upsell) na moeda da pessoa. */
  useEffect(() => {
    if (erro && !carregando) alertaRef.current?.scrollIntoView({ behavior: "instant", block: "center" });
  }, [erro, carregando]);

  async function pagarOferta(valorCentavos: number, campanha: string, ofertaPara?: string) {
    const dados = JSON.stringify([campanha, ofertaPara, valorCentavos, moeda]);
    if (chaveOfertaRef.current?.dados !== dados) chaveOfertaRef.current = { dados, id: crypto.randomUUID() };
    iniciarCheckoutCampanha(chaveOfertaRef.current.id, moeda, valorCentavos);
    const fb = getFbCookies();
    const utms = lerUtms();
    const intent = await fnCartao({
      data: {
        nome: nome.trim().length >= 2 ? nome.trim() : undefined,
        valorCentavos,
        campanha,
        mensal: tipoOfertaDaCampanha(campanha) === "upsell",
        ...(ofertaPara ? { ofertaPara } : {}),
        chaveIdempotencia: chaveOfertaRef.current.id,
        moedaFallback: moeda,
        ...utms,
        ...fb,
      },
    });
    if (!intent.clientSecret) throw new Error("Não foi possível iniciar o pagamento.");
    setMoeda(intent.moeda);
    chaveOfertaRef.current = null;
    return {
      clientSecret: intent.clientSecret,
      publishableKey: intent.publishableKey,
      pedidoId: intent.pedidoId,
      totalCentavos: intent.totalCentavos,
      moeda: intent.moeda,
    };
  }

  async function doar(extra = false, valorDireto?: number) {
    const centavos = valorDireto !== undefined
      ? calcularDonativoCampanha(valorSugeridoNaMoedaCampanha(valorDireto, moeda), cobrirTaxas).totalCentavos
      : valorCentavos;
    setErro(null);
    if (extra) {
      setExtraUsado(true);
      setDoacaoConcluida(false);
    }
    if (!extra && valorDireto === undefined && ((usarOutro && !Number.isFinite(valorPersonalizado)) || valorCentavos < 100)) {
      setErro(t(`Escolhe um valor válido de, pelo menos, ${formatar(1)}.`, `Please choose a valid amount of at least ${formatar(1)}.`));
      return;
    }
    if (!extra && centavos > 1000000) {
      setErro(t(`O valor máximo por donativo é ${formatar(10000)}.`, `The maximum donation is ${formatar(10000)}.`));
      return;
    }
    if (carregando) return;
    const chaveRef = extra ? chaveExtraRef : chaveDoacaoRef;
    if (!chaveRef.current) chaveRef.current = crypto.randomUUID();
    checkoutIniciadoRef.current = true;
    setLembreteAberto(false);
    const totalSolicitado = extra ? Math.round(valorSugeridoNaMoedaCampanha(VALOR_EXTRA, moeda) * 100) : centavos;
    setPreparando(totalSolicitado);
    iniciarCheckoutCampanha(chaveRef.current, moeda, totalSolicitado);
    aquecerPagamento();
    try {
      window.__lovableEvents?.track?.("project.checkout_started", { page: "betty", items: 1 });
      const fb = getFbCookies();
      const utms = lerUtms();
      const intent = await fnCartao({
        data: {
          nome: nome.trim().length >= 2 ? nome.trim() : undefined,
          valorCentavos: totalSolicitado,
          campanha: "betty",
          mensal: extra ? false : mensal,
          ...(chaveRef.current ? { chaveIdempotencia: chaveRef.current } : {}),
          moedaFallback: moeda,
          ...utms,
          ...fb,
        },
      });
      if (intent.clientSecret) {
        setMoeda(intent.moeda);
        setCartao({
          clientSecret: intent.clientSecret,
          publishableKey: intent.publishableKey,
          pedidoId: intent.pedidoId,
          totalCentavos: intent.totalCentavos,
          moeda: intent.moeda,
          mensal: !extra && mensal,
        });
        chaveRef.current = null;
      } else {
        setErro(t("Não foi possível iniciar o pagamento. Tenta novamente.", "We couldn't start the payment. Please try again."));
      }
    } catch (e) {
      const mensagem = t("Ocorreu um erro ao iniciar o donativo.", "Something went wrong while starting your donation.");
      setErro(traduzir(en ? mensagem : ((e as Error)?.message ?? mensagem)));
    } finally {
      setPreparando(null);
    }
  }

  async function copiarLink() {
    setErroCopia(false);
    try {
      await navigator.clipboard.writeText(LINK_DOACAO);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2500);
    } catch {
      setErroCopia(true);
    }
  }

  const tile = "relative flex min-h-48 flex-col overflow-hidden rounded-md p-3 text-left text-[var(--sh-on)] transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60";

  const previa = usePreviaPagamento(preparando, moeda, mensal);
  const exibido = cartao ?? previa;

  return (
    <div hidden={!moedaPronta} onClickCapture={(evento) => {
      const alvo = evento.target;
      if (alvo instanceof Element && alvo.closest('a[href="#doar"], a[href="#donation-card"]')) {
        checkoutIniciadoRef.current = true;
      }
    }} className="shamila-page min-h-screen">
      <ImagemTopoCampanhas />
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-[74px] max-w-3xl items-center justify-between gap-4 px-4">
          <div className="mx-auto flex items-center gap-2.5">
            <Borboleta />
            <div className="leading-tight">
              <p className="shamila-serif text-lg text-[var(--sh-plum)]">{t("Apoio à Betty", "Support Betty")}</p>
              <p className="text-[11px] text-muted-foreground">{t("Ajuda na luta contra o cancro", "Help in the fight against cancer")}</p>
            </div>
          </div>
          <a href="#doar" className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[var(--sh-plum)] px-3.5 py-2 text-sm font-bold text-[var(--sh-on)] transition hover:opacity-90">
            {t("Doar", "Donate")} <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-2xl px-5 pb-8 pt-12 text-center">
          <h1 className="text-balance text-5xl font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-7xl">
            {t("Ajuda a Betty na", "Help Betty in her")}
            <span className="shamila-serif mt-2 block tracking-[-0.02em] text-[var(--sh-plum)]">{t("luta contra o cancro.", "fight against cancer.")}</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-foreground/80">
              {t(descricao, "Betty is 3 years old and has stage 4 neuroblastoma. Your donation helps her family take her to treatment in Barcelona.")}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <a href="#doar" className="rounded-md bg-[var(--sh-plum)] px-6 py-3.5 font-bold text-[var(--sh-on)] shadow-md transition hover:opacity-90">
              {t("Doar com carinho", "Donate with love")}
            </a>
            <span className="text-sm text-muted-foreground">{t("Pagamento seguro, sem saíres da página", "Secure payment, without leaving the page")}</span>
          </div>
          <img src="/media/betty-portrait.webp" width={780} height={886} fetchPriority="high"
            alt={t("Betty a sorrir", "Betty smiling")}
            className="mx-auto mt-6 w-full max-w-sm rounded-2xl" />
        </section>

        <section style={{ contentVisibility: "auto", containIntrinsicSize: "auto 900px" }} className="mx-auto max-w-2xl px-5 pb-12">
          <h2 className="text-4xl font-extrabold tracking-[-0.04em] text-[var(--sh-plum-dark)]">{t("A Betty precisa de chegar a Barcelona", "Betty needs to reach Barcelona")}</h2>
          <p className="mt-4 text-lg leading-8">{t("A Betty tem apenas 3 anos. Foi-lhe diagnosticado um neuroblastoma em fase 4 com metástases, que voltou pela segunda vez. Apesar de tudo, continua a sorrir.", "Betty is only 3. She was diagnosed with stage 4 metastatic neuroblastoma, which has come back for the second time. Despite everything, she keeps smiling.")}</p>
          <p className="mt-4 text-lg leading-8">{t("O teu donativo ajuda a família a levá-la ao tratamento em Barcelona que não está disponível no Reino Unido.", "Your donation helps her family take her to a treatment in Barcelona that isn't available in the UK.")}</p>
        </section>

        <section style={{ contentVisibility: "auto", containIntrinsicSize: "auto 900px" }} className="bg-[var(--sh-lilac)] px-5 py-14">
          <div className="mx-auto max-w-2xl">
            <h2 className="text-center text-4xl font-extrabold leading-tight tracking-[-0.04em] text-[var(--sh-indigo)]">
              {t("Conhece a menina", "Meet the little girl")}<br />{t("que podes ajudar", "you can help")}
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-center leading-7 text-foreground/70">
              {t("O teu donativo ajuda a Betty a chegar ao tratamento em Barcelona.", "Your donation helps Betty get to her treatment in Barcelona.")}
            </p>
            <div role="region" aria-roledescription={t("carrossel", "carousel")} aria-label={t("Fotografias da Betty", "Photos of Betty")} tabIndex={0} onKeyDown={aoUsarTecladoNaGaleria} className="mt-6">
              <div ref={galeriaRef} className="overflow-hidden">
                <div className="flex touch-pan-y select-none">
                  {fotos.map((foto, indice) => (
                    <div key={foto.imagem.url} aria-hidden={fotoAtual !== indice} className="min-w-0 flex-[0_0_100%]">
                      <img src={foto.imagem.url} alt={traduzir(en ? foto.altEn : foto.alt)} draggable={false} loading="lazy" decoding="async" className="aspect-[0.9] w-full bg-card object-contain" />
                    </div>
                  ))}
                </div>
              </div>
              <p className="mt-2 text-sm text-foreground/70">{traduzir(en ? fotoSelecionada.altEn : fotoSelecionada.alt)}</p>
              <div className="mt-2 flex items-center justify-between border-b border-foreground/15 pb-3 text-sm">
                <span>{fotoAtual + 1} / {fotos.length}</span>
                <span className="flex gap-4 text-[var(--sh-plum)]">
                  <button type="button" aria-label={t("Fotografia anterior", "Previous photo")} onClick={() => galeriaApi?.scrollPrev()}><ArrowLeft className="size-5" /></button>
                  <button type="button" aria-label={t("Fotografia seguinte", "Next photo")} onClick={() => galeriaApi?.scrollNext()}><ArrowRight className="size-5" /></button>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section style={{ contentVisibility: "auto", containIntrinsicSize: "auto 900px" }} className="mx-auto max-w-2xl px-5 py-12">
          <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.04em]">{t("Porque é que a Betty precisa de ir a Barcelona", "Why Betty needs to go to Barcelona")}</h2>
          <p className="mt-4 leading-7">{t("No Reino Unido, o neuroblastoma em fase 4 da Betty é considerado terminal e as opções locais esgotaram-se. Para uma menina de 3 anos, isso é devastador.", "In the UK, Betty's stage 4 neuroblastoma is considered terminal and local options have run out. For a 3-year-old girl, that is devastating.")}</p>
          <p className="mt-4 leading-7">{t("Em Barcelona, um hospital oferece um tratamento que não existe no Reino Unido e que tem como objetivo tratar este tipo de cancro. A equipa está pronta para a receber. O único obstáculo é o custo.", "In Barcelona, a hospital offers a treatment that doesn't exist in the UK and aims to treat this type of cancer. The team is ready to receive her. The only obstacle is the cost.")}</p>

          <figure className="mx-auto mt-6 max-w-sm">
            <img src="/media/betty-colo.webp" alt={t("Betty ao colo", "Betty being held")} loading="lazy" className="w-full rounded-2xl" />
            <figcaption className="mt-2 text-sm text-foreground/70">{t("Betty ao colo", "Betty being held")}</figcaption>
          </figure>
          <blockquote className="mt-8 border-l-4 border-[var(--sh-plum)] pl-4">
            <p className="text-2xl font-semibold leading-snug text-[var(--sh-plum-dark)]">{t("“Dá à Betty força para cada dia, conforto nos momentos difíceis e a hipótese de um tratamento que a cure.”", "“Give Betty strength for each day, comfort in the hard moments and the chance of a treatment that heals her.”")}</p>
          </blockquote>
        </section>

        <section id="doar" data-checkout className="mx-auto max-w-2xl scroll-mt-20 px-5 pb-12">
          <h2 className="text-4xl font-extrabold leading-tight tracking-[-0.045em] sm:text-5xl">{t("Como o teu donativo pode ajudar a Betty", "How your donation can help Betty")}</h2>
          <p className="mt-3 text-foreground/70">
            {t(`Escolhe um donativo, em ${nomeMoeda[moeda]}. `, `Choose a donation in ${nomeMoeda[moeda]}. `)}
            {moeda === "BRL" ? "Pagas com Pix, Link ou cartão em poucos segundos." : t("Pagas com Link ou cartão em poucos segundos.", "Pay with Link or card in seconds.")}
          </p>

          {preparando !== null && !exibido ? (
            <PreparandoPagamento titulo={t("Pagamento seguro", "Secure payment")} valor={formatarCentavosCampanha(preparando, moeda)} />
          ) : doacaoConcluida && cartao ? (
            <PosPagamentoCampanha
              campanhaAtual="betty"
              moeda={cartao.moeda}
              lang={lang}
              pais={pais}
              valorPagoCentavos={cartao.totalCentavos}
              campanhaLabel={t("a Betty e a sua família", "Betty and her family")}
              linkWhatsApp={idiomaTraduzido(lang) ? `https://wa.me/?text=${encodeURIComponent(traduzir(`See Betty's story and help if you can: ${LINK_DOACAO}`))}` : en ? LINK_WHATSAPP_EN : LINK_WHATSAPP}
              onVoltar={() => { setDoacaoConcluida(false); setCartao(null); }}
              criarPagamento={pagarOferta}
            />
          ) : exibido ? (
            <div data-etapa className="mt-6 rounded-md border border-border bg-card p-5">
              <div className="mb-5 rounded-md bg-cause-soft px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1 rounded px-3 py-2 text-sm font-bold bg-[var(--sh-plum)] text-[var(--sh-on)]"
                    title={exibido.mensal ? t("O mesmo valor será cobrado automaticamente todos os meses.", "The same amount will be charged automatically every month.") : undefined}
                  >
                    {exibido.mensal && <span aria-hidden="true">↻</span>}
                    {exibido.mensal ? t("Mensal", "Monthly") : t("Uma vez", "One time")}
                  </span>
                  <strong>{formatarCentavosCampanha(exibido.totalCentavos, exibido.moeda)}</strong>
                </div>
                <p className="mt-1 text-right text-xs text-muted-foreground">{t("Pagamento processado em", "Payment processed in")} {nomeMoeda[exibido.moeda]}.</p>
              </div>
              <h3 className="mb-4 text-lg font-extrabold">{t("Pagamento seguro", "Secure payment")}</h3>
              <CartaoForm moedaAntecipada={exibido.moeda} mensalAntecipado={exibido.mensal}
                clientSecret={exibido.clientSecret}
                publishableKey={exibido.publishableKey}
                pedidoId={exibido.pedidoId}
                totalCentavos={exibido.totalCentavos}
                lang={lang}
                pais={pais}
                variant="cause"
                somenteLink
                mostrarCarteiras
                  permitirPix={exibido.moeda === "BRL" && !exibido.mensal}
                valorFormatado={formatarCentavosCampanha(exibido.totalCentavos, exibido.moeda)}
                onPago={(pedidoId) => { pagamentoConcluidoRef.current = true; void dispararPurchase(pedidoId); setDoacaoConcluida(true); }}
                onVoltar={() => { setCartao(null); mostrarLembrete("abandono"); }}
              />
            </div>
          ) : (
            <>
              <div data-etapa className="mt-5 flex flex-wrap items-center gap-3">
                <div role="group" aria-label={t("Frequência do donativo", "Donation frequency")} className="grid grid-cols-2 gap-1 rounded-md border border-input bg-card p-1 text-sm font-bold">
                  {[false, true].map((m) => (
                    <button key={String(m)} type="button" aria-pressed={mensal === m} onClick={() => setMensal(m)} className={`touch-manipulation rounded px-4 py-2 transition-colors duration-75 ${mensal === m ? "bg-[var(--sh-plum)] text-[var(--sh-on)]" : "text-muted-foreground"}`}>
                      {m ? t("Mensal", "Monthly") : t("Uma vez", "One time")}
                    </button>
                  ))}
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" checked={cobrirTaxas} onChange={(e) => setCobrirTaxas(e.target.checked)} className="size-4 accent-[var(--sh-plum)]" />
                  {t(`Adicionar ${formatarCentavosCampanha(taxaCentavos, moeda)} para cobrir a taxa`, `Add ${formatarCentavosCampanha(taxaCentavos, moeda)} to cover the fee`)}
                </label>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {opcoes.map((o, i) => (
                  <button
                    key={o.v}
                    type="button"
                    disabled={carregando || !moedaPronta}
                    onClick={() => { setUsarOutro(false); setValor(o.v); void doar(false, o.v); }}
                    style={{ background: o.cor }}
                    className={`${tile} ${opcoes.length % 2 === 1 && i === opcoes.length - 1 ? "col-span-2 mx-auto w-[calc(50%-0.3rem)]" : ""} ${!usarOutro && valor === o.v ? "ring-2 ring-[var(--sh-plum-dark)] ring-offset-2" : ""}`}
                  >
                    <span aria-hidden="true" className="absolute -right-10 -top-16 size-40 rounded-full bg-[var(--sh-on)]/15" />
                    <span aria-hidden="true" className="absolute -right-6 -top-6 size-16 rounded-full bg-[var(--sh-on)]/10" />
                    <span className="relative flex items-start justify-between border-b border-[var(--sh-on)]/40 pb-2">
                      <span className="text-[clamp(1.25rem,6vw,2.25rem)] font-extrabold tracking-tight">{formatar(valorSugeridoNaMoedaCampanha(o.v, moeda)).replace(/[,.]00(?=\D*$)/, "")}</span>
                      <ArrowRight className="mt-2 size-5" aria-hidden="true" />
                    </span>
                    <span className="relative mt-2 font-bold">{t(o.texto.titulo[0]!, o.texto.titulo[1]!)}</span>
                    <span className="relative mt-1 text-sm leading-5 text-pretty">{t(o.texto.descricao[0]!, o.texto.descricao[1]!)}</span>
                    <span className="relative mt-auto pt-3 text-sm opacity-90">
                      {t("Total", "Total")} · {formatarCentavosCampanha(calcularDonativoCampanha(valorSugeridoNaMoedaCampanha(o.v, moeda), cobrirTaxas).totalCentavos, moeda)}
                    </span>
                  </button>
                ))}
              </div>
              <div className="mt-4 rounded-md border border-input bg-card p-3">
                <button type="button" aria-pressed={usarOutro} onClick={() => setUsarOutro(true)} className="w-full text-left text-sm font-bold">{t("Outro valor", "Other amount")}</button>
                {usarOutro ? (
                  <div data-etapa className="mt-3 flex gap-2">
                    <span className="relative flex-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">{simboloMoeda[moeda]}</span>
                      <input inputMode="decimal" autoFocus value={outro} onChange={(e) => setOutro(e.target.value)} placeholder={lang === "en" ? "0.00" : "0,00"} aria-label={t("Valor personalizado", "Custom amount")} className="w-full rounded-md border border-input bg-card py-3 pl-12 pr-3" />
                    </span>
                    <button type="button" onClick={() => void doar()} disabled={carregando || !moedaPronta} className="rounded-md bg-[var(--sh-plum)] px-4 font-bold text-[var(--sh-on)] disabled:opacity-60">
                      {carregando ? t("A processar...", "Processing...") : `${t("Doar", "Donate")} ${formatar(valorTotal)}`}
                    </button>
                  </div>
                ) : null}
              </div>
              <input className="mt-3 w-full rounded-md border border-input bg-card px-4 py-3 text-sm" autoComplete="name" placeholder={t("O teu nome (opcional)", "Your name (optional)")} value={nome} onChange={(e) => setNome(e.target.value)} />
              {carregando ? <p role="status" className="mt-3 text-center text-sm font-semibold text-[var(--sh-plum)]">{t("A preparar o pagamento...", "Preparing payment...")}</p> : null}
              {erro ? <p ref={alertaRef} role="alert" className="mt-3 rounded-md bg-cause-soft p-3 text-sm text-destructive">{erro}</p> : null}
              <p className="mt-4 flex items-start justify-center gap-1.5 text-center text-xs leading-5 text-muted-foreground">
                <LockKeyhole className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                {t("Pagamento seguro, sem saíres da página", "Secure payment, without leaving the page")}
              </p>
            </>
          )}
        </section>

        <section style={{ contentVisibility: "auto", containIntrinsicSize: "auto 900px" }} className="mx-auto max-w-2xl px-5">
          <details className="group border-b border-border pb-3">
            <summary className="flex cursor-pointer list-none items-center justify-between text-xl font-bold text-[var(--sh-plum-dark)]">
              {t("A história da Betty", "Betty's story")}
              <ChevronDown className="size-5 transition group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="mt-3 space-y-3 leading-7 text-foreground/80">
              <p>{t("A Betty tem apenas 3 anos. Foi-lhe diagnosticado um neuroblastoma em fase 4 com metástases, que voltou pela segunda vez. Apesar de tudo, continua a sorrir.", "Betty is only 3. She was diagnosed with stage 4 metastatic neuroblastoma, which has come back for the second time. Despite everything, she keeps smiling.")}</p>
              <p>{t("Em Barcelona, um hospital oferece um tratamento que não existe no Reino Unido e que tem como objetivo tratar este tipo de cancro. A equipa está pronta para a receber. O único obstáculo é o custo.", "In Barcelona, a hospital offers a treatment that doesn't exist in the UK and aims to treat this type of cancer. The team is ready to receive her. The only obstacle is the cost.")}</p>
              <p>{t("Cada contribuição ajuda a família a custear a possibilidade de tratamento em Barcelona e a manter a Betty rodeada de cuidado, conforto e esperança.", "Every contribution helps the family pay for the chance of treatment in Barcelona and keep Betty surrounded by care, comfort and hope.")}</p>
            </div>
          </details>
        </section>

        <section style={{ contentVisibility: "auto", containIntrinsicSize: "auto 900px" }} className="mx-auto mt-14 max-w-3xl px-0 sm:px-5">
          <div className="relative overflow-hidden bg-gradient-to-br from-[var(--sh-plum-dark)] to-[var(--sh-plum)] px-8 pb-8 pt-10 text-[var(--sh-on)]">
            <span aria-hidden="true" className="absolute -right-24 -top-10 size-80 rounded-full border-[40px] border-[var(--sh-on)]/10" />
            <h2 className="relative text-4xl font-extrabold tracking-[-0.045em] sm:text-5xl">{t("Apoio à Betty", "Support Betty")}</h2>
            <p className="relative mt-2 text-sm">{t("A tua bondade pode ajudar a Betty hoje.", "Your kindness can help Betty today.")}</p>
            <div className="relative mt-6 flex gap-12">
              <div className="border-r border-[var(--sh-on)]/25 pr-12">
                <p className="text-sm">{t("Angariado", "Raised")}</p>
                <p className="text-4xl font-extrabold tracking-tight">{meta(ANGIARIADO)}</p>
                <p className="text-sm">{t("de", "of")} {meta(META)}</p>
              </div>
              <div>
                <p className="text-sm">{t("Donativos", "Donations")}</p>
                <p className="text-4xl font-extrabold tracking-tight">{PESSOAS_DOARAM}</p>
              </div>
            </div>
            <div role="progressbar" aria-valuenow={PERCENTAGEM} aria-valuemin={0} aria-valuemax={100} aria-label={t("Progresso da campanha", "Campaign progress")} className="relative mt-5 h-2 overflow-hidden rounded-full bg-[var(--sh-on)]/25">
              <div className="h-full rounded-full bg-[var(--sh-on)]" style={{ width: `${PERCENTAGEM}%` }} />
            </div>
          </div>
        </section>

        <section style={{ contentVisibility: "auto", containIntrinsicSize: "auto 900px" }} className="mx-auto max-w-2xl px-5 py-10">
          <h2 className="border-b border-border pb-3 text-3xl font-extrabold tracking-[-0.04em]">{t("Perguntas frequentes", "Frequently asked questions")}</h2>
          <Accordion type="single" collapsible>
            <AccordionItem value="d">
              <AccordionTrigger className="font-bold hover:no-underline">{t("Para onde vai o meu dinheiro?", "Where does my money go?")}</AccordionTrigger>
              <AccordionContent className="leading-6 text-muted-foreground">{t("O teu donativo destina-se a apoiar a possibilidade de tratamento da Betty em Barcelona e os cuidados de que ela precisa.", "Your donation supports Betty's chance of treatment in Barcelona and the care she needs.")}</AccordionContent>
            </AccordionItem>
            <AccordionItem value="s">
              <AccordionTrigger className="font-bold hover:no-underline">{t("É seguro doar?", "Is it safe to donate?")}</AccordionTrigger>
              <AccordionContent className="leading-6 text-muted-foreground">{t("Sim. Os pagamentos são encriptados e processados com segurança pela Stripe, nesta mesma página.", "Yes. Payments are encrypted and securely processed by Stripe on this same page.")}</AccordionContent>
            </AccordionItem>
            <AccordionItem value="p">
              <AccordionTrigger className="font-bold hover:no-underline">{t("Agora não posso doar. Posso ajudar de outra forma?", "I can't donate right now. Can I help another way?")}</AccordionTrigger>
              <AccordionContent className="leading-6 text-muted-foreground">
                {t("Sim. Partilhar esta página com amigos e familiares é outra forma importante de ajudar a história da Betty a chegar a mais pessoas.", "Yes. Sharing this page with friends and family is another important way to help Betty's story reach more people.")}
                <span className="mt-3 flex gap-2">
                  <a href={idiomaTraduzido(lang) ? `https://wa.me/?text=${encodeURIComponent(traduzir(`See Betty's story and help if you can: ${LINK_DOACAO}`))}` : en ? LINK_WHATSAPP_EN : LINK_WHATSAPP} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-md border border-input px-3 py-2 text-xs font-bold"><MessageCircle className="size-4" />WhatsApp</a>
                  <button type="button" onClick={copiarLink} className="inline-flex items-center gap-1.5 rounded-md border border-input px-3 py-2 text-xs font-bold">{copiado ? <Check className="size-4" /> : <Link2 className="size-4" />}{copiado ? t("Ligação copiada", "Link copied") : t("Copiar ligação", "Copy link")}</button>
                </span>
                {erroCopia ? <span className="mt-2 block text-xs text-destructive">{t("Não foi possível copiar a ligação.", "We couldn't copy the link.")}</span> : null}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </section>
      </main>

      <UpsellEntradaCampanha
        open={lembreteAberto}
        onOpenChange={setLembreteAberto}
        campanhaAtual="betty"
        moeda={moeda}
        criarPagamento={pagarOferta}
      />

      <footer className="px-5 py-8 text-center text-[11px] leading-5 text-muted-foreground">
        {t("Donativos voluntários para apoiar o tratamento da Betty", "Voluntary donations to support Betty's treatment")}
      </footer>
    </div>
  );
}

function Borboleta() {
  return (
    <svg viewBox="0 0 32 28" className="h-7 w-8 text-[var(--sh-plum)]" aria-hidden="true" fill="currentColor">
      <ellipse cx="9" cy="8" rx="7.5" ry="6.5" />
      <ellipse cx="23" cy="8" rx="7.5" ry="6.5" />
      <ellipse cx="10" cy="20" rx="5" ry="6" transform="rotate(-25 10 20)" />
      <ellipse cx="22" cy="20" rx="5" ry="6" transform="rotate(25 22 20)" />
    </svg>
  );
}
