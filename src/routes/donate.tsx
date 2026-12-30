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
import {
  Activity,
  Check,
  Heart,
  Home,
  Link2,
  LockKeyhole,
  MapPin,
  MessageCircle,
  MoveHorizontal,
  ShieldCheck,
} from "lucide-react";
import { avisarSelecao, detectarMoedaCampanha, doarCartao } from "@/lib/pagamentos.functions";
import { CartaoForm, usePreviaPagamento, PreparandoPagamento, aquecerPagamento } from "@/components/cartao-form-lazy";
import { DoacaoAgradecimento } from "@/components/doacao-agradecimento";
import { PosPagamentoCampanha } from "@/components/pos-pagamento-campanha";
import { idiomaDaMoeda, eurosNaMoedaCampanha, formatarCentavosCampanha, formatarMoedaCampanha, interpretarValorMonetario, valorSugeridoNaMoedaCampanha, type MoedaCampanha } from "@/lib/moedas";
import { dispararPurchase } from "@/lib/purchase-track";
import { getFbCookies, iniciarCheckoutCampanha } from "@/components/meta-pixel";
import { lerUtms } from "@/lib/utm";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";


export const Route = createFileRoute("/donate")({
  head: () => ({
    links: [{ rel: "preconnect", href: "https://js.stripe.com" }],
    meta: [
      { title: "Apoio à Scarlett — Ajuda a Sua Recuperação" },
      {
        name: "description",
        content:
          "A Scarlett tem 5 anos e precisa de cuidados reconstrutivos e reabilitação. O teu donativo voluntário apoia a recuperação dela na Ucrânia.",
      },
      { property: "og:title", content: "Ajuda a Scarlett a Sorrir Sem Dor" },
      {
        property: "og:description",
        content:
          "A primeira operação é gratuita, mas a recuperação da Scarlett não. O teu donativo ajuda com tratamentos, reabilitação e cuidados das feridas.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Doacao,
});

const valoresSugeridos = [15, 25, 50, 100];
const VALOR_EXTRA = 15; // valor redondo na moeda local; convertido apenas em BRL
const TAXA_CARTAO = 4.99;
// Números da campanha, atualizados à mão à medida que a meta avança.
const ANGIARIADO = 1131;
const META = 2200;
const PESSOAS_DOARAM = 21;
const FALTA = META - ANGIARIADO;
const PERCENTAGEM = Math.round((ANGIARIADO / META) * 100);
const LINK_DOACAO = LINKS_CAMPANHAS.scarlett;
const CHAVES_LEMBRETE = {
  inatividade: "scarlett:lembrete-inatividade-visto",
  abandono: "scarlett:lembrete-abandono-visto",
} as const;
const CHAVE_SAIDA_CHECKOUT = "scarlett:saida-checkout";
const LINK_WHATSAPP = `https://wa.me/?text=${encodeURIComponent(
  `Vê a história da Scarlett e ajuda se puderes: ${LINK_DOACAO}`,
)}`;
const LINK_WHATSAPP_EN = `https://wa.me/?text=${encodeURIComponent(
  `See Scarlett's story and help if you can: ${LINK_DOACAO}`,
)}`;

const fotos = [
  { imagem: { url: "/media/scarlett.webp" }, miniatura: { url: "/media/scarlett-mini.webp" }, alt: "Scarlett a sorrir", altEn: "Scarlett smiling" },
  { imagem: { url: "/media/scarlett-red.webp" }, miniatura: { url: "/media/scarlett-red-mini.webp" }, alt: "Scarlett de camisola vermelha", altEn: "Scarlett in a red shirt" },
  { imagem: { url: "/media/scarlett-preto.webp" }, miniatura: { url: "/media/scarlett-preto-mini.webp" }, alt: "Scarlett sentada à mesa", altEn: "Scarlett sitting at a table" },
  { imagem: { url: "/media/scarlett-cadeira.webp" }, miniatura: { url: "/media/scarlett-cadeira-mini.webp" }, alt: "Scarlett na cadeira azul", altEn: "Scarlett in her blue chair" },
  { imagem: { url: "/media/scarlett-sofa.webp" }, miniatura: { url: "/media/scarlett-sofa-mini.webp" }, alt: "Scarlett no sofá", altEn: "Scarlett on the sofa" },
  { imagem: { url: "/media/scarlett-pijama.webp" }, miniatura: { url: "/media/scarlett-pijama-mini.webp" }, alt: "Scarlett de pijama azul", altEn: "Scarlett in blue pajamas" },
  { imagem: { url: "/media/scarlett-hospital.webp" }, miniatura: { url: "/media/scarlett-hospital-mini.webp" }, alt: "Scarlett a receber cuidados no hospital", altEn: "Scarlett receiving hospital care" },
  { imagem: { url: "/media/scarlett-verde.webp" }, miniatura: { url: "/media/scarlett-verde-mini.webp" }, alt: "Scarlett de camisola verde", altEn: "Scarlett in a green shirt" },
  { imagem: { url: "/media/scarlett-descanso.webp" }, miniatura: { url: "/media/scarlett-descanso-mini.webp" }, alt: "Scarlett a descansar", altEn: "Scarlett resting" },
];

// Valores da meta sem cêntimos, com ponto a separar milhares: 1.131 €
function eurMeta(v: number) {
  return `${Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")} €`;
}

function Doacao() {
  const [nome, setNome] = useState("");
  const [valor, setValor] = useState(25);
  const [outro, setOutro] = useState("");
  const [usarOutro, setUsarOutro] = useState(false);
  const [cobrirTaxas, setCobrirTaxas] = useState(true);
  const [mensal, setMensal] = useState(true);
  const [extraUsado, setExtraUsado] = useState(false);
  const [preparando, setPreparando] = useState<number | null>(null);
  const carregando = preparando !== null;
  const alertaRef = useRef<HTMLParagraphElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [fotoAtual, setFotoAtual] = useState(0);
  const [fundoAnterior, setFundoAnterior] = useState(0);
  const fotoAtualRef = useRef(0);
  const [copiado, setCopiado] = useState(false);
  const [erroCopia, setErroCopia] = useState(false);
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

  const avisarCard = useServerFn(avisarSelecao);
  const avisoCard = useRef<string | null>(null);
  const selecaoRastreada = useRef(false);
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
      // Os lembretes também funcionam quando o armazenamento do navegador está bloqueado.
    }
    lembretesMostradosRef.current[tipo] = true;
    setLembreteAberto(true);
  }, []);

  useEffect(() => {
    const idiomaAnterior = document.documentElement.lang;
    const tituloPagina = traduzir(en ? "Support Scarlett — Help Her Recovery" : "Apoio à Scarlett — Ajuda a Sua Recuperação");
    const descricaoPagina = traduzir(en
      ? "Scarlett is 5 years old and needs reconstructive care and rehabilitation. Your voluntary donation supports her recovery in Ukraine."
      : "A Scarlett tem 5 anos e precisa de cuidados reconstrutivos e reabilitação. O teu donativo voluntário apoia a recuperação dela na Ucrânia.");
    document.documentElement.lang = lang === "pt-PT" && moeda === "BRL" ? "pt-BR" : lang;
    document.title = tituloPagina;
    document.querySelector('meta[name="description"]')?.setAttribute("content", descricaoPagina);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", traduzir(en ? "Help Scarlett Smile Without Pain" : "Ajuda a Scarlett a Sorrir Sem Dor"));
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", traduzir(en
      ? "The first surgery is free, but Scarlett's recovery isn't. Your donation helps with treatments, rehabilitation and wound care."
      : "A primeira operação é gratuita, mas a recuperação da Scarlett não. O teu donativo ajuda com tratamentos, reabilitação e cuidados das feridas."));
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
        // A saída com o rato e o regresso à aba continuam cobertos sem armazenamento.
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
  const valorTotal = valorEscolhido + (cobrirTaxas ? eurosNaMoedaCampanha(TAXA_CARTAO, moeda) : 0);
  const valorCentavos = Math.round(valorTotal * 100);
  const fotoSelecionada = fotos[fotoAtual] ?? fotos[0]!;

  function escolherFoto(indice: number) {
    galeriaApi?.scrollTo(indice);
  }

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

  async function doar(extra = false) {
    setErro(null);
    if (extra) {
      setExtraUsado(true);
      setDoacaoConcluida(false);
    }
    if (!extra && ((usarOutro && !Number.isFinite(valorPersonalizado)) || valorCentavos < 100)) {
      setErro(t(`Escolhe um valor válido de, pelo menos, ${formatar(1)}.`, `Please choose a valid amount of at least ${formatar(1)}.`));
      return;
    }
    if (!extra && valorCentavos > 1000000) {
      setErro(t(`O valor máximo por donativo é ${formatar(10000)}.`, `The maximum donation is ${formatar(10000)}.`));
      return;
    }
    if (carregando) return;
    const chaveRef = extra ? chaveExtraRef : chaveDoacaoRef;
    if (!chaveRef.current) chaveRef.current = crypto.randomUUID();
    checkoutIniciadoRef.current = true;
    setLembreteAberto(false);
    const totalSolicitado = extra ? Math.round(valorSugeridoNaMoedaCampanha(VALOR_EXTRA, moeda) * 100) : valorCentavos;
    setPreparando(totalSolicitado);
    if (extra || !selecaoRastreada.current) iniciarCheckoutCampanha(chaveRef.current, moeda, totalSolicitado);
    aquecerPagamento();
    try {
      window.__lovableEvents?.track?.("project.checkout_started", { page: "donate", items: 1 });
      const fb = getFbCookies();
      const utms = lerUtms();
      const dados = {
        nome: nome.trim().length >= 2 ? nome.trim() : undefined,
        valorCentavos: totalSolicitado,
        campanha: "nepal",
        selecaoAvisada: !extra && avisoCard.current !== null,
        mensal: extra ? false : mensal,
        ...(chaveRef.current ? { chaveIdempotencia: chaveRef.current } : {}),
        moedaFallback: moeda,
        ...utms,
        ...fb,
      };
      const intent = await fnCartao({ data: dados });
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
        if (!extra) { selecaoRastreada.current = false; avisoCard.current = null; }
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

  const previa = usePreviaPagamento(preparando, moeda, mensal);
  const exibido = cartao ?? previa;

  return (
    <div hidden={!moedaPronta} onClickCapture={(evento) => {
      const alvo = evento.target;
      if (alvo instanceof Element && alvo.closest('a[href="#doar"], a[href="#donation-card"]')) {
        checkoutIniciadoRef.current = true;
      }
    }} className="donation-page min-h-screen bg-card text-foreground">
      <ImagemTopoCampanhas />
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-lg items-center justify-between gap-4 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Heart className="size-5 shrink-0 fill-cause text-cause" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold">{t("Apoio à Scarlett", "Support Scarlett")}</p>
              <p className="truncate text-[11px] text-muted-foreground">{t("Campanha de Yuliia Shmatlai", "Campaign by Yuliia Shmatlai")}</p>
            </div>
          </div>
          <a
            href="#donation-card"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-cause px-4 py-2 text-sm font-extrabold text-cause-foreground shadow-sm transition hover:opacity-90"
          >
            <Heart className="size-4 fill-current" aria-hidden="true" />
            {t("Doar", "Donate")}
          </a>
        </div>
      </header>

      <main>
        <div className="mx-auto max-w-md px-4 pb-12 pt-5">
          <section aria-label={t("Fotografias da Scarlett", "Photos of Scarlett")}>
            <div
              role="region"
              aria-roledescription={t("carrossel", "carousel")}
              aria-label={t("Fotografias da Scarlett. Arrasta para os lados ou usa as setas do teclado para trocar.", "Photos of Scarlett. Swipe or use the arrow keys to browse.")}
              tabIndex={0}
              onKeyDown={aoUsarTecladoNaGaleria}
              className="relative overflow-hidden rounded-2xl bg-muted shadow-sm outline-offset-4"
            >
              <img
                key={`fundo-anterior-${fundoAnterior}`}
                src={fotos[fundoAnterior]?.imagem.url ?? fotoSelecionada.imagem.url}
                alt=""
                aria-hidden="true"
                draggable={false}
                decoding="async"
                className="pointer-events-none absolute inset-0 h-full w-full scale-150 object-cover opacity-55 blur-2xl"
              />
              <img
                key={`fundo-atual-${fotoAtual}`}
                src={fotoSelecionada.imagem.url}
                alt=""
                aria-hidden="true"
                draggable={false}
                decoding="async"
                className="animate-foto-fundo pointer-events-none absolute inset-0 h-full w-full scale-150 object-cover blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-background/25"
              />
              <div ref={galeriaRef} className="relative cursor-grab overflow-hidden rounded-2xl active:cursor-grabbing">
                <div className="flex touch-pan-y select-none [backface-visibility:hidden] [will-change:transform]">
                  {fotos.map((foto, indice) => (
                    <div
                      key={foto.imagem.url}
                      role="group"
                      aria-roledescription={t("fotografia", "photo")}
                      aria-label={`${indice + 1} ${t("de", "of")} ${fotos.length}`}
                      aria-hidden={fotoAtual !== indice}
                      className="relative aspect-[0.95] min-w-0 flex-[0_0_100%] overflow-hidden"
                    >
                      <img
                        src={foto.imagem.url}
                        alt={traduzir(en ? foto.altEn : foto.alt)}
                        draggable={false}
                        decoding="async"
                        loading={indice === 0 ? "eager" : "lazy"}
                        fetchPriority={indice === 0 ? "high" : "auto"}
                        className="absolute inset-0 h-full w-full object-contain"
                      />
                    </div>
                  ))}
                </div>
              </div>
              <p aria-live="polite" className="sr-only">
                {t("Fotografia", "Photo")} {fotoAtual + 1} {t("de", "of")} {fotos.length}: {traduzir(en ? fotoSelecionada.altEn : fotoSelecionada.alt)}
              </p>
              <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center gap-1.5">
                {fotos.map((foto, indice) => (
                  <button
                    key={foto.imagem.url}
                    type="button"
                    aria-label={`${t("Mostrar fotografia", "Show photo")} ${indice + 1}`}
                    aria-pressed={fotoAtual === indice}
                    onClick={() => escolherFoto(indice)}
                    className={`h-1.5 rounded-full shadow-sm transition-all ${
                      fotoAtual === indice ? "w-5 bg-card" : "w-1.5 bg-card/60"
                    }`}
                  />
                ))}
              </div>
            </div>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <MoveHorizontal className="size-4" aria-hidden="true" />
              {t("Arrasta a fotografia para o lado para veres mais", "Swipe the photo to see more")}
            </p>
            <div className="mt-2 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {fotos.map((foto, indice) => (
                <button
                  key={foto.imagem.url}
                  type="button"
                  aria-label={`${t("Abrir fotografia", "Open photo")} ${indice + 1}`}
                  aria-pressed={fotoAtual === indice}
                  onClick={() => escolherFoto(indice)}
                  className={`aspect-square w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                    fotoAtual === indice ? "border-cause" : "border-transparent opacity-75"
                  }`}
                >
                  <img src={foto.miniatura.url} alt="" width={200} height={200} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </section>

          <section className="px-1 pb-7 pt-6 text-center">
            <h1 className="text-balance text-3xl font-extrabold leading-[1.12] tracking-tight">
              {t("Para a Scarlett de 5 aninhos, sorrir pode doer. E ela sorri na mesma.", "For 5-year-old Scarlett, smiling can hurt. And she smiles anyway.")}
            </h1>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5" aria-hidden="true" />
              {t("Ucrânia", "Ukraine")}
            </p>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
              {t("As cicatrizes dela não crescem com ela. A primeira operação é gratuita. A recuperação, não.", "Her scars don't grow with her. The first surgery is free. The recovery isn't.")}
            </p>
          </section>

          <section
            id="donation-card" data-checkout

            aria-label={t("Progresso da campanha e donativo", "Campaign progress and donation")}
            className="scroll-mt-20 rounded-2xl border border-cause/25 bg-card p-5 shadow-[var(--shadow-cause)] ring-4 ring-cause/5"
          >
            <div aria-label={t("Progresso da campanha", "Campaign progress")}>
              <p className="text-3xl font-extrabold leading-none tracking-tight">
                {meta(ANGIARIADO)}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("angariados de uma meta de", "raised of a")} {meta(META)}{lang === "en" ? " goal" : ""}
              </p>
              <div
                role="progressbar"
                aria-valuenow={PERCENTAGEM}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={t(`Meta de ${meta(META)}`, `Goal of ${meta(META)}`)}
                className="mt-4 h-2 w-full overflow-hidden rounded-full bg-cause-info"
              >
                <div
                  className="h-full rounded-full bg-cause transition-all duration-700"
                  style={{ width: `${PERCENTAGEM}%` }}
                />
              </div>
              <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span>
                  <strong className="font-extrabold">{PESSOAS_DOARAM}</strong>{" "}
                  <span className="text-muted-foreground">{t("pessoas já doaram", "people have donated")}</span>
                </span>
                <span aria-hidden="true" className="h-3.5 w-px bg-border" />
                <span>
                  <strong className="font-extrabold">{meta(FALTA)}</strong>{" "}
                  <span className="text-muted-foreground">{t("ainda em falta", "still to go")}</span>
                </span>
              </p>
            </div>

            {preparando !== null && !exibido ? (
              <PreparandoPagamento titulo={t("Pagamento seguro", "Secure payment")} valor={formatarCentavosCampanha(preparando, moeda)} />
            ) : doacaoConcluida && cartao ? (
              <PosPagamentoCampanha
                campanhaAtual="scarlett"
                moeda={cartao.moeda}
                lang={lang}
                pais={pais}
                valorPagoCentavos={cartao.totalCentavos}
                campanhaLabel={t("a Scarlett", "Scarlett")}
                linkWhatsApp={idiomaTraduzido(lang) ? `https://wa.me/?text=${encodeURIComponent(traduzir(`See Scarlett's story and help if you can: ${LINK_DOACAO}`))}` : en ? LINK_WHATSAPP_EN : LINK_WHATSAPP}
                onVoltar={() => {
                  setDoacaoConcluida(false);
                  setCartao(null);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                criarPagamento={pagarOferta}
              />
            ) : exibido ? (
              <div data-etapa className="mt-6 border-t border-border pt-5">
                <div className="mb-5 rounded-xl bg-cause-soft px-4 py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1 rounded px-3 py-2 text-sm font-bold bg-cause text-cause-foreground"
                      title={exibido.mensal ? t("O mesmo valor será cobrado automaticamente todos os meses.", "The same amount will be charged automatically every month.") : undefined}
                    >
                      {exibido.mensal && <span aria-hidden="true">↻</span>}
                      {exibido.mensal ? t("Mensal", "Monthly") : t("Uma vez", "One time")}
                    </span>
                    <strong>{formatarCentavosCampanha(exibido.totalCentavos, exibido.moeda)}</strong>
                  </div>
                  <p className="mt-1 text-right text-xs text-muted-foreground">
                    {t("Pagamento processado em", "Payment processed in")} {nomeMoeda[exibido.moeda]}.
                  </p>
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
                  onPago={(pedidoId) => {
                    pagamentoConcluidoRef.current = true;
                    void dispararPurchase(pedidoId);
                    setDoacaoConcluida(true);
                  }}
                  onVoltar={() => {
                    setCartao(null);
                    mostrarLembrete("abandono");
                  }}
                />
              </div>
            ) : (
              <div data-etapa className="mt-6">
                <div role="group" aria-label={t("Frequência do donativo", "Donation frequency")} className="mb-4 grid w-fit max-w-full grid-cols-2 gap-1 rounded-md border border-input bg-card p-1 text-sm font-bold">
                  {[false, true].map((m) => (
                    <button
                      key={String(m)}
                      type="button"
                      aria-pressed={mensal === m}
                      onClick={() => setMensal(m)}
                      className={`touch-manipulation rounded px-4 py-2 transition-colors duration-75 ${mensal === m ? "bg-cause text-cause-foreground" : "text-muted-foreground hover:text-foreground"}`}
                    >
                      {m ? t("Mensal", "Monthly") : t("Uma vez", "One time")}
                    </button>
                  ))}
                </div>
                <p className="mb-2.5 text-left text-xs font-extrabold">{t("Escolhe um valor", "Choose an amount")}</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {valoresSugeridos.map((v) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={!usarOutro && valor === v}
                      onClick={() => {
                        setUsarOutro(false);
                        setValor(v);
                        if (!selecaoRastreada.current) {
                          const total = valorSugeridoNaMoedaCampanha(v, moeda) + (cobrirTaxas ? eurosNaMoedaCampanha(TAXA_CARTAO, moeda) : 0);
                          const id = crypto.randomUUID();
                          avisoCard.current = id;
                          void avisarCard({ data: { campanha: "nepal", moedaFallback: moeda, mensal, valorCentavos: Math.round(total * 100), chaveIdempotencia: id } })
                            .catch(() => false).then(ok => { if (!ok && avisoCard.current === id) avisoCard.current = null; });
                          iniciarCheckoutCampanha(id, moeda, Math.round(total * 100));
                          selecaoRastreada.current = true;
                        }
                        setErro(null);
                      }}
                      className={`rounded-xl border px-3 py-3.5 text-base font-extrabold transition ${
                        !usarOutro && valor === v
                          ? "border-cause bg-cause-soft ring-1 ring-cause"
                          : "border-input bg-card hover:border-cause/50"
                      }`}
                    >
                      {formatar(valorSugeridoNaMoedaCampanha(v, moeda))}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  aria-pressed={usarOutro}
                  onClick={() => {
                    setUsarOutro(true);
                    setErro(null);
                  }}
                  className={`mt-2.5 w-full rounded-xl border px-3 py-3 text-sm font-bold transition ${
                    usarOutro
                      ? "border-cause bg-cause-soft ring-1 ring-cause"
                      : "border-input bg-card hover:border-cause/50"
                  }`}
                >
                  {t("Outro valor", "Other amount")}
                </button>
                {usarOutro ? (
                  <label data-etapa className="mt-3 block text-left text-xs font-bold">
                    {t("Valor em", "Amount in")} {nomeMoeda[moeda]}
                    <span className="relative mt-1.5 block">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">{simboloMoeda[moeda]}</span>
                      <input
                        inputMode="decimal"
                        autoFocus
                        value={outro}
                        onChange={(e) => setOutro(e.target.value)}
                        placeholder={lang === "en" ? "0.00" : "0,00"}
                        aria-label={t(`Valor personalizado do donativo em ${nomeMoeda[moeda]}`, `Custom donation amount in ${nomeMoeda[moeda]}`)}
                        className={`w-full rounded-xl border border-input bg-card py-3 pr-4 ${moeda === "EUR" ? "pl-8" : moeda === "BRL" ? "pl-12" : "pl-14"}`}
                      />
                    </span>
                  </label>
                ) : null}

                <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-input bg-cause-soft/50 p-3 text-left text-xs">
                  <input
                    type="checkbox"
                    checked={cobrirTaxas}
                    onChange={(e) => setCobrirTaxas(e.target.checked)}
                    className="mt-0.5 size-4 shrink-0 accent-[var(--cause)]"
                  />
                  <span>
                    <strong>{t(`Adicionar ${formatar(eurosNaMoedaCampanha(TAXA_CARTAO, moeda))} para cobrir as taxas do cartão`, `Add ${formatar(eurosNaMoedaCampanha(TAXA_CARTAO, moeda))} to cover card fees`)}</strong>
                    <span className="block text-muted-foreground">{t("Assim todo o teu donativo chega à Scarlett.", "That way your whole donation reaches Scarlett.")}</span>
                  </span>
                </label>

                <label className="mt-5 block text-left text-xs font-extrabold">
                  {t("Nome (opcional)", "Name (optional)")}
                  <input
                    className="mt-1.5 w-full rounded-xl border border-input bg-card px-4 py-3 text-sm font-normal"
                    autoComplete="name"
                    autoCapitalize="words"
                    enterKeyHint="next"
                    placeholder={t("O teu nome", "Your name")}
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                  />
                </label>

                {erro ? (
                  <p ref={alertaRef} role="alert" className="mt-4 rounded-lg bg-cause-soft p-3 text-sm text-destructive">
                    {erro}
                  </p>
                ) : null}

                <p className="mt-5 text-center text-xs font-bold text-cause">
                  {t("O teu donativo aproxima a Scarlett da recuperação.", "Your donation brings Scarlett closer to recovery.")}
                </p>
                <button
                  type="button"
                  onClick={() => void doar()}
                  disabled={carregando || !moedaPronta}
                  className="animate-chamada-doacao mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-cause py-4 text-base font-extrabold text-cause-foreground shadow-[var(--shadow-cause)] transition hover:scale-[1.01] hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Heart className="size-5 fill-current" aria-hidden="true" />
                  {!moedaPronta ? t("A preparar...", "Getting ready...") : carregando ? t("A processar...", "Processing...") : `${t("Continuar", "Continue")} · ${formatar(valorTotal)}`}
                </button>
                <p className="mt-3 flex items-start justify-center gap-1.5 text-center text-[11px] leading-5 text-muted-foreground">
                  <LockKeyhole className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {moeda === "BRL"
                    ? "Pagamento seguro com Pix, Link ou cartão em reais (1 € = R$ 6,00), sem saíres desta página."
                    : traduzir(en
                      ? `Secure payment with Link or card in ${nomeMoeda[moeda]}, without leaving this page.`
                      : "Pagamento seguro com Link ou cartão em euros, sem saíres desta página.")}
                </p>
              </div>
            )}

            <div className="mt-5 border-t border-border pt-5 text-center">
              <p className="text-xs font-bold">{t("Não podes doar agora? Partilhar também ajuda.", "Can't donate right now? Sharing helps too.")}</p>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <a
                  href={idiomaTraduzido(lang) ? `https://wa.me/?text=${encodeURIComponent(traduzir(`See Scarlett's story and help if you can: ${LINK_DOACAO}`))}` : en ? LINK_WHATSAPP_EN : LINK_WHATSAPP}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-input px-3 py-2.5 text-xs font-bold transition hover:bg-cause-soft"
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  WhatsApp
                </a>
                <button
                  type="button"
                  onClick={copiarLink}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-input px-3 py-2.5 text-xs font-bold transition hover:bg-cause-soft"
                >
                  {copiado ? <Check className="size-4" /> : <Link2 className="size-4" />}
                  {copiado ? t("Ligação copiada", "Link copied") : t("Copiar ligação", "Copy link")}
                </button>
              </div>
              {erroCopia ? (
                <p className="mt-2 text-xs text-destructive">{t("Não foi possível copiar a ligação. Copia-a diretamente no navegador.", "We couldn't copy the link. Please copy it from your browser.")}</p>
              ) : null}
            </div>
          </section>

          <section className="py-10 text-center">
            <p className="text-sm leading-7 text-muted-foreground">
              {t("A Scarlett está a crescer. As cicatrizes, não. A pele do rosto, da cabeça e do pescoço repuxa, às vezes até rasga. Sorrir, abrir a boca, simplesmente ser criança: tudo isso pode doer.", "Scarlett is growing. Her scars aren't. The skin on her face, head and neck pulls tight and sometimes even tears. Smiling, opening her mouth, simply being a child: all of it can hurt.")}
            </p>
            <div className="mt-7 grid grid-cols-3 border-y border-border py-5">
              <div className="px-1">
                <p className="text-lg font-extrabold">{t("5 anos", "5 years")}</p>
                <p className="mt-1 text-[11px] leading-4 text-muted-foreground">{t("é a idade da Scarlett", "is Scarlett's age")}</p>
              </div>
              <div className="border-x border-border px-1">
                <p className="text-lg font-extrabold">{t("Anos", "Years")}</p>
                <p className="mt-1 text-[11px] leading-4 text-muted-foreground">{t("de cuidados reconstrutivos ainda pela frente", "of reconstructive care still ahead")}</p>
              </div>
              <div className="px-1">
                <p className="text-lg font-extrabold">{t("18 meses", "18 months")}</p>
                <p className="mt-1 text-[11px] leading-4 text-muted-foreground">{t("até ao primeiro dia de escola", "until her first day of school")}</p>
              </div>
            </div>
          </section>

          <section className="text-center">
            <h2 className="text-xl font-extrabold">{t("Sem pai nem mãe ao lado da cama", "No mom or dad by her bedside")}</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              {t("A Scarlett vive numa instituição de acolhimento na Ucrânia. Os pais perderam o poder parental. Por isso, não há ninguém que organize o tratamento dela, nem que o pague.", "Scarlett lives in a care home in Ukraine. Her parents lost parental rights, so there is no one to organize her treatment or pay for it.")}
            </p>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              {t("Yuliia Shmatlai falou com o diretor da instituição, conheceu o plano de tratamento e lançou esta campanha.", "Yuliia Shmatlai spoke with the director of the care home, learned about the treatment plan and started this campaign.")}
            </p>
          </section>


          <img
            src="/media/scarlett-red.webp"
            alt={t("A Scarlett a sorrir com uma camisola vermelha entre os brinquedos", "Scarlett smiling in a red sweater among her toys")}
            className="mt-7 aspect-[0.95] w-full rounded-2xl object-contain object-top shadow-sm"
            loading="lazy"
          />

          <section className="py-10 text-center">
            <h2 className="text-xl font-extrabold">{t("A primeira operação é gratuita. A recuperação, não.", "The first surgery is free. The recovery isn't.")}</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              {t("Um cirurgião reconstrutivo dos Estados Unidos ofereceu-se para fazer gratuitamente, na Ucrânia, o primeiro tratamento a laser das cicatrizes.", "A reconstructive surgeon from the United States offered to perform the first laser scar treatment in Ukraine for free.")}
            </p>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              {t("Mas um tratamento não chega. Depois vêm a reabilitação, o tratamento das feridas, a terapia das cicatrizes e novas operações à medida que ela cresce. Essa parte ainda tem de ser paga.", "But one treatment isn't enough. Then come rehabilitation, wound care, scar therapy and new surgeries as she grows. That part still has to be paid for.")}
            </p>
            <div className="mt-7 rounded-2xl bg-cause-info p-5 text-sm font-semibold leading-6">
              {t("Cada donativo, de qualquer valor, ajuda a fazer avançar a recuperação da Scarlett.", "Every donation, of any amount, helps move Scarlett's recovery forward.")}
            </div>
          </section>

          <section>
            <h2 className="text-center text-xl font-extrabold">{t("Para onde vai o teu donativo", "Where your donation goes")}</h2>
            <ul className="mt-5 space-y-4 text-sm leading-6">
              <li className="flex items-start gap-3">
                <Heart className="mt-1 size-4 shrink-0 fill-cause text-cause" aria-hidden="true" />
                <span>{t("Reabilitação depois das operações", "Rehabilitation after surgeries")}</span>
              </li>
              <li className="flex items-start gap-3">
                <Heart className="mt-1 size-4 shrink-0 fill-cause text-cause" aria-hidden="true" />
                <span>{t("Medicamentos e tratamento das feridas", "Medicine and wound care")}</span>
              </li>
              <li className="flex items-start gap-3">
                <Heart className="mt-1 size-4 shrink-0 fill-cause text-cause" aria-hidden="true" />
                <span>{t("Terapia das cicatrizes e pressoterapia", "Scar therapy and pressure therapy")}</span>
              </li>
              <li className="flex items-start gap-3">
                <Heart className="mt-1 size-4 shrink-0 fill-cause text-cause" aria-hidden="true" />
                <span>{t("Novos tratamentos a laser e operações reconstrutivas", "New laser treatments and reconstructive surgeries")}</span>
              </li>
            </ul>
          </section>


          <img
            src="/media/scarlett-hospital.webp"
            alt={t("A Scarlett a receber cuidados no hospital", "Scarlett receiving care in the hospital")}
            className="mt-7 aspect-[0.95] w-full rounded-2xl object-contain object-top shadow-sm"
            loading="lazy"
          />

          <section className="py-10 text-center">
            <h2 className="text-xl font-extrabold">{t("A meta: o primeiro dia de escola", "The goal: her first day of school")}</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              {t("Daqui a cerca de ano e meio, a Scarlett entra para o 1.º ano. A esperança é que entre na sala de aula com menos dor e mais confiança.", "In about a year and a half, Scarlett starts first grade. The hope is that she walks into the classroom with less pain and more confidence.")}
            </p>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              {t("A Yuliia promete partilhar atualizações sobre a evolução dela e, sempre que possível, documentação do tratamento.", "Yuliia promises to share updates on her progress and, whenever possible, treatment records.")}
            </p>
          </section>


          <img
            src="/media/scarlett-verde.webp"
            alt={t("A Scarlett a sorrir em casa com uma camisola verde", "Scarlett smiling at home in a green sweater")}
            className="aspect-[1.2] w-full rounded-2xl object-contain shadow-sm"
            loading="lazy"
          />

          <section className="py-10">
            <h2 className="text-center text-xl font-extrabold">{t("Ajudar leva um minuto", "Helping takes one minute")}</h2>
            <ol className="mt-5 space-y-5">
              <li className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-cause-info text-xs font-extrabold">1</span>
                <div>
                  <h3 className="text-sm font-extrabold">{t("Escolhe um valor", "Choose an amount")}</h3>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{t("Escolhe um dos valores acima ou escreve o teu.", "Pick one of the amounts above or enter your own.")}</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-cause-info text-xs font-extrabold">2</span>
                <div>
                  <h3 className="text-sm font-extrabold">{moeda === "BRL" ? "Paga com Pix, Link ou cartão" : t("Paga com Link", "Pay with Link")}</h3>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{t("O pagamento é encriptado e processado pela Stripe nesta página.", "Payment is encrypted and processed by Stripe right on this page.")}</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-cause-info text-xs font-extrabold">3</span>
                <div>
                  <h3 className="text-sm font-extrabold">{t("Partilha a ligação", "Share the link")}</h3>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{t("Uma mensagem num grupo chega a pessoas que, de outra forma, nunca conheceriam a Scarlett.", "One message in a group reaches people who would otherwise never meet Scarlett.")}</p>
                </div>
              </li>
            </ol>
          </section>

          <section>
            <h2 className="border-b border-border pb-3 text-left text-xl font-extrabold">{t("Perguntas frequentes", "Frequently asked questions")}</h2>
            <Accordion type="single" collapsible>
              <AccordionItem value="destination">
                <AccordionTrigger className="font-bold hover:no-underline">{t("Para onde vai o meu dinheiro?", "Where does my money go?")}</AccordionTrigger>
                <AccordionContent className="leading-6 text-muted-foreground">
                  {t("O teu donativo destina-se a apoiar a reabilitação da Scarlett, o tratamento das feridas, a terapia das cicatrizes e futuras operações reconstrutivas.", "Your donation supports Scarlett's rehabilitation, wound care, scar therapy and future reconstructive surgeries.")}
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="security">
                <AccordionTrigger className="font-bold hover:no-underline">{t("É seguro doar?", "Is it safe to donate?")}</AccordionTrigger>
                <AccordionContent className="leading-6 text-muted-foreground">
                  {moeda === "BRL"
                    ? "Sim. Os pagamentos por Pix, Link ou cartão são encriptados e processados com segurança pela Stripe. No Pix, o QR Code oficial é apresentado pela Stripe."
                    : t("Sim. Os pagamentos por cartão são encriptados e processados com segurança pela Stripe, sem te enviarmos para outra página de pagamento.", "Yes. Card payments are encrypted and securely processed by Stripe, without sending you to another payment page.")}
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="purchase">
                <AccordionTrigger className="font-bold hover:no-underline">{t("Isto é uma compra?", "Is this a purchase?")}</AccordionTrigger>
                <AccordionContent className="leading-6 text-muted-foreground">
                  {t("Não. Este é um donativo voluntário e não dá acesso a nenhum produto digital.", "No. This is a voluntary donation and does not give access to any digital product.")}
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="sharing">
                <AccordionTrigger className="font-bold hover:no-underline">{t("Agora não posso doar. Posso ajudar de outra forma?", "I can't donate right now. Can I help another way?")}</AccordionTrigger>
                <AccordionContent className="leading-6 text-muted-foreground">
                  {t("Sim. Partilhar esta página com amigos e familiares é outra forma importante de ajudar a história da Scarlett a chegar a mais pessoas.", "Yes. Sharing this page with friends and family is another important way to help Scarlett's story reach more people.")}
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </section>
        </div>

        <section className="bg-cause-info px-5 py-12 text-center">
          <Heart className="mx-auto size-7 fill-cause text-cause" aria-hidden="true" />
          <h2 className="mx-auto mt-4 max-w-sm text-3xl font-extrabold leading-tight">
            {t("A tua bondade pode ajudar a Scarlett hoje.", "Your kindness can help Scarlett today.")}
          </h2>
          <a
            href="#donation-card"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-cause px-7 py-3.5 font-extrabold text-cause-foreground shadow-md transition hover:opacity-90"
          >
            <Heart className="size-5 fill-current" aria-hidden="true" />
            {t("Doar com carinho", "Donate with love")}
          </a>
        </section>
      </main>

      <UpsellEntradaCampanha
        open={lembreteAberto}
        onOpenChange={setLembreteAberto}
        campanhaAtual="scarlett"
        moeda={moeda}
        criarPagamento={pagarOferta}
      />

      <footer className="px-5 py-8 text-center">
        <div className="mx-auto flex max-w-md items-center justify-center gap-2 text-xs font-bold">
          <ShieldCheck className="size-4 text-cause" aria-hidden="true" />
          {t("Donativos voluntários para a recuperação da Scarlett", "Voluntary donations for Scarlett's recovery")}
        </div>
        <p className="mx-auto mt-2 max-w-sm text-[11px] leading-5 text-muted-foreground">
          {t("Pagamentos seguros por cartão, processados pela Stripe em euros. Este donativo é independente de qualquer compra de produtos.", "Secure card payments processed by Stripe. This donation is separate from any product purchase.")}
        </p>
        <div className="mt-5 flex items-center justify-center gap-4 text-muted-foreground" aria-hidden="true">
          <Activity className="size-4" />
          <Heart className="size-4 fill-cause text-cause" />
          <Home className="size-4" />
        </div>
      </footer>
    </div>
  );
}
