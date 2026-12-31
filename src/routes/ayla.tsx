import { LINKS_CAMPANHAS } from "@/lib/site-publico";
import { useTraducaoCampanha, useLocalInicial } from "@/hooks/use-idioma-checkout";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, ArrowUpRight, Check, Link2, LockKeyhole, MessageCircle } from "lucide-react";
import { doarCartao } from "@/lib/pagamentos.functions";
import { CartaoForm, usePreviaPagamento, PreparandoPagamento, aquecerPagamento } from "@/components/cartao-form-lazy";
import { PosPagamentoCampanha } from "@/components/pos-pagamento-campanha";
import { UpsellEntradaCampanha } from "@/components/upsell-entrada-campanha";
import { tipoOfertaDaCampanha } from "@/lib/dados-notificacao";
import { podeMostrarUpsell, TEMPO_UPSELL_INATIVIDADE_MS } from "@/lib/gatilhos-upsell";
import { calcularDonativoCampanha, formatarCentavosCampanha, formatarMoedaCampanha, interpretarValorMonetario, valorSugeridoNaMoedaCampanha, type MoedaCampanha } from "@/lib/moedas";
import { dispararPurchase } from "@/lib/purchase-track";
import { getFbCookies, trackPixelUnico } from "@/components/meta-pixel";
import { lerUtms } from "@/lib/utm";
const textos = {
  "support": [
    "Apoio à Ayla",
    "Support Ayla",
    "Apoya a Ayla",
    "Soutenir Ayla",
    "Aiuta Ayla",
    "Hilfe für Ayla"
  ],
  "needs": [
    "Ayla precisa de",
    "Ayla needs",
    "Ayla necesita",
    "Ayla a besoin de",
    "Ayla ha bisogno di",
    "Ayla braucht"
  ],
  "power": [
    "energia sem parar",
    "uninterrupted power",
    "energía sin interrupciones",
    "courant en continu",
    "energia senza interruzioni",
    "rund um die Uhr Strom"
  ],
  "lead": [
    "Minha filha Ayla tem paralisia cerebral grau 5 e depende de aparelhos para continuar vivendo. Dia e noite, tenho medo de que falte energia.",
    "My daughter Ayla has level 5 cerebral palsy and relies on medical equipment to stay alive. Day and night, I worry about losing power.",
    "Mi hija Ayla tiene parálisis cerebral de grado 5 y depende de aparatos para vivir. Día y noche temo que se corte la luz.",
    "Ma fille Ayla a une paralysie cérébrale de niveau 5. Des appareils la maintiennent en vie. Jour et nuit, je crains une coupure de courant.",
    "Mia figlia Ayla ha una paralisi cerebrale di livello 5 e dipende da apparecchiature per vivere. Giorno e notte temo che manchi la corrente.",
    "Meine Tochter Ayla hat eine Zerebralparese der Stufe 5. Sie braucht medizinische Geräte zum Leben. Tag und Nacht fürchte ich einen Stromausfall."
  ],
  "mother": [
    "Mãe da Ayla",
    "Ayla’s mother",
    "Mamá de Ayla",
    "La maman d’Ayla",
    "La mamma di Ayla",
    "Aylas Mutter"
  ],
  "goal": [
    "Meta da campanha",
    "Fundraising goal",
    "Meta de la campaña",
    "Objectif de la collecte",
    "Obiettivo della raccolta",
    "Spendenziel"
  ],
  "outage": [
    "O que acontece se faltar luz?",
    "What if the power goes out?",
    "¿Y si se corta la luz?",
    "Et si le courant est coupé ?",
    "E se manca la corrente?",
    "Was passiert bei einem Stromausfall?"
  ],
  "risk": [
    "A mãe da Ayla relata que uma queda de energia de apenas seis minutos pode levar a uma parada cardíaca. A família precisa de um gerador potente e de cilindros de oxigênio de reserva.",
    "Ayla’s mother says a power outage of just six minutes could cause cardiac arrest. The family needs a powerful generator and spare oxygen cylinders.",
    "Según su madre, un apagón de solo seis minutos podría provocar un paro cardíaco. La familia necesita un generador potente y cilindros de oxígeno de reserva.",
    "Selon sa maman, une coupure de six minutes pourrait provoquer un arrêt cardiaque. La famille a besoin d’un groupe électrogène puissant et de bouteilles d’oxygène de secours.",
    "Secondo la mamma, sei minuti senza corrente potrebbero causare un arresto cardiaco. Servono un generatore potente e bombole di ossigeno di riserva.",
    "Laut ihrer Mutter könnten schon sechs Minuten ohne Strom einen Herzstillstand auslösen. Die Familie braucht einen leistungsstarken Generator und Sauerstoffflaschen als Reserve."
  ],
  "home": [
    "Segurança em casa",
    "Safety at home",
    "Seguridad en casa",
    "La sécurité à la maison",
    "Sicurezza a casa",
    "Sicherheit zu Hause"
  ],
  "padding": [
    "Durante as crises, Ayla pode bater a cabeça nas grades da cama hospitalar. A família improvisou uma proteção com pedaços de espuma e precisa de um acolchoamento adequado.",
    "During severe episodes, Ayla can hit her head on the hospital bed rails. Her family has improvised with pieces of foam and needs proper padding.",
    "Durante las crisis, Ayla puede golpearse la cabeza con las barandillas de la cama. Su familia ha improvisado con espuma y necesita una protección acolchada adecuada.",
    "Pendant les crises, Ayla peut se cogner la tête contre les barrières du lit médicalisé. Sa famille a improvisé avec de la mousse et a besoin de protections rembourrées adaptées.",
    "Durante le crisi, Ayla può battere la testa sulle sponde del letto ospedaliero. La famiglia usa pezzi di gommapiuma e ha bisogno di imbottiture adeguate.",
    "Bei schweren Anfällen kann Ayla mit dem Kopf gegen das Bettgitter stoßen. Die Familie hat Schaumstoffstücke angebracht und braucht geeignete Polster."
  ],
  "costs": [
    "Segundo a família, o exame genético custa €15.000. A meta inclui esse exame, equipamentos, medicamentos, fraldas especiais e os cuidados diários de UTI domiciliar.",
    "The family says the genetic test costs €15,000. The goal includes this test, equipment, medication, special diapers and daily intensive care at home.",
    "Según la familia, la prueba genética cuesta 15.000 €. La meta incluye la prueba, equipos, medicamentos, pañales especiales y cuidados intensivos diarios en casa.",
    "Selon la famille, le test génétique coûte 15 000 €. L’objectif couvre cet examen, le matériel, les médicaments, les couches adaptées et les soins intensifs quotidiens à domicile.",
    "Secondo la famiglia, il test genetico costa 15.000 €. L’obiettivo comprende esame, attrezzature, farmaci, pannolini speciali e terapia intensiva quotidiana a casa.",
    "Laut der Familie kostet der Gentest 15.000 €. Das Spendenziel umfasst die Untersuchung, Geräte, Medikamente, spezielle Windeln und die tägliche Intensivpflege zu Hause."
  ],
  "help": [
    "Como ajudar a Ayla",
    "How to help Ayla",
    "Cómo ayudar a Ayla",
    "Comment aider Ayla",
    "Come aiutare Ayla",
    "So hilfst du Ayla"
  ],
  "care": [
    "Cuidados diários",
    "Daily care",
    "Cuidados diarios",
    "Soins quotidiens",
    "Cure quotidiane",
    "Tägliche Pflege"
  ],
  "diapers": [
    "Garante fraldas especiais e insumos de higiene hospitalar.",
    "Provides special diapers and hospital hygiene supplies.",
    "Garantiza pañales especiales y suministros de higiene hospitalaria.",
    "Assure la fourniture de couches adaptées et de produits d’hygiène hospitalière.",
    "Garantisce pannolini speciali e prodotti per l’igiene ospedaliera.",
    "Sichert die Versorgung mit speziellen Windeln und Hygieneartikeln für die Krankenhauspflege."
  ],
  "oxygenRefill": [
    "Auxilia na recarga e manutenção dos cilindros de oxigênio de suporte.",
    "Helps refill and maintain the oxygen cylinders used for breathing support.",
    "Ayuda a recargar y mantener los cilindros de oxígeno de apoyo respiratorio.",
    "Aide à financer la recharge et l’entretien des bouteilles d’oxygène utilisées pour l’assistance respiratoire.",
    "Aiuta a ricaricare e mantenere le bombole di ossigeno per il supporto respiratorio.",
    "Hilft, die Sauerstoffflaschen für die Atemunterstützung aufzufüllen und zu warten."
  ],
  "refill": [
    "Recarga de oxigênio",
    "Oxygen refills",
    "Recarga de oxígeno",
    "Recharge d’oxygène",
    "Ricarica di ossigeno",
    "Sauerstoff nachfüllen"
  ],
  "meds": [
    "Medicamentos",
    "Medication",
    "Medicamentos",
    "Médicaments",
    "Farmaci",
    "Medikamente"
  ],
  "medicine": [
    "Contribui para medicamentos de uso contínuo e controle das crises.",
    "Helps cover regular medication and manage severe episodes.",
    "Contribuye a financiar la medicación de uso continuo y el control de las crisis.",
    "Aide à financer le traitement médicamenteux au long cours et la prise en charge des crises.",
    "Contribuisce alle spese per i farmaci di uso continuativo e il controllo delle crisi.",
    "Hilft bei der Finanzierung der Dauermedikation und der Behandlung akuter Krisen."
  ],
  "generator": [
    "Gerador e exame",
    "Generator and test",
    "Generador y prueba",
    "Groupe électrogène et test",
    "Generatore e test",
    "Generator und Gentest"
  ],
  "backup": [
    "Ajuda diretamente o fundo para a compra do gerador de energia e o exame genético de €15.000.",
    "Supports the fund for a power generator and the €15,000 genetic test.",
    "Contribuye directamente al fondo para el generador eléctrico y la prueba genética de 15.000 €.",
    "Contribue directement au fonds pour le groupe électrogène et le test génétique de 15 000 €.",
    "Contribuisce direttamente al fondo per il generatore elettrico e il test genetico da 15.000 €.",
    "Unterstützt den Fonds für das Notstromaggregat und den Gentest im Wert von 15.000 €."
  ],
  "quote": [
    "Chegamos ao nosso limite financeiro. Eu só quero conseguir oferecer à minha filha os cuidados e a segurança que ela tanto precisa para sobreviver. Por favor, se você puder doar qualquer valor, ajude a minha Ayla. Sua contribuição faz uma diferença enorme.",
    "We’ve reached our financial limit. I just want to give my daughter the care and safety she needs to survive. Please, if you can donate any amount, help my Ayla. Your contribution makes an enormous difference.",
    "Hemos llegado a nuestro límite económico. Solo quiero darle a mi hija los cuidados y la seguridad que necesita para sobrevivir. Por favor, si puedes donar cualquier cantidad, ayuda a mi Ayla. Tu aporte marca una enorme diferencia.",
    "Nous avons atteint nos limites financières. Je veux simplement offrir à ma fille les soins et la sécurité dont elle a besoin pour survivre. Si vous pouvez donner, même un peu, aidez mon Ayla. Votre soutien fait une immense différence.",
    "Abbiamo raggiunto il nostro limite economico. Voglio solo dare a mia figlia le cure e la sicurezza di cui ha bisogno per sopravvivere. Se puoi donare qualsiasi cifra, aiuta la mia Ayla. Il tuo contributo fa una differenza enorme.",
    "Wir sind finanziell am Limit. Ich möchte meiner Tochter die Pflege und Sicherheit geben, die sie zum Überleben braucht. Wenn du etwas spenden kannst, hilf bitte meiner Ayla. Deine Hilfe macht einen großen Unterschied."
  ],
  "family": [
    "Ayla e sua família",
    "Ayla and her family",
    "Ayla y su familia",
    "Ayla et sa famille",
    "Ayla e la sua famiglia",
    "Ayla und ihre Familie"
  ]
} as const;

