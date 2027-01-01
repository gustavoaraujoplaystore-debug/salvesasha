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
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, Link2, LockKeyhole, MessageCircle, MessageSquareText } from "lucide-react";
import { detectarMoedaCampanha, doarCartao } from "@/lib/pagamentos.functions";
import { CartaoForm, usePreviaPagamento, PreparandoPagamento, aquecerPagamento } from "@/components/cartao-form-lazy";
import { DoacaoAgradecimento } from "@/components/doacao-agradecimento";
import { PosPagamentoCampanha } from "@/components/pos-pagamento-campanha";
import { calcularDonativoShamila, idiomaDaMoeda, formatarCentavosCampanha, formatarMoedaCampanha, interpretarValorMonetario, valorSugeridoNaMoedaCampanha, type MoedaCampanha } from "@/lib/moedas";
import { dispararPurchase } from "@/lib/purchase-track";
import { getFbCookies, iniciarCheckoutCampanha } from "@/components/meta-pixel";
import { lerUtms } from "@/lib/utm";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const titulo = "Ajuda a aliviar a dor da Shamila";
const descricao =
  "A Shamila nasceu com epidermólise bolhosa. O teu donativo ajuda a mãe a comprar medicação para a dor e pensos para as feridas.";

export const Route = createFileRoute("/donate3")({
  head: () => ({
    meta: [
      { title: titulo },
      { name: "description", content: descricao },
      { property: "og:title", content: titulo },
      { property: "og:description", content: descricao },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://js.stripe.com" },
      { rel: "preload", as: "image", href: "/media/shamila.webp", fetchPriority: "high" },
    ],
  }),
  component: Campanha,
});

