import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Activity,
  Check,
  Heart,
  Home,
  Link2,
  LockKeyhole,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { doarCartao } from "@/lib/pagamentos.functions";
import { CartaoForm } from "@/components/cartao-form";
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

const titulo = "Campanha solidária — Faz a tua doação";
const descricao =
  "Apoia esta campanha solidária com um donativo voluntário em euros, num pagamento seguro sem saíres desta página.";

export const Route = createFileRoute("/donate2")({
  head: () => ({
    meta: [
      { title: titulo },
      { name: "description", content: descricao },
      { property: "og:title", content: titulo },
      { property: "og:description", content: descricao },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Campanha,
});

const valoresEuros = [15, 25, 50, 100];
const TAXA_CARTAO = 4.99;
// A nova campanha começa com os números de angariação a zero.
const ANGIARIADO = 0;
const META = 2200;
const PESSOAS_DOARAM = 0;
const FALTA = META - ANGIARIADO;
const PERCENTAGEM = Math.round((ANGIARIADO / META) * 100);
const LINK_DOACAO = "https://www.21diascomdeus.life/donate2";
const CHAVES_LEMBRETE = {
  inatividade: "campanha:lembrete-inatividade-visto",
  abandono: "campanha:lembrete-abandono-visto",
} as const;
const CHAVE_SAIDA_CHECKOUT = "campanha:saida-checkout";
const LINK_WHATSAPP = `https://wa.me/?text=${encodeURIComponent(
  `Ajuda esta campanha solidária, se puderes: ${LINK_DOACAO}`,
)}`;

function eur(v: number) {
  return v.toLocaleString("pt-PT", { style: "currency", currency: "EUR" });
}

function eurMeta(v: number) {
  return `${Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")} €`;
}

function Campanha() {
  const [nome, setNome] = useState("");
  const [valor, setValor] = useState(25);
  const [outro, setOutro] = useState("");
  const [usarOutro, setUsarOutro] = useState(false);
  const [cobrirTaxas, setCobrirTaxas] = useState(true);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [erroCopia, setErroCopia] = useState(false);
  const [lembreteAberto, setLembreteAberto] = useState(false);
  const navigate = useNavigate();
  const fnCartao = useServerFn(doarCartao);
  const [cartao, setCartao] = useState<{
    clientSecret: string;
    publishableKey: string;
    pedidoId: string;
    totalCentavos: number;
  } | null>(null);
  const cartaoRef = useRef<HTMLElement>(null);
  const lembretesMostradosRef = useRef({ inatividade: false, abandono: false });
  const pagamentoConcluidoRef = useRef(false);

  const mostrarLembrete = useCallback((tipo: keyof typeof CHAVES_LEMBRETE) => {
    if (lembretesMostradosRef.current[tipo] || pagamentoConcluidoRef.current) return;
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
        // A saída e o regresso à aba continuam cobertos sem armazenamento.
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
    if (cartao) {
      cartaoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [cartao]);

  const valorEscolhido = usarOutro ? Math.max(0, Number(outro.replace(",", ".")) || 0) : valor;
  const valorTotal = valorEscolhido + (cobrirTaxas ? TAXA_CARTAO : 0);
  const valorCentavos = Math.round(valorTotal * 100);

  async function doar() {
    setErro(null);
    if (valorEscolhido < 1) {
      setErro("Escolhe o valor do teu donativo.");
      return;
    }
    setCarregando(true);
    const fb = getFbCookies();
    trackPixelUnico("InitiateCheckout", `21-dias-com-deus:campanha:${valorTotal.toFixed(2)}`, {
      currency: "EUR",
      value: Number(valorTotal.toFixed(2)),
      content_type: "product",
      content_ids: ["21-dias-com-deus"],
      content_name: "21 Dias com Deus",
    });
    const utms = lerUtms();
    try {
      const intent = await fnCartao({
        data: {
          nome: nome.trim().length >= 2 ? nome.trim() : undefined,
          valorCentavos,
          campanha: "campanha",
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
              <p className="truncate text-sm font-extrabold">Campanha solidária</p>
              <p className="truncate text-[11px] text-muted-foreground">Um gesto de cada vez</p>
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
          <section className="px-1 pb-7 pt-6 text-center">
            <Heart className="mx-auto mb-5 size-10 fill-cause text-cause" aria-hidden="true" />
            <h1 className="text-balance text-3xl font-extrabold leading-[1.12] tracking-tight">
              A tua ajuda pode fazer a diferença.
            </h1>
            <p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-muted-foreground">
              Escolhe um valor e faz o teu donativo voluntário com segurança.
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

            {cartao ? (
              <div className="mt-6 border-t border-border pt-5">
                <div className="mb-5 flex items-center justify-between rounded-xl bg-cause-soft px-4 py-3 text-sm">
                  <span className="font-semibold">O teu donativo</span>
                  <strong>{eur(cartao.totalCentavos / 100)}</strong>
                </div>
                <h3 className="mb-4 text-lg font-extrabold">Pagamento com Link</h3>
                <CartaoForm
                  clientSecret={cartao.clientSecret}
                  publishableKey={cartao.publishableKey}
                  pedidoId={cartao.pedidoId}
                  totalCentavos={cartao.totalCentavos}
                  lang="pt-PT"
                  variant="cause"
                  somenteLink
                  valorFormatado={eur(cartao.totalCentavos / 100)}
                  onPago={(pedidoId) => {
                    pagamentoConcluidoRef.current = true;
                    void navigate({ to: "/obrigado", search: { pedido: pedidoId } });
                  }}
                  onVoltar={() => {
                    setCartao(null);
                    mostrarLembrete("abandono");
                  }}
                />
              </div>
            ) : (
              <div className="mt-6">
                <p className="mb-2.5 text-left text-xs font-extrabold">Escolhe um valor</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {valoresEuros.map((v) => (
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
                      {eur(v)}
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
                    Valor em euros
                    <span className="relative mt-1.5 block">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">€</span>
                      <input
                        inputMode="decimal"
                        autoFocus
                        value={outro}
                        onChange={(e) => setOutro(e.target.value)}
                        placeholder="0,00"
                        aria-label="Valor personalizado do donativo em euros"
                        className="w-full rounded-xl border border-input bg-card py-3 pl-8 pr-4"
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
                    <strong>Adicionar {eur(TAXA_CARTAO)} para cobrir as taxas do cartão</strong>
                    <span className="block text-muted-foreground">Assim todo o teu donativo chega a esta campanha.</span>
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
                  Cada gesto de generosidade conta.
                </p>
                <button
                  type="button"
                  onClick={doar}
                  disabled={carregando}
                  className="animate-chamada-doacao mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-cause py-4 text-base font-extrabold text-cause-foreground shadow-[var(--shadow-cause)] transition hover:scale-[1.01] hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Heart className="size-5 fill-current" aria-hidden="true" />
                  {carregando ? "A processar..." : `Continuar com Link · ${eur(valorTotal)}`}
                </button>
                <p className="mt-3 flex items-start justify-center gap-1.5 text-center text-[11px] leading-5 text-muted-foreground">
                  <LockKeyhole className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  Pagamento seguro com Link, em euros (EUR), processado pela Stripe sem saíres desta página.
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
                  <h3 className="text-sm font-extrabold">Paga com Link</h3>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">O pagamento é encriptado e processado pela Stripe nesta página.</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-cause-info text-xs font-extrabold">3</span>
                <div>
                  <h3 className="text-sm font-extrabold">Partilha a ligação</h3>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">Uma mensagem pode ajudar esta campanha a chegar a mais pessoas.</p>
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
                  O teu donativo destina-se exclusivamente a apoiar esta campanha solidária.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="security">
                <AccordionTrigger className="font-bold hover:no-underline">É seguro doar?</AccordionTrigger>
                <AccordionContent className="leading-6 text-muted-foreground">
                  Sim. Os pagamentos são encriptados e processados com segurança pela Stripe, sem te enviarmos para outra página de pagamento.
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
                  Sim. Partilhar esta página com amigos e familiares é outra forma importante de ajudar esta campanha a chegar a mais pessoas.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </section>
        </div>

        <section className="bg-cause-info px-5 py-12 text-center">
          <Heart className="mx-auto size-7 fill-cause text-cause" aria-hidden="true" />
          <h2 className="mx-auto mt-4 max-w-sm text-3xl font-extrabold leading-tight">
            A tua bondade pode fazer a diferença hoje.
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
              Qualquer valor ajuda esta campanha.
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
          Donativos voluntários para esta campanha solidária
        </div>
        <p className="mx-auto mt-2 max-w-sm text-[11px] leading-5 text-muted-foreground">
          Pagamentos seguros, processados pela Stripe em euros. Este donativo é independente de qualquer compra de produtos.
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
