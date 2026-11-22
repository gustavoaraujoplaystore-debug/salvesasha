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
import { detectarMoedaCampanha, doarCartao } from "@/lib/pagamentos.functions";
import { CartaoForm } from "@/components/cartao-form";
import { DoacaoAgradecimento } from "@/components/doacao-agradecimento";
import { eurosNaMoedaCampanha, formatarCentavosCampanha, formatarMoedaCampanha, interpretarValorMonetario, type MoedaCampanha } from "@/lib/moedas";
import { dispararPurchase } from "@/lib/purchase-track";
import { getFbCookies, trackPixelUnico } from "@/components/meta-pixel";
import { lerUtms } from "@/lib/utm";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import yuriiSmile from "@/assets/yurii-smile.webp.asset.json";
import yuriiRedShirt from "@/assets/yurii-red-shirt.jpg.asset.json";
import yuriiBlackShirt from "@/assets/yurii-black-shirt.jpg.asset.json";
import yuriiWheelchair from "@/assets/yurii-wheelchair.jpg.asset.json";
import yuriiColorfulShirt from "@/assets/yurii-colorful-shirt.jpg.asset.json";
import yuriiBluePajamas from "@/assets/yurii-blue-pajamas.jpg.asset.json";
import yuriiHospital from "@/assets/yurii-hospital.jpg.asset.json";
import yuriiGreenShirt from "@/assets/yurii-green-shirt.jpg.asset.json";
import yuriiResting from "@/assets/yurii-resting.jpg.asset.json";