const opcoes = [
  { v: 30, cor: "var(--sh-plum)", titulo: ["Medicação para a dor", "Pain medication"], sub: ["Ajuda a aliviar a dor nos dias mais difíceis", "Helps ease the pain on the hardest days"] },
  { v: 50, cor: "var(--sh-indigo)", titulo: ["Medicação para a dor", "Pain medication"], sub: ["Mais dias com a dor aliviada", "More days with the pain eased"] },
  { v: 100, cor: "var(--sh-raspberry)", titulo: ["Pensos para as feridas", "Wound dressings"], sub: ["Pensos especiais para as trocas diárias", "Special dressings for daily changes"] },
  { v: 150, cor: "var(--sh-violet)", titulo: ["Trocas de pensos", "Dressing changes"], sub: ["Pensos limpos e medicação para a dor", "Clean dressings and pain medication"] },
  { v: 200, cor: "var(--sh-blue)", titulo: ["Refeições e feridas", "Meals and wounds"], sub: ["Ajuda com refeições e pensos novos", "Helps with meals and new dressings"] },
  { v: 500, cor: "var(--sh-magenta)", titulo: ["Cuidados diários", "Daily care"], sub: ["Medicação, pensos e refeições", "Medication, dressings and meals"] },
  { v: 1000, cor: "var(--sh-plum-dark)", titulo: ["Cuidados contínuos", "Ongoing care"], sub: ["Medicação, pensos e refeições por mais tempo", "Medication, dressings and meals for longer"] },
];
const mensagens = [
  { nome: "Ana M.", valor: 50, texto: ["Que Deus abençoe a Shamila e dê muita força à família. Estamos convosco. 🙏", "May God bless Shamila and give her family strength. We are with you. 🙏"] },
  { nome: "Ricardo F.", valor: 30, texto: ["Uma criança tão corajosa. Muita força a toda a família!", "Such a brave child. Strength to the whole family!"] },
  { nome: "Sofia P.", valor: 100, texto: ["Que a Shamila melhore depressa. Partilhei com toda a minha família para ajudar.", "Get well soon, Shamila. I shared this with my whole family to help."] },
  { nome: "Tiago A.", valor: 25, texto: ["Orações pela Shamila e pela família. Que a força e o amor sejam maiores do que a dor. 🙏🙏", "Prayers for Shamila and her family. May strength and love be greater than the pain. 🙏🙏"] },
];
const VALOR_EXTRA = 15; // valor redondo na moeda local; convertido apenas em BRL
// A nova campanha começa com os números de angariação a zero.
const ANGIARIADO = 8350;
const META = 25000;
const PESSOAS_DOARAM = 187;
const PERCENTAGEM = Math.round((ANGIARIADO / META) * 100);
const LINK_DOACAO = LINKS_CAMPANHAS.shamila;
const CHAVES_LEMBRETE = {
  inatividade: "shamila:lembrete-inatividade-visto",
  abandono: "shamila:lembrete-abandono-visto",
} as const;
const CHAVE_SAIDA_CHECKOUT = "shamila:saida-checkout";
const LINK_WHATSAPP = `https://wa.me/?text=${encodeURIComponent(
  `Vê a história da Shamila e ajuda se puderes: ${LINK_DOACAO}`,
)}`;
const LINK_WHATSAPP_EN = `https://wa.me/?text=${encodeURIComponent(
  `See Shamila's story and help if you can: ${LINK_DOACAO}`,
)}`;

const fotos = [
  { imagem: { url: "/media/shamila.webp" }, alt: "A Shamila com um cartaz escrito à mão a pedir ajuda para comprar medicação para a dor.", altEn: "Shamila holding a handwritten sign asking for help to buy pain medication." },
  { imagem: { url: "/media/shamila-mae.webp" }, alt: "A Shamila com a mãe.", altEn: "Shamila with her mother." },
  { imagem: { url: "/media/shamila-sorriso.webp" }, alt: "A Shamila a sorrir, com as mãos juntas.", altEn: "Shamila smiling with her hands together." },
  { imagem: { url: "/media/shamila-hospital.webp" }, alt: "A Shamila na cama do hospital com os seus peluches.", altEn: "Shamila in a hospital bed with her soft toys." },
  { imagem: { url: "/media/shamila-sono.webp" }, alt: "A Shamila a dormir abraçada ao seu coelhinho.", altEn: "Shamila asleep with her toy bunny." },
  { imagem: { url: "/media/shamila-retrato.webp" }, alt: "Retrato da Shamila.", altEn: "A portrait of Shamila." },
  { imagem: { url: "/media/shamila-pernas.webp" }, alt: "Marcas e feridas nas pernas da Shamila.", altEn: "Marks and wounds on Shamila’s legs." },
  { imagem: { url: "/media/shamila-pele.webp" }, alt: "Uma vista de perto das feridas na pele da Shamila.", altEn: "A close-up of the wounds on Shamila’s skin." },
];

function eurMeta(v: number) {
  return `${Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")} €`;
}