const LINK_DOACAO = LINKS_CAMPANHAS.ayla;
const CHAVES_LEMBRETE = {
  inatividade: "ayla:lembrete-inatividade-visto",
  abandono: "ayla:lembrete-abandono-visto",
} as const;
const video = "/media/ayla-en-v2.mp4";
const titulo = "Ayla precisa de energia sem parar";
export const Route = createFileRoute("/ayla")({
  head: () => ({
    links: [{ rel: "canonical", href: LINK_DOACAO }, { rel: "preconnect", href: "https://js.stripe.com" }],
    meta: [
      { title: titulo },
      { name: "description", content: textos.lead[0] },
      { property: "og:title", content: titulo },
      { property: "og:description", content: textos.lead[0] },
      { property: "og:url", content: LINK_DOACAO },
    ],
  }),
  component: Campanha,
});

function Campanha() {
  const moeda = "EUR";
  const { moeda: moedaLocal } = useLocalInicial();
  const { t, traduzir, en, lang, pais } = useTraducaoCampanha(moedaLocal);
  const idioma = ({ "pt-PT": 0, en: 1, es: 2, fr: 3, de: 5, it: 4 } as const)[lang] ?? 0;
  const a = (key: keyof typeof textos) => textos[key][idioma];
  const opcoes = [
    { v: 25, cor: "var(--sh-plum)", titulo: a("care"), descricao: a("diapers") },
    { v: 50, cor: "var(--sh-indigo)", titulo: a("refill"), descricao: a("oxygenRefill") },
    { v: 100, cor: "var(--sh-raspberry)", titulo: a("meds"), descricao: a("medicine") },
    { v: 250, cor: "var(--sh-violet)", titulo: a("generator"), descricao: a("backup") },
  ];

  const linkCompartilhar = "https://wa.me/?text=" + encodeURIComponent(a("support") + " · " + LINK_DOACAO);
  const [valor, setValor] = useState(25);
  const [mensal, setMensal] = useState(true);
  const [cobrirTaxas, setCobrirTaxas] = useState(true);
  const [chave, setChave] = useState<{dados:string; id:string} | null>(null);

  const [nome, setNome] = useState("");
  const [outro, setOutro] = useState("");
  const [usarOutro, setUsarOutro] = useState(false);
  const [preparando, setPreparando] = useState<number | null>(null);
  const carregando = preparando !== null;
  const alertaRef = useRef<HTMLParagraphElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [erroCopia, setErroCopia] = useState(false);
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
  const formatar = (quantia: number) => formatarMoedaCampanha(quantia, moeda);
  const valorPersonalizado = interpretarValorMonetario(outro);
  const valorEscolhido = usarOutro
    ? Number.isFinite(valorPersonalizado) ? Math.max(0, valorPersonalizado) : 0
    : valorSugeridoNaMoedaCampanha(valor, moeda);
  const { totalCentavos: valorCentavos } = calcularDonativoCampanha(valorEscolhido, cobrirTaxas);
  const valorTotal = valorCentavos / 100;
  useEffect(() => {
    if (erro && !carregando) alertaRef.current?.scrollIntoView({ behavior: "instant", block: "center" });
  }, [erro, carregando]);

  useEffect(() => {
    const anterior = document.documentElement.lang;
    document.documentElement.lang = lang;
    document.title = a("needs") + " " + a("power");
    return () => { document.documentElement.lang = anterior; };
  }, [lang]);

  const [lembreteAberto, setLembreteAberto] = useState(false);
  const chaveOfertaRef = useRef<{ dados: string; id: string } | null>(null);
  const lembretesMostradosRef = useRef({ inatividade: false, abandono: false });
  const pagamentoConcluidoRef = useRef(false);
  const checkoutIniciadoRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);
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
    if (cartao || carregando || doacaoConcluida || lembreteAberto) return;
    const player = videoRef.current;
    const mostrar = () => {
      if (document.visibilityState === "visible") mostrarLembrete("inatividade");
    };
    const timer = window.setTimeout(() => {
      if (player && !player.paused && !player.ended) player.addEventListener("ended", mostrar, { once: true });
      else mostrar();
    }, TEMPO_UPSELL_INATIVIDADE_MS);
    return () => {
      window.clearTimeout(timer);
      player?.removeEventListener("ended", mostrar);
    };
  }, [cartao, carregando, doacaoConcluida, lembreteAberto, mostrarLembrete]);

  async function pagarOferta(valorCentavos: number, campanha: string, ofertaPara?: string) {
    const dados = JSON.stringify([campanha, ofertaPara, valorCentavos, moeda]);
    if (chaveOfertaRef.current?.dados !== dados) chaveOfertaRef.current = { dados, id: crypto.randomUUID() };
    try {
      trackPixelUnico("InitiateCheckout", "ayla:" + chaveOfertaRef.current.id, {
        currency: moeda, value: valorCentavos / 100, content_type: "product", content_ids: ["ayla"], content_name: "Ayla",
      });
    } catch { /* O rastreamento não deve bloquear o checkout. */ }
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
    if (!intent.clientSecret || intent.moeda !== moeda || intent.totalCentavos !== valorCentavos) throw new Error("Não foi possível iniciar o pagamento.");
    chaveOfertaRef.current = null;
    return {
      clientSecret: intent.clientSecret,
      publishableKey: intent.publishableKey,
      pedidoId: intent.pedidoId,
      totalCentavos: intent.totalCentavos,
      moeda: intent.moeda,
    };
  }

  async function doar(valorDireto?: number) {
    const centavos = valorDireto !== undefined
      ? calcularDonativoCampanha(valorSugeridoNaMoedaCampanha(valorDireto, moeda), cobrirTaxas).totalCentavos
      : valorCentavos;
    setErro(null);
    if (valorDireto === undefined && ((usarOutro && !Number.isFinite(valorPersonalizado)) || valorCentavos < 100)) {
      setErro(t(`Escolhe um valor válido de, pelo menos, ${formatar(1)}.`, `Please choose a valid amount of at least ${formatar(1)}.`));
      return;
    }
    if (centavos > 1000000) {
      setErro(t(`O valor máximo por donativo é ${formatar(10000)}.`, `The maximum donation is ${formatar(10000)}.`));
      return;
    }
    if (carregando) return;

    const assinatura = JSON.stringify([centavos, mensal, nome.trim()]);
    const id = chave?.dados === assinatura ? chave.id : crypto.randomUUID();
    setChave({ dados: assinatura, id });
    const totalSolicitado = centavos;
    checkoutIniciadoRef.current = true;
    setLembreteAberto(false);
    setPreparando(totalSolicitado);
    try {
      trackPixelUnico("InitiateCheckout", `ayla:${id}`, {
        currency: moeda,
        value: totalSolicitado / 100,
        content_type: "product",
        content_ids: ["ayla"],
        content_name: "Ayla",
      });
    } catch {
      // Uma falha no Pixel não deve interromper o pagamento.
    }
    aquecerPagamento();
    try {
      window.__lovableEvents?.track?.("project.checkout_started", { page: "ayla", items: 1 });
      const fb = getFbCookies();
      const utms = lerUtms();
      const intent = await fnCartao({
        data: {
          nome: nome.trim().length >= 2 ? nome.trim() : undefined,
          valorCentavos: totalSolicitado,
          campanha: "ayla",
          mensal,
          chaveIdempotencia: id,
          moedaFallback: moeda,
          ...utms,
          ...fb,
        },
      });
      if (intent.clientSecret && intent.moeda === moeda && intent.totalCentavos === centavos) {
        setCartao({
          clientSecret: intent.clientSecret,
          publishableKey: intent.publishableKey,
          pedidoId: intent.pedidoId,
          totalCentavos: intent.totalCentavos,
          moeda: intent.moeda,
          mensal,
        });
        setChave(null);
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
    <div className="shamila-page min-h-screen">
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-[74px] max-w-3xl items-center justify-between gap-4 px-4">
          <div className="mx-auto flex items-center gap-2.5">
            <Borboleta />
            <div className="leading-tight">

              <p className="shamila-serif text-lg text-[var(--sh-plum)]">{a("support")}</p>
            </div>
          </div>
          <a href="#doar" className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[var(--sh-plum)] px-3.5 py-2 text-sm font-bold text-[var(--sh-on)] transition hover:opacity-90">
            {t("Doar", "Donate")} <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-2xl px-5 pb-10 pt-12 text-center">
          <svg viewBox="0 0 186 44" aria-hidden="true" className="mx-auto mb-5 w-40 text-[var(--sh-plum)]" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 23h42l6-10 7 22 7-12h12M110 23h12l7-15 7 24 6-9h42" opacity=".55"/>
            <path d="M93 39C87 33 73 24 73 14 73 3 87 1 93 11 99 1 113 3 113 14 113 24 99 33 93 39Z" fill="currentColor"/>
          </svg>
          <h1 className="text-balance text-5xl font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-7xl">

            {a("needs")} <span className="shamila-serif mt-2 block tracking-[-0.02em] text-[var(--sh-plum)]">{a("power")}</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-foreground/80">“{a("lead")}”</p>
          <p className="mt-2 text-sm font-bold text-[var(--sh-plum)]">— {a("mother")}</p>
          <video ref={videoRef}
            className="mx-auto mt-6 aspect-[9/16] h-auto w-full max-w-[min(394px,39.375dvh)] rounded-2xl"
            width={720}
            height={1280}
            controls
            playsInline
            preload="none"
            poster="/media/ayla-en-v2.jpg"
            src={video}
            lang="en"
            aria-label="Ayla — video in English"
          />
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <a href="#doar" className="rounded-md bg-[var(--sh-plum)] px-6 py-3.5 font-bold text-[var(--sh-on)] shadow-md transition hover:opacity-90">
              {t("Doar com carinho", "Donate with love")}
            </a>
            <span className="text-sm text-muted-foreground">{t("Pagamento seguro, sem saíres da página", "Secure payment, without leaving the page")}</span>
          </div>

        </section>
        <section className="bg-[var(--sh-lilac)] px-5 py-9">
          <div className="mx-auto max-w-2xl">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--sh-plum-dark)] to-[var(--sh-plum)] p-7 text-[var(--sh-on)]">
              <span aria-hidden="true" className="absolute -right-16 -top-16 size-64 rounded-full border-[38px] border-white/10" />
              <p className="relative text-sm font-semibold">{a("goal")}</p>
              <p className="relative mt-2 text-5xl font-extrabold tracking-tight">{new Intl.NumberFormat(lang === "pt-PT" ? "pt-BR" : lang, {style:"currency", currency:"EUR", maximumFractionDigits:0}).format(23500)}</p>
              <p className="relative mt-4 leading-7">{a("costs")}</p>
            </div>
            <h2 className="mt-9 text-3xl font-extrabold tracking-tight text-[var(--sh-indigo)]">{a("outage")}</h2>
            <p className="mt-3 leading-7">{a("risk")}</p>
            <h2 className="mt-7 text-3xl font-extrabold tracking-tight text-[var(--sh-indigo)]">{a("home")}</h2>
            <p className="mt-3 leading-7">{a("padding")}</p>
          </div>
        </section>
        <section id="doar" data-checkout className="mx-auto max-w-2xl scroll-mt-20 px-5 py-10">
          <h2 className="text-4xl font-extrabold tracking-tight">{a("help")}</h2>
          <p className="mt-3 text-sm">{t("Pagamento processado em", "Payment processed in")} EUR</p>
          {preparando !== null && !exibido ? (
            <PreparandoPagamento titulo={t("Pagamento seguro", "Secure payment")} valor={formatarCentavosCampanha(preparando, moeda)} />
          ) : doacaoConcluida && cartao ? (

            <PosPagamentoCampanha campanhaAtual="ayla" moeda={moeda} lang={lang} pais={pais} campanhaLabel={a("family")} criarPagamento={pagarOferta} valorPagoCentavos={cartao.totalCentavos}
              linkWhatsApp={linkCompartilhar} onVoltar={() => { setDoacaoConcluida(false); setCartao(null); }} />
          ) : exibido ? (
            <div data-etapa className="mt-6 rounded-md border border-border bg-card p-5">
              <div className="mb-5 rounded-md bg-cause-soft px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1 rounded px-3 py-2 text-sm font-bold bg-[var(--sh-plum)] text-[var(--sh-on)]"
                  >
                    {exibido.mensal && <span aria-hidden="true">↻</span>}
                    {exibido.mensal ? t("Mensal", "Monthly") : t("Uma vez", "One time")}
                  </span>
                  <strong>{formatarCentavosCampanha(exibido.totalCentavos, exibido.moeda)}</strong>
                </div>
                {exibido.mensal && <p className="mt-2 font-medium">{t("O mesmo valor será cobrado automaticamente todos os meses.", "The same amount will be charged automatically every month.")}</p>}
                <p className="mt-1 text-right text-xs text-muted-foreground">{t("Pagamento processado em", "Payment processed in")} {exibido.moeda}.</p>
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
                  permitirPix={false}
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
                  {t(`Adicionar 8% para cobrir a taxa`, `Add 8% to cover the fee`)}
                </label>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {opcoes.map((o, i) => (
                  <button
                    key={o.v}
                    type="button"
                    disabled={carregando}
                    onClick={() => { setUsarOutro(false); setValor(o.v); void doar(o.v); }}
                    style={{ background: o.cor }}
                    className={`${tile} ${opcoes.length % 2 === 1 && i === opcoes.length - 1 ? "col-span-2 mx-auto w-[calc(50%-0.3rem)]" : ""} ${!usarOutro && valor === o.v ? "ring-2 ring-[var(--sh-plum-dark)] ring-offset-2" : ""}`}
                  >
                    <span aria-hidden="true" className="absolute -right-10 -top-16 size-40 rounded-full bg-[var(--sh-on)]/15" />
                    <span aria-hidden="true" className="absolute -right-6 -top-6 size-16 rounded-full bg-[var(--sh-on)]/10" />
                    <span className="relative flex items-start justify-between border-b border-[var(--sh-on)]/40 pb-2">
                      <span className="text-[clamp(1.25rem,6vw,2.25rem)] font-extrabold tracking-tight">{formatar(valorSugeridoNaMoedaCampanha(o.v, moeda)).replace(/[,.]00(?=\D*$)/, "")}</span>
                      <ArrowRight className="mt-2 size-5" aria-hidden="true" />
                    </span>
                    <span className="relative mt-2 font-bold">{o.titulo}</span>
                    <span className="relative mt-1 text-sm leading-5 text-pretty">{o.descricao}</span>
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
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">€</span>
                      <input inputMode="decimal" autoFocus value={outro} onChange={(e) => setOutro(e.target.value)} placeholder={lang === "en" ? "0.00" : "0,00"} aria-label={t("Valor personalizado", "Custom amount")} className="w-full rounded-md border border-input bg-card py-3 pl-12 pr-3" />
                    </span>
                    <button type="button" onClick={() => void doar()} disabled={carregando} className="rounded-md bg-[var(--sh-plum)] px-4 font-bold text-[var(--sh-on)] disabled:opacity-60">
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

        <section className="mx-auto max-w-2xl px-5 pb-10">
          <blockquote className="border-l-4 border-[var(--sh-plum)] pl-5">
            <p className="shamila-serif text-2xl leading-snug text-[var(--sh-plum-dark)]">“{a("quote")}”</p>
            <footer className="mt-3 text-sm">— {a("mother")}</footer>
          </blockquote>
          <div className="mt-7 flex flex-wrap gap-4">
            <a href={linkCompartilhar} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-bold"><MessageCircle className="size-4" />WhatsApp</a>
                  <button type="button" onClick={copiarLink} className="inline-flex items-center gap-1.5 rounded-md border border-input px-3 py-2 text-xs font-bold">{copiado ? <Check className="size-4" /> : <Link2 className="size-4" />}{copiado ? t("Ligação copiada", "Link copied") : t("Copiar ligação", "Copy link")}</button>
          </div>
                {erroCopia ? <span className="mt-2 block text-xs text-destructive">{t("Não foi possível copiar a ligação.", "We couldn't copy the link.")}</span> : null}

        </section>
      </main>
      <UpsellEntradaCampanha open={lembreteAberto} onOpenChange={setLembreteAberto}
        campanhaAtual="ayla" moeda={moeda} criarPagamento={pagarOferta} />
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