export const Route = createFileRoute("/donate")({
  head: () => ({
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

const valoresUsd = [15, 25, 50, 100];
const VALOR_EXTRA = 15; // oferta pós-compra para medicamentos, em euros
const TAXA_CARTAO = 4.99;
// Números da campanha, atualizados à mão à medida que a meta avança.
const ANGIARIADO = 1131;
const META = 2200;
const PESSOAS_DOARAM = 21;
const FALTA = META - ANGIARIADO;
const PERCENTAGEM = Math.round((ANGIARIADO / META) * 100);
const LINK_DOACAO = "https://www.21diascomdeus.life/donate";
const CHAVES_LEMBRETE = {
  inatividade: "scarlett:lembrete-inatividade-visto",
  abandono: "scarlett:lembrete-abandono-visto",
} as const;
const CHAVE_SAIDA_CHECKOUT = "scarlett:saida-checkout";
const LINK_WHATSAPP = `https://wa.me/?text=${encodeURIComponent(
  `Vê a história da Scarlett e ajuda se puderes: ${LINK_DOACAO}`,
)}`;

const fotos = [
  { imagem: yuriiSmile, alt: "A Scarlett a sorrir para a câmara" },
  { imagem: yuriiRedShirt, alt: "A Scarlett a sorrir com uma camisola vermelha entre os brinquedos" },
  { imagem: yuriiBlackShirt, alt: "A Scarlett sentada junto a uma mesa com uma camisola preta" },
  { imagem: yuriiWheelchair, alt: "A Scarlett a sorrir na sua cadeira adaptada azul" },
  { imagem: yuriiColorfulShirt, alt: "A Scarlett sentada num sofá com uma camisola colorida" },
  { imagem: yuriiBluePajamas, alt: "A Scarlett a sorrir com um pijama azul" },
  { imagem: yuriiHospital, alt: "A Scarlett a receber cuidados no hospital" },
  { imagem: yuriiGreenShirt, alt: "A Scarlett a sorrir em casa com uma camisola verde" },
  { imagem: yuriiResting, alt: "A Scarlett a descansar ao colo de um cuidador" },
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
  const [mensal, setMensal] = useState(false);
  const [extraUsado, setExtraUsado] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [fotoAtual, setFotoAtual] = useState(0);
  const [fundoAnterior, setFundoAnterior] = useState(0);
  const fotoAtualRef = useRef(0);
  const [copiado, setCopiado] = useState(false);
  const [erroCopia, setErroCopia] = useState(false);
  const [lembreteAberto, setLembreteAberto] = useState(false);
  const [moeda, setMoeda] = useState<MoedaCampanha>("EUR");
  const [moedaPronta, setMoedaPronta] = useState(false);
  const [doacaoConcluida, setDoacaoConcluida] = useState(false);
  const fnMoeda = useServerFn(detectarMoedaCampanha);
  const fnCartao = useServerFn(doarCartao);
  const [cartao, setCartao] = useState<{
    clientSecret: string;
    publishableKey: string;
    pedidoId: string;
    totalCentavos: number;
    moeda: MoedaCampanha;
  } | null>(null);
  const cartaoRef = useRef<HTMLElement>(null);
  const chaveDoacaoRef = useRef<string | null>(null);
  const chaveExtraRef = useRef<string | null>(null);
  const lembretesMostradosRef = useRef({ inatividade: false, abandono: false });
  const pagamentoConcluidoRef = useRef(false);
  const [galeriaRef, galeriaApi] = useEmblaCarousel({
    align: "start",
    containScroll: "trimSnaps",
    duration: 22,
    dragFree: false,
  });

  useEffect(() => {
    let ativo = true;
    const idiomas = navigator.languages?.length ? navigator.languages : [navigator.language];
    const fallback: MoedaCampanha = idiomas.some((idioma) => idioma.toLowerCase().startsWith("pt-br")) ? "BRL" : "EUR";
    fnMoeda({ data: { fallback } })
      .then((resultado) => {
        if (ativo) setMoeda(resultado.moeda);
      })
      .catch(() => {
        if (ativo) setMoeda(fallback);
      })
      .finally(() => {
        if (ativo) setMoedaPronta(true);
      });
    return () => {
      ativo = false;
    };
  }, [fnMoeda]);

  const mostrarLembrete = useCallback((tipo: keyof typeof CHAVES_LEMBRETE) => {
    if (lembretesMostradosRef.current[tipo] || pagamentoConcluidoRef.current) return;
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
    document.documentElement.lang = "pt-PT";
    return () => {
      document.documentElement.lang = idiomaAnterior;
    };
  }, []);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(CHAVE_SAIDA_CHECKOUT)) {
        window.sessionStorage.removeItem(CHAVE_SAIDA_CHECKOUT);
        mostrarLembrete("abandono");
      }
    } catch {
      // Não impede a página de abrir se o armazenamento estiver indisponível.
    }

    const temporizador = window.setTimeout(() => {
      if (!cartao) mostrarLembrete("inatividade");
    }, 6000);

    const marcarSaidaDoCheckout = () => {
      if (!cartao || pagamentoConcluidoRef.current) return;
      try {
        window.sessionStorage.setItem(CHAVE_SAIDA_CHECKOUT, "1");
      } catch {
        // A saída com o rato e o regresso à aba continuam cobertos sem armazenamento.
      }
    };

    const aoMudarVisibilidade = () => {
      if (document.visibilityState === "hidden") {
        marcarSaidaDoCheckout();
        return;
      }
      if (!cartao) return;
      try {
        if (window.sessionStorage.getItem(CHAVE_SAIDA_CHECKOUT)) {
          window.sessionStorage.removeItem(CHAVE_SAIDA_CHECKOUT);
          mostrarLembrete("abandono");
        }
      } catch {
        mostrarLembrete("abandono");
      }
    };

    const aoSairComRato = (evento: MouseEvent) => {
      if (cartao && evento.clientY <= 0) mostrarLembrete("abandono");
    };

    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    document.documentElement.addEventListener("mouseleave", aoSairComRato);
    window.addEventListener("pagehide", marcarSaidaDoCheckout);
    return () => {
      window.clearTimeout(temporizador);
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
      document.documentElement.removeEventListener("mouseleave", aoSairComRato);
      window.removeEventListener("pagehide", marcarSaidaDoCheckout);
    };
  }, [cartao, mostrarLembrete]);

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

  useEffect(() => {
    if (cartao) {
      cartaoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [cartao]);

  const formatar = (quantia: number) => formatarMoedaCampanha(quantia, moeda);
  const valorPersonalizado = interpretarValorMonetario(outro);
  const valorEscolhido = usarOutro
    ? Number.isFinite(valorPersonalizado) ? Math.max(0, valorPersonalizado) : 0
    : eurosNaMoedaCampanha(valor, moeda);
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

  async function doar(extra = false) {
    setErro(null);
    if (extra) {
      setExtraUsado(true);
      setDoacaoConcluida(false);
    }
    if (!extra && ((usarOutro && !Number.isFinite(valorPersonalizado)) || valorCentavos < 100)) {
      setErro("Escolhe um valor válido de, pelo menos, 1,00 € ou R$ 1,00.");
      return;
    }
    if (!extra && valorCentavos > 1000000) {
      setErro("O valor máximo por donativo é 10.000,00 € ou R$ 10.000,00.");
      return;
    }
    const chaveRef = extra ? chaveExtraRef : chaveDoacaoRef;
    if (!chaveRef.current) chaveRef.current = crypto.randomUUID();
    setCarregando(true);
    window.__lovableEvents?.track?.("project.checkout_started", { page: "donate", items: 1 });
    const fb = getFbCookies();
    const utms = lerUtms();
    try {
      const dados = {
        nome: nome.trim().length >= 2 ? nome.trim() : undefined,
        valorCentavos: extra ? Math.round(eurosNaMoedaCampanha(VALOR_EXTRA, moeda) * 100) : valorCentavos,
        campanha: "nepal",
        mensal: extra ? false : mensal,
        ...(chaveRef.current ? { chaveIdempotencia: chaveRef.current } : {}),
        moedaFallback: moeda,
        ...utms,
        ...fb,
      };
      const intent = await fnCartao({ data: dados });
      if (intent.clientSecret) {
        setMoeda(intent.moeda);
        trackPixelUnico("InitiateCheckout", `21-dias-com-deus:${intent.pedidoId}`, {
          currency: intent.moeda,
          value: Number((intent.totalCentavos / 100).toFixed(2)),
          content_type: "product",
          content_ids: ["21-dias-com-deus"],
          content_name: "21 Dias com Deus",
        });
        setCartao({
          clientSecret: intent.clientSecret,
          publishableKey: intent.publishableKey,
          pedidoId: intent.pedidoId,
          totalCentavos: intent.totalCentavos,
          moeda: intent.moeda,
        });
        chaveRef.current = null;
      } else {
        setErro("Não foi possível iniciar o pagamento. Tenta novamente.");
      }
    } catch (e) {
      setErro((e as Error)?.message ?? "Ocorreu um erro ao iniciar o donativo.");
    } finally {
      setCarregando(false);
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

  return (
    <div className="donation-page min-h-screen bg-card text-foreground">
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-lg items-center justify-between gap-4 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Heart className="size-5 shrink-0 fill-cause text-cause" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold">Apoio à Scarlett</p>
              <p className="truncate text-[11px] text-muted-foreground">Campanha de Yuliia Shmatlai</p>
            </div>
          </div>
          <a
            href="#donation-card"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-cause px-4 py-2 text-sm font-extrabold text-cause-foreground shadow-sm transition hover:opacity-90"
          >
            <Heart className="size-4 fill-current" aria-hidden="true" />
            Doar
          </a>
        </div>
      </header>

      <main>
        <div className="mx-auto max-w-md px-4 pb-12 pt-5">
          <section aria-label="Fotografias da Scarlett">
            <div
              role="region"
              aria-roledescription="carrossel"
              aria-label="Fotografias da Scarlett. Arrasta para os lados ou usa as setas do teclado para trocar."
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
                      aria-roledescription="fotografia"
                      aria-label={`${indice + 1} de ${fotos.length}`}
                      aria-hidden={fotoAtual !== indice}
                      className="relative aspect-[0.95] min-w-0 flex-[0_0_100%] overflow-hidden"
                    >
                      <img
                        src={foto.imagem.url}
                        alt={foto.alt}
                        draggable={false}
                        decoding="async"
                        loading={indice < 2 ? "eager" : "lazy"}
                        className="absolute inset-0 h-full w-full object-contain"
                      />
                    </div>
                  ))}
                </div>
              </div>
              <p aria-live="polite" className="sr-only">
                Fotografia {fotoAtual + 1} de {fotos.length}: {fotoSelecionada.alt}
              </p>
              <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center gap-1.5">
                {fotos.map((foto, indice) => (
                  <button
                    key={foto.imagem.url}
                    type="button"
                    aria-label={`Mostrar fotografia ${indice + 1}`}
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
              Arrasta a fotografia para o lado para veres mais
            </p>
            <div className="mt-2 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {fotos.map((foto, indice) => (
                <button
                  key={foto.imagem.url}
                  type="button"
                  aria-label={`Abrir fotografia ${indice + 1}`}
                  aria-pressed={fotoAtual === indice}
                  onClick={() => escolherFoto(indice)}
                  className={`aspect-square w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                    fotoAtual === indice ? "border-cause" : "border-transparent opacity-75"
                  }`}
                >
                  <img src={foto.imagem.url} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </section>

          <section className="px-1 pb-7 pt-6 text-center">
            <h1 className="text-balance text-3xl font-extrabold leading-[1.12] tracking-tight">
              Para a Scarlett de 5 aninhos, sorrir pode doer. E ela sorri na mesma.
            </h1>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5" aria-hidden="true" />
              Ucrânia
            </p>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
              As cicatrizes dela não crescem com ela. A primeira operação é gratuita. A recuperação, não.
            </p>
          </section>

          <section
            id="donation-card"
            ref={cartaoRef}
            aria-label="Progresso da campanha e donativo"
            className="scroll-mt-20 rounded-2xl border border-cause/25 bg-card p-5 shadow-[var(--shadow-cause)] ring-4 ring-cause/5"
          >
            <div aria-label="Progresso da campanha">
              <p className="text-3xl font-extrabold leading-none tracking-tight">
                {eurMeta(ANGIARIADO)}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                angariados de uma meta de {eurMeta(META)}
              </p>
              <div
                role="progressbar"
                aria-valuenow={PERCENTAGEM}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Meta de ${eurMeta(META)}`}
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
                  <span className="text-muted-foreground">pessoas já doaram</span>
                </span>
                <span aria-hidden="true" className="h-3.5 w-px bg-border" />
                <span>
                  <strong className="font-extrabold">{eurMeta(FALTA)}</strong>{" "}
                  <span className="text-muted-foreground">ainda em falta</span>
                </span>
              </p>
            </div>

            {doacaoConcluida && cartao ? (
              <DoacaoAgradecimento
                valorExtraFormatado={extraUsado ? undefined : formatar(eurosNaMoedaCampanha(VALOR_EXTRA, moeda))}
                onExtra={() => void doar(true)}
                campanha="a Scarlett"
                valorFormatado={formatarCentavosCampanha(cartao.totalCentavos, cartao.moeda)}
                linkWhatsApp={LINK_WHATSAPP}
                onVoltar={() => {
                  setDoacaoConcluida(false);
                  setCartao(null);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            ) : cartao ? (
              <div className="mt-6 border-t border-border pt-5">
                <div className="mb-5 rounded-xl bg-cause-soft px-4 py-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">O teu donativo</span>
                    <strong>{formatarCentavosCampanha(cartao.totalCentavos, cartao.moeda)}</strong>
                  </div>
                  <p className="mt-1 text-right text-xs text-muted-foreground">
                    Pagamento processado em {cartao.moeda === "BRL" ? "reais" : "euros"}.
                  </p>
                </div>
                <h3 className="mb-4 text-lg font-extrabold">Pagamento seguro</h3>
                <CartaoForm
                  clientSecret={cartao.clientSecret}
                  publishableKey={cartao.publishableKey}
                  pedidoId={cartao.pedidoId}
                  totalCentavos={cartao.totalCentavos}
                  lang="pt-PT"
                  variant="cause"
                  somenteLink
                  valorFormatado={formatarCentavosCampanha(cartao.totalCentavos, cartao.moeda)}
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
              <div className="mt-6">
                <div role="group" aria-label="Frequência do donativo" className="mb-4 grid grid-cols-2 gap-1 rounded-full border border-input bg-card p-1 text-sm font-extrabold">
                  {[false, true].map((m) => (
                    <button
                      key={String(m)}
                      type="button"
                      aria-pressed={mensal === m}
                      onClick={() => setMensal(m)}
                      className={`rounded-full py-2.5 transition ${mensal === m ? "bg-cause text-cause-foreground" : "text-muted-foreground hover:text-foreground"}`}
                    >
                      {m ? "Mensal" : "Uma vez"}
                    </button>
                  ))}
                </div>
                <p className="mb-2.5 text-left text-xs font-extrabold">Escolhe um valor</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {valoresUsd.map((v) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={!usarOutro && valor === v}
                      onClick={() => {
                        setUsarOutro(false);
                        setValor(v);
                        setErro(null);
                      }}
                      className={`rounded-xl border px-3 py-3.5 text-base font-extrabold transition ${
                        !usarOutro && valor === v
                          ? "border-cause bg-cause-soft ring-1 ring-cause"
                          : "border-input bg-card hover:border-cause/50"
                      }`}
                    >
                      {formatar(eurosNaMoedaCampanha(v, moeda))}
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
                  Outro valor
                </button>
                {usarOutro ? (
                  <label className="mt-3 block text-left text-xs font-bold">
                    Valor em {moeda === "BRL" ? "reais" : "euros"}
                    <span className="relative mt-1.5 block">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">{moeda === "BRL" ? "R$" : "€"}</span>
                      <input
                        inputMode="decimal"
                        autoFocus
                        value={outro}
                        onChange={(e) => setOutro(e.target.value)}
                        placeholder="0,00"
                        aria-label={`Valor personalizado do donativo em ${moeda === "BRL" ? "reais" : "euros"}`}
                        className={`w-full rounded-xl border border-input bg-card py-3 pr-4 ${moeda === "BRL" ? "pl-12" : "pl-8"}`}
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
                    <strong>Adicionar {formatar(eurosNaMoedaCampanha(TAXA_CARTAO, moeda))} para cobrir as taxas do cartão</strong>
                    <span className="block text-muted-foreground">Assim todo o teu donativo chega à Scarlett.</span>
                  </span>
                </label>

                <label className="mt-5 block text-left text-xs font-extrabold">
                  Nome (opcional)
                  <input
                    className="mt-1.5 w-full rounded-xl border border-input bg-card px-4 py-3 text-sm font-normal"
                    autoComplete="name"
                    autoCapitalize="words"
                    enterKeyHint="next"
                    placeholder="O teu nome"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                  />
                </label>

                {erro ? (
                  <p role="alert" className="mt-4 rounded-lg bg-cause-soft p-3 text-sm text-destructive">
                    {erro}
                  </p>
                ) : null}

                <p className="mt-5 text-center text-xs font-bold text-cause">
                  O teu donativo aproxima a Scarlett da recuperação.
                </p>
                <button
                  type="button"
                  onClick={() => void doar()}
                  disabled={carregando || !moedaPronta}
                  className="animate-chamada-doacao mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-cause py-4 text-base font-extrabold text-cause-foreground shadow-[var(--shadow-cause)] transition hover:scale-[1.01] hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Heart className="size-5 fill-current" aria-hidden="true" />
                  {!moedaPronta ? "A preparar..." : carregando ? "A processar..." : `Continuar · ${formatar(valorTotal)}${mensal ? "/mês" : ""}`}
                </button>
                <p className="mt-3 flex items-start justify-center gap-1.5 text-center text-[11px] leading-5 text-muted-foreground">
                  <LockKeyhole className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {moeda === "BRL"
                    ? "Pagamento seguro com Link ou cartão em reais (1 € = R$ 6,00), sem saíres desta página."
                    : "Pagamento seguro com Link ou cartão em euros, sem saíres desta página."}
                </p>
              </div>
            )}

            <div className="mt-5 border-t border-border pt-5 text-center">
              <p className="text-xs font-bold">Não podes doar agora? Partilhar também ajuda.</p>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <a
                  href={LINK_WHATSAPP}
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
                  {copiado ? "Ligação copiada" : "Copiar ligação"}
                </button>
              </div>
              {erroCopia ? (
                <p className="mt-2 text-xs text-destructive">Não foi possível copiar a ligação. Copia-a diretamente no navegador.</p>
              ) : null}
            </div>
          </section>

          <section className="py-10 text-center">
            <p className="text-sm leading-7 text-muted-foreground">
              A Scarlett está a crescer. As cicatrizes, não. A pele do rosto, da cabeça e do pescoço
              repuxa, às vezes até rasga. Sorrir, abrir a boca, simplesmente ser criança: tudo isso pode doer.
            </p>
            <div className="mt-7 grid grid-cols-3 border-y border-border py-5">
              <div className="px-1">
                <p className="text-lg font-extrabold">5 anos</p>
                <p className="mt-1 text-[11px] leading-4 text-muted-foreground">é a idade da Scarlett</p>
              </div>
              <div className="border-x border-border px-1">
                <p className="text-lg font-extrabold">Anos</p>
                <p className="mt-1 text-[11px] leading-4 text-muted-foreground">de cuidados reconstrutivos ainda pela frente</p>
              </div>
              <div className="px-1">
                <p className="text-lg font-extrabold">18 meses</p>
                <p className="mt-1 text-[11px] leading-4 text-muted-foreground">até ao primeiro dia de escola</p>
              </div>
            </div>
          </section>

          <section className="text-center">
            <h2 className="text-xl font-extrabold">Sem pai nem mãe ao lado da cama</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              A Scarlett vive numa instituição de acolhimento na Ucrânia. Os pais perderam o poder
              parental. Por isso, não há ninguém que organize o tratamento dela, nem que o pague.
            </p>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              Yuliia Shmatlai falou com o diretor da instituição, conheceu o plano de tratamento
              e lançou esta campanha.
            </p>
          </section>

          <img
            src={yuriiRedShirt.url}
            alt="A Scarlett a sorrir com uma camisola vermelha entre os brinquedos"
            className="mt-7 aspect-[0.95] w-full rounded-2xl object-cover object-top shadow-sm"
            loading="lazy"
          />

          <section className="py-10 text-center">
            <h2 className="text-xl font-extrabold">A primeira operação é gratuita. A recuperação, não.</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              Um cirurgião reconstrutivo dos Estados Unidos ofereceu-se para fazer gratuitamente,
              na Ucrânia, o primeiro tratamento a laser das cicatrizes.
            </p>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              Mas um tratamento não chega. Depois vêm a reabilitação, o tratamento das feridas,
              a terapia das cicatrizes e novas operações à medida que ela cresce. Essa parte ainda tem de ser paga.
            </p>
            <div className="mt-7 rounded-2xl bg-cause-info p-5 text-sm font-semibold leading-6">
              Cada donativo, de qualquer valor, ajuda a fazer avançar a recuperação da Scarlett.
            </div>
          </section>

          <section>
            <h2 className="text-center text-xl font-extrabold">Para onde vai o teu donativo</h2>
            <ul className="mt-5 space-y-4 text-sm leading-6">
              <li className="flex items-start gap-3">
                <Heart className="mt-1 size-4 shrink-0 fill-cause text-cause" aria-hidden="true" />
                <span>Reabilitação depois das operações</span>
              </li>
              <li className="flex items-start gap-3">
                <Heart className="mt-1 size-4 shrink-0 fill-cause text-cause" aria-hidden="true" />
                <span>Medicamentos e tratamento das feridas</span>
              </li>
              <li className="flex items-start gap-3">
                <Heart className="mt-1 size-4 shrink-0 fill-cause text-cause" aria-hidden="true" />
                <span>Terapia das cicatrizes e pressoterapia</span>
              </li>
              <li className="flex items-start gap-3">
                <Heart className="mt-1 size-4 shrink-0 fill-cause text-cause" aria-hidden="true" />
                <span>Novos tratamentos a laser e operações reconstrutivas</span>
              </li>
            </ul>
          </section>

          <img
            src={yuriiHospital.url}
            alt="A Scarlett a receber cuidados no hospital"
            className="mt-7 aspect-[0.95] w-full rounded-2xl object-cover object-top shadow-sm"
            loading="lazy"
          />

          <section className="py-10 text-center">
            <h2 className="text-xl font-extrabold">A meta: o primeiro dia de escola</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              Daqui a cerca de ano e meio, a Scarlett entra para o 1.º ano. A esperança é que entre
              na sala de aula com menos dor e mais confiança.
            </p>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              A Yuliia promete partilhar atualizações sobre a evolução dela e, sempre que possível,
              documentação do tratamento.
            </p>
          </section>

          <img
            src={yuriiGreenShirt.url}
            alt="A Scarlett a sorrir em casa com uma camisola verde"
            className="aspect-[1.2] w-full rounded-2xl object-cover shadow-sm"
            loading="lazy"
          />

          <section className="py-10">
            <h2 className="text-center text-xl font-extrabold">Ajudar leva um minuto</h2>
            <ol className="mt-5 space-y-5">
              <li className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-cause-info text-xs font-extrabold">1</span>
                <div>
                  <h3 className="text-sm font-extrabold">Escolhe um valor</h3>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">Escolhe um dos valores acima ou escreve o teu.</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-cause-info text-xs font-extrabold">2</span>
                <div>
                  <h3 className="text-sm font-extrabold">Paga com cartão</h3>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">O pagamento é encriptado e processado pela Stripe nesta página.</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-cause-info text-xs font-extrabold">3</span>
                <div>
                  <h3 className="text-sm font-extrabold">Partilha a ligação</h3>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">Uma mensagem num grupo chega a pessoas que, de outra forma, nunca conheceriam a Scarlett.</p>
                </div>
              </li>
            </ol>
          </section>

          <section>
            <h2 className="border-b border-border pb-3 text-left text-xl font-extrabold">Perguntas frequentes</h2>
            <Accordion type="single" collapsible>
              <AccordionItem value="destination">
                <AccordionTrigger className="font-bold hover:no-underline">Para onde vai o meu dinheiro?</AccordionTrigger>
                <AccordionContent className="leading-6 text-muted-foreground">
                  O teu donativo destina-se a apoiar a reabilitação da Scarlett, o tratamento das feridas, a terapia das cicatrizes e futuras operações reconstrutivas.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="security">
                <AccordionTrigger className="font-bold hover:no-underline">É seguro doar?</AccordionTrigger>
                <AccordionContent className="leading-6 text-muted-foreground">
                  Sim. Os pagamentos por cartão são encriptados e processados com segurança pela Stripe, sem te enviarmos para outra página de pagamento.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="purchase">
                <AccordionTrigger className="font-bold hover:no-underline">Isto é uma compra?</AccordionTrigger>
                <AccordionContent className="leading-6 text-muted-foreground">
                  Não. Este é um donativo voluntário e não dá acesso a nenhum produto digital.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="sharing">
                <AccordionTrigger className="font-bold hover:no-underline">Agora não posso doar. Posso ajudar de outra forma?</AccordionTrigger>
                <AccordionContent className="leading-6 text-muted-foreground">
                  Sim. Partilhar esta página com amigos e familiares é outra forma importante de ajudar a história da Scarlett a chegar a mais pessoas.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </section>
        </div>

        <section className="bg-cause-info px-5 py-12 text-center">
          <Heart className="mx-auto size-7 fill-cause text-cause" aria-hidden="true" />
          <h2 className="mx-auto mt-4 max-w-sm text-3xl font-extrabold leading-tight">
            A tua bondade pode ajudar a Scarlett hoje.
          </h2>
          <a
            href="#donation-card"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-cause px-7 py-3.5 font-extrabold text-cause-foreground shadow-md transition hover:opacity-90"
          >
            <Heart className="size-5 fill-current" aria-hidden="true" />
            Doar com carinho
          </a>
        </section>
      </main>

      <Dialog open={lembreteAberto} onOpenChange={setLembreteAberto}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-sm gap-0 rounded-3xl border-0 bg-card px-6 pb-5 pt-8 text-center shadow-2xl">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-cause-soft">
            <Heart className="size-6 fill-cause text-cause" aria-hidden="true" />
          </div>
          <DialogTitle className="mt-4 text-xl font-extrabold tracking-tight">
            Espera um momento...
          </DialogTitle>
          <DialogDescription className="mt-2 text-sm leading-6">
            <span className="block">Não podes dar muito? Não faz mal.</span>
            <strong className="mt-1 block font-semibold text-foreground">
              Qualquer valor ajuda a mudar a vida da Scarlett.
            </strong>
          </DialogDescription>
          <DialogClose asChild>
            <a
              href="#donation-card"
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-cause px-5 py-3.5 text-sm font-extrabold text-cause-foreground shadow-md transition hover:opacity-90"
            >
              <Heart className="size-4 fill-current" aria-hidden="true" />
              Doa o que puderes
            </a>
          </DialogClose>
          <DialogClose className="mx-auto mt-4 text-xs text-muted-foreground underline underline-offset-4 transition hover:text-foreground">
            Não, obrigado
          </DialogClose>
        </DialogContent>
      </Dialog>

      <footer className="px-5 py-8 text-center">
        <div className="mx-auto flex max-w-md items-center justify-center gap-2 text-xs font-bold">
          <ShieldCheck className="size-4 text-cause" aria-hidden="true" />
          Donativos voluntários para a recuperação da Scarlett
        </div>
        <p className="mx-auto mt-2 max-w-sm text-[11px] leading-5 text-muted-foreground">
          Pagamentos seguros por cartão, processados pela Stripe em euros. Este donativo é independente de qualquer compra de produtos.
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