function Campanha() {
  const [nome, setNome] = useState("");
  const [valor, setValor] = useState(30);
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
    const tituloPagina = traduzir(en ? "Help ease Shamila's pain" : titulo);
    const descricaoPagina = traduzir(en
      ? "Shamila was born with epidermolysis bullosa. Your donation helps her mother buy pain medication and wound dressings."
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
  const { taxaCentavos, totalCentavos: valorCentavos } = calcularDonativoShamila(valorEscolhido, cobrirTaxas);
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
      ? calcularDonativoShamila(valorSugeridoNaMoedaCampanha(valorDireto, moeda), cobrirTaxas).totalCentavos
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
      window.__lovableEvents?.track?.("project.checkout_started", { page: "donate3", items: 1 });
      const fb = getFbCookies();
      const utms = lerUtms();
      const intent = await fnCartao({
        data: {
          nome: nome.trim().length >= 2 ? nome.trim() : undefined,
          valorCentavos: totalSolicitado,
          campanha: "shamila",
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

  const tile = "relative flex min-h-56 flex-col overflow-hidden rounded-md p-3 text-left text-[var(--sh-on)] transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60";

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
              <p className="shamila-serif text-lg text-[var(--sh-plum)]">{t("Apoio à Shamila", "Support Shamila")}</p>
              <p className="text-[11px] text-muted-foreground">{t("Campanha para a família da Shamila", "Campaign for Shamila's family")}</p>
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
            {t("Ajuda a aliviar", "Help ease")}
            <span className="shamila-serif mt-2 block tracking-[-0.02em] text-[var(--sh-plum)]">{t("a dor da Shamila.", "Shamila's pain.")}</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-foreground/80">
            {t("Uma doença rara de pele torna dolorosa até uma simples troca de pensos. Podes dar o valor de ", "A rare skin disease makes even a simple dressing change painful. Could you give the cost of ")}
            <strong>{t("uma refeição fora", "one meal out")}</strong>{t(" este mês?", " this month?")}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <a href="#doar" className="rounded-md bg-[var(--sh-plum)] px-6 py-3.5 font-bold text-[var(--sh-on)] shadow-md transition hover:opacity-90">
              {t("Doar para ajudar a Shamila", "Donate to help Shamila")}
            </a>
            <span className="text-sm text-muted-foreground">{t("Pagamento seguro, sem saíres da página", "Secure payment, without leaving the page")}</span>
          </div>
          <img src="/media/shamila.webp" width={650} height={816} fetchPriority="high"
            alt={t("Shamila com um cartaz escrito à mão", "Shamila holding a handwritten sign")}
            className="mx-auto mt-6 w-full max-w-sm rounded-2xl" />
        </section>

        <section style={{ contentVisibility: "auto", containIntrinsicSize: "auto 900px" }} className="mx-auto max-w-2xl px-5 pb-12">
          <h2 className="text-4xl font-extrabold tracking-[-0.04em] text-[var(--sh-plum-dark)]">{t("O cartaz ao lado da Shamila", "The sign beside Shamila")}</h2>
          <p className="mt-4 text-lg leading-8">{t("Na primeira fotografia, a Shamila está sentada ao lado de um cartaz escrito à mão a pedir medicação para a dor.", "In the first photo, Shamila is sitting beside a handwritten sign asking for pain medication.")}</p>
          <p className="mt-4 text-lg leading-8">{t("Nasceu com epidermólise bolhosa. As bolhas também podem aparecer dentro da boca. Nesses dias, até sentar-se para comer pode doer.", "She was born with epidermolysis bullosa. Blisters can also appear inside her mouth. On those days, even sitting down to eat can hurt.")}</p>
          <img src="/media/shamila-hospital.webp" width={650} height={659} alt={t("A Shamila na cama do hospital com os seus peluches.", "Shamila in a hospital bed with her soft toys.")} loading="lazy" decoding="async" className="mx-auto mt-6 w-full max-w-sm rounded-2xl" />
        </section>

        <section style={{ contentVisibility: "auto", containIntrinsicSize: "auto 900px" }} className="bg-[var(--sh-lilac)] px-5 py-14">
          <div className="mx-auto max-w-2xl">
            <h2 className="text-center text-4xl font-extrabold leading-tight tracking-[-0.04em] text-[var(--sh-indigo)]">
              {t("Conhece a menina", "Meet the little girl")}<br />{t("que podes ajudar", "you can help")}
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-center leading-7 text-foreground/70">
              {t("O teu donativo pode ajudar a mãe dela a comprar a medicação que lhe alivia a dor.", "Your donation can help her mother buy the medication that eases her pain.")}
            </p>
            <div role="region" aria-roledescription={t("carrossel", "carousel")} aria-label={t("Fotografias da Shamila", "Photos of Shamila")} tabIndex={0} onKeyDown={aoUsarTecladoNaGaleria} className="mt-6">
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
          <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.04em]">{t("Porque é que a Shamila precisa de tratar as feridas todos os dias", "Why Shamila needs her wounds treated every day")}</h2>
          <p className="mt-4 leading-7">{t("A Shamila nasceu com epidermólise bolhosa (EB). Até a manga de uma camisola a roçar na pele pode deixar uma bolha dolorosa. As bolhas já chegaram a cobrir até 80% do corpo dela.", "Shamila was born with epidermolysis bullosa (EB). Even a sleeve rubbing against her skin can leave a painful blister. Blisters have covered up to 80% of her body.")}</p>
          <p className="mt-4 leading-7">{t("Quando a mãe troca um penso, ele pode ficar colado à ferida. Ao tirá-lo, a pele pode voltar a rasgar. O teu donativo pode ajudar a mãe a ter pensos limpos à mão para a próxima troca.", "When her mother changes a dressing, it can stick to the wound. Removing it can tear the skin again. Your donation can help her mother have clean dressings ready for the next change.")}</p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5">
            <figure>
              <img src="/media/shamila-mae.webp" alt={t("A Shamila com a mãe.", "Shamila with her mother.")} width={960} height={960} loading="lazy" decoding="async" className="w-full rounded-2xl" />
              <figcaption className="mt-2 text-sm text-foreground/70">{t("A Shamila com a mãe.", "Shamila with her mother.")}</figcaption>
            </figure>
            <figure>
              <img src="/media/shamila-sono.webp" width={650} height={651} alt={t("A Shamila a dormir com o seu coelhinho.", "Shamila asleep with her toy bunny.")} loading="lazy" decoding="async" className="w-full rounded-2xl" />
              <figcaption className="mt-2 text-sm text-foreground/70">{t("A Shamila a descansar.", "Shamila resting.")}</figcaption>
            </figure>
          </div>
          <blockquote className="mt-8 border-l-4 border-[var(--sh-plum)] pl-4">
            <p className="text-2xl font-semibold leading-snug text-[var(--sh-plum-dark)]">{t("“Dá-lhe conforto nos momentos difíceis, força para enfrentar cada novo dia e os cuidados de que precisa.”", "“Give her comfort in the hard moments, strength to face each new day and the care she needs.”")}</p>
            <footer className="mt-2 text-sm text-foreground/70">{t("A nossa oração pela Shamila", "Our prayer for Shamila")}</footer>
          </blockquote>
        </section>

        <section id="doar" data-checkout className="mx-auto max-w-2xl scroll-mt-20 px-5 pb-12">
          <h2 className="text-4xl font-extrabold leading-tight tracking-[-0.045em] sm:text-5xl">{t("Como o teu donativo pode ajudar a Shamila", "How your donation can help Shamila")}</h2>
          <p className="mt-3 text-foreground/70">
            {t(`Escolhe um donativo, em ${nomeMoeda[moeda]}. `, `Choose a donation in ${nomeMoeda[moeda]}. `)}
            {moeda === "BRL" ? "Pagas com Pix, Link ou cartão em poucos segundos." : t("Pagas com Link ou cartão em poucos segundos.", "Pay with Link or card in seconds.")}
          </p>

          {preparando !== null && !exibido ? (
            <PreparandoPagamento titulo={t("Pagamento seguro", "Secure payment")} valor={formatarCentavosCampanha(preparando, moeda)} />
          ) : doacaoConcluida && cartao ? (
            <PosPagamentoCampanha
              campanhaAtual="shamila"
              moeda={cartao.moeda}
              lang={lang}
              pais={pais}
              valorPagoCentavos={cartao.totalCentavos}
              campanhaLabel={t("a Shamila e a sua família", "Shamila and her family")}
              linkWhatsApp={idiomaTraduzido(lang) ? `https://wa.me/?text=${encodeURIComponent(traduzir(`See Shamila's story and help if you can: ${LINK_DOACAO}`))}` : en ? LINK_WHATSAPP_EN : LINK_WHATSAPP}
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
                    className={`${tile} ${i === opcoes.length - 1 ? "col-span-2 mx-auto w-[calc(50%-0.3rem)]" : ""} ${!usarOutro && valor === o.v ? "ring-2 ring-[var(--sh-plum-dark)] ring-offset-2" : ""}`}
                  >
                    <span aria-hidden="true" className="absolute -right-10 -top-16 size-40 rounded-full bg-[var(--sh-on)]/15" />
                    <span aria-hidden="true" className="absolute -right-6 -top-6 size-16 rounded-full bg-[var(--sh-on)]/10" />
                    <span className="relative flex items-start justify-between border-b border-[var(--sh-on)]/40 pb-2">
                      <span className="text-4xl font-extrabold tracking-tight">{formatar(valorSugeridoNaMoedaCampanha(o.v, moeda)).replace(/[,.]00(?=\D*$)/, "")}</span>
                      <ArrowRight className="mt-2 size-5" aria-hidden="true" />
                    </span>
                    <span className="relative mt-2 font-bold">{traduzir(en ? o.titulo[1] ?? "" : o.titulo[0] ?? "")}</span>
                    <span className="relative text-sm opacity-90">{traduzir(en ? o.sub[1] ?? "" : o.sub[0] ?? "")}</span>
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
                {t("Os donativos são transferidos para a família da Shamila. Pagamento seguro e encriptado pela Stripe, sem saíres desta página.", "Donations are transferred to Shamila's family. Secure payment encrypted by Stripe, without leaving this page.")}
              </p>
            </>
          )}
        </section>

        <section style={{ contentVisibility: "auto", containIntrinsicSize: "auto 900px" }} className="mx-auto max-w-2xl px-5">
          <details className="group border-b border-border pb-3">
            <summary className="flex cursor-pointer list-none items-center justify-between text-xl font-bold text-[var(--sh-plum-dark)]">
              {t("A história completa da Shamila", "Shamila's full story")}
              <ChevronDown className="size-5 transition group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="mt-3 space-y-3 leading-7 text-foreground/80">
              <p>{t("A Shamila nasceu com epidermólise bolhosa, uma doença rara em que a pele é tão frágil que qualquer toque pode causar bolhas e feridas.", "Shamila was born with epidermolysis bullosa, a rare disease in which the skin is so fragile that any touch can cause blisters and wounds.")}</p>
              <p>{t("Todos os dias, a mãe limpa as feridas e troca os pensos com todo o cuidado. A medicação para a dor e os pensos especiais são caros, e a família precisa de ajuda para os manter.", "Every day, her mother cleans the wounds and changes the dressings with great care. Pain medication and special dressings are expensive, and the family needs help to keep them going.")}</p>
              <p>{t("Cada donativo ajuda a dar-lhe dias com menos dor.", "Every donation helps give her days with less pain.")}</p>
            </div>
          </details>
        </section>

        <section style={{ contentVisibility: "auto", containIntrinsicSize: "auto 900px" }} className="mx-auto mt-14 max-w-3xl px-0 sm:px-5">
          <div className="relative overflow-hidden bg-gradient-to-br from-[var(--sh-plum-dark)] to-[var(--sh-plum)] px-8 pb-8 pt-10 text-[var(--sh-on)]">
            <span aria-hidden="true" className="absolute -right-24 -top-10 size-80 rounded-full border-[40px] border-[var(--sh-on)]/10" />
            <img src="/media/shamila-sorriso.webp" width={650} height={688} alt={t("A Shamila a sorrir.", "Shamila smiling.")} loading="lazy" decoding="async" className="relative mb-4 w-24 rounded-2xl border-2 border-white/60 sm:float-right sm:mb-0 sm:ml-5 sm:w-28" />
            <h2 className="relative text-4xl font-extrabold tracking-[-0.045em] sm:text-5xl">{t("Mensagens para a Shamila", "Messages for Shamila")}</h2>
            <p className="relative mt-2 text-sm">{t("Mensagens de apoio à família da Shamila.", "Messages of support for Shamila's family.")}</p>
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
          <div className="border-x border-b border-border bg-card">
            <p className="border-b border-border bg-cause-soft px-8 py-4 text-xl font-bold text-[var(--sh-plum-dark)]">{mensagens.length} {t("mensagens", "messages")}</p>
            <ul>
              {mensagens.map((m) => (
                <li key={m.nome} className="mx-8 flex gap-3 border-b border-border py-5 last:border-0">
                  <MessageSquareText className="mt-0.5 size-5 shrink-0 text-[var(--sh-plum)]" aria-hidden="true" />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <strong>{m.nome}</strong>
                      <span className="text-xs text-muted-foreground">{t("Donativo sugerido", "Suggested donation")} <strong className="text-sm text-[var(--sh-plum)]">{formatar(valorSugeridoNaMoedaCampanha(m.valor, moeda)).replace(/[,.]00(?=\D*$)/, "")}</strong></span>
                    </div>
                    <p className="mt-1">{traduzir(en ? m.texto[1] ?? "" : m.texto[0] ?? "")}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section style={{ contentVisibility: "auto", containIntrinsicSize: "auto 900px" }} className="mx-auto max-w-2xl px-5 py-10">
          <h2 className="border-b border-border pb-3 text-3xl font-extrabold tracking-[-0.04em]">{t("Perguntas frequentes", "Frequently asked questions")}</h2>
          <Accordion type="single" collapsible>
            <AccordionItem value="d">
              <AccordionTrigger className="font-bold hover:no-underline">{t("Para onde vai o meu dinheiro?", "Where does my money go?")}</AccordionTrigger>
              <AccordionContent className="leading-6 text-muted-foreground">{t("O teu donativo destina-se à medicação para a dor, aos pensos e às refeições da Shamila.", "Your donation goes towards Shamila's pain medication, dressings and meals.")}</AccordionContent>
            </AccordionItem>
            <AccordionItem value="s">
              <AccordionTrigger className="font-bold hover:no-underline">{t("É seguro doar?", "Is it safe to donate?")}</AccordionTrigger>
              <AccordionContent className="leading-6 text-muted-foreground">{t("Sim. Os pagamentos são encriptados e processados com segurança pela Stripe, nesta mesma página.", "Yes. Payments are encrypted and securely processed by Stripe on this same page.")}</AccordionContent>
            </AccordionItem>
            <AccordionItem value="q">
              <AccordionTrigger className="font-bold hover:no-underline">{t("Quem fez esta página?", "Who made this page?")}</AccordionTrigger>
              <AccordionContent className="leading-6 text-muted-foreground">{t("Esta página foi criada por apoiantes da família da Shamila para reunir donativos voluntários. O donativo não dá acesso a nenhum produto.", "This page was created by supporters of Shamila's family to collect voluntary donations. A donation does not give access to any product.")}</AccordionContent>
            </AccordionItem>
            <AccordionItem value="p">
              <AccordionTrigger className="font-bold hover:no-underline">{t("Agora não posso doar. Posso ajudar de outra forma?", "I can't donate right now. Can I help another way?")}</AccordionTrigger>
              <AccordionContent className="leading-6 text-muted-foreground">
                {t("Sim. Partilhar esta página ajuda a história da Shamila a chegar a mais pessoas.", "Yes. Sharing this page helps Shamila's story reach more people.")}
                <span className="mt-3 flex gap-2">
                  <a href={idiomaTraduzido(lang) ? `https://wa.me/?text=${encodeURIComponent(traduzir(`See Shamila's story and help if you can: ${LINK_DOACAO}`))}` : en ? LINK_WHATSAPP_EN : LINK_WHATSAPP} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-md border border-input px-3 py-2 text-xs font-bold"><MessageCircle className="size-4" />WhatsApp</a>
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
        campanhaAtual="shamila"
        moeda={moeda}
        criarPagamento={pagarOferta}
      />

      <footer className="px-5 py-8 text-center text-[11px] leading-5 text-muted-foreground">
        {t("Donativos voluntários para a família da Shamila. Pagamentos seguros processados pela Stripe.", "Voluntary donations for Shamila's family. Secure payments processed by Stripe.")}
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
