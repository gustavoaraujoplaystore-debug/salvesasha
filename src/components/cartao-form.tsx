import { idiomaTraduzido, type IdiomaCampanha, type PaisCampanha } from "@/lib/pais-campanha";
import { traduzirCampanha, usaTextoIngles } from "@/lib/traducao-campanhas";
import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { loadStripe, type PaymentIntentResult } from "@stripe/stripe-js";
import {
  Elements,
  ExpressCheckoutElement,
  LinkAuthenticationElement,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { brl } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { registarEmailPagamento, sincronizarPedidoStripe } from "@/lib/pagamentos.functions";
import { emailParaRecibo, estadoEmailPagamento } from "@/lib/email-pagamento";

type Props = {
  clientSecret: string;
  moedaAntecipada?: string;
  mensalAntecipado?: boolean;
  publishableKey: string;
  pedidoId: string;
  totalCentavos: number;
  email?: string;
  pais?: PaisCampanha;
  lang?: "pt" | IdiomaCampanha;
  valorFormatado?: string;
  confirmarMensal?: boolean;
  variant?: "default" | "cause";
  pagamentoRapidoDestacado?: boolean;
  somenteLink?: boolean;
  mostrarCarteiras?: boolean;
  permitirPix?: boolean;
  onPago: (pedidoId: string) => void;
  onVoltar: () => void;
};

export function CartaoForm(props: Props) {
  // Mudanças de moeda, valor, conta ou modalidade invalidam os campos provisórios.
  const [fallback, setFallback] = useState(false);
  const key = [props.publishableKey, props.moedaAntecipada, props.totalCentavos, props.mensalAntecipado, fallback].join(":");
  if (fallback && !props.clientSecret) return <div role="status" aria-busy="true" className="h-64 animate-pulse rounded-xl bg-muted" />;
  return <SessaoStripe key={key} {...props} aoFalhar={() => setFallback(true)} />;
}

function SessaoStripe(props: Props & { aoFalhar: () => void }) {
  const [antecipado] = useState(() => !props.clientSecret && !!props.moedaAntecipada);
  const parametros = antecipado
    ? {
        mode: props.mensalAntecipado ? ("subscription" as const) : ("payment" as const),
        currency: props.moedaAntecipada!.toLowerCase(),
        amount: props.totalCentavos,
        paymentMethodTypes: props.permitirPix ? ["card", "pix"] : ["card"],
        ...(!props.variant && !props.mensalAntecipado ? { setupFutureUsage: "off_session" as const } : {}),
      }
    : { clientSecret: props.clientSecret };
  const stripePromise = useMemo(
    () =>
      loadStripe(props.publishableKey, {
        locale: idiomaTraduzido(props.lang)
          ? props.lang
          : props.lang === "en"
            ? "en"
            : props.lang === "pt-PT"
              ? "pt"
              : "pt-BR",
      }),
    [props.publishableKey, props.lang],
  );
  const causa = props.variant === "cause";

  return (
    <Elements
      stripe={stripePromise}
      options={{
        ...parametros,
        appearance: {
          theme: "flat",
          variables: {
            colorPrimary: causa ? "#e71d63" : "#1b2c54",
            colorBackground: "#ffffff",
            colorText: "#1f2530",
            colorDanger: "#b3261e",
            fontFamily: causa
              ? "Nunito Sans, ui-sans-serif, system-ui"
              : "Karla, ui-sans-serif, system-ui",
            borderRadius: "10px",
            spacingUnit: "4px",
          },
          rules: {
            ".Input": { border: "1px solid #e2ddd2", boxShadow: "none", padding: "12px" },
            ".Input:focus": causa
              ? { border: "1px solid #e71d63", boxShadow: "0 0 0 3px rgba(231,29,99,.15)" }
              : { border: "1px solid #c9a227", boxShadow: "0 0 0 3px rgba(201,162,39,.15)" },
            ".Label": { fontWeight: "600", color: "#4a5160" },
          },
        },
      }}
    >
      <FormularioInterno {...props} antecipado={antecipado} />
    </Elements>
  );
}

function FormularioInterno({
  clientSecret, antecipado, aoFalhar,
  totalCentavos,
  email,
  pedidoId,
  onPago,
  onVoltar,
  lang,
  pais,
  valorFormatado,
  confirmarMensal = false,
  variant,
  pagamentoRapidoDestacado = false,
  somenteLink = false,
  mostrarCarteiras = false,
  permitirPix = false,
}: Props & { antecipado: boolean; aoFalhar: () => void }) {
  const pendente = !clientSecret || !pedidoId;
  const en = usaTextoIngles(lang);
  const traduzir = (texto: string) => traduzirCampanha(lang, texto);
  const ptPT = lang === "pt-PT";
  const valor = valorFormatado ?? brl(totalCentavos / 100);
  const stripe = useStripe();
  const elements = useElements();
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pronto, setPronto] = useState(false);
  const [montagem] = useState(() => performance.now());
  useEffect(() => {
    if (pendente) return;
    try {
      const inicio = performance.getEntriesByName("checkout:inicio", "mark").at(-1);
      if (!inicio || inicio.startTime > montagem) return;
      if (!performance.getEntriesByName("checkout:preparacao").some(m => m.startTime === inicio.startTime)) {
        performance.measure("checkout:preparacao", { start: inicio.startTime });
      }
      if (pronto) {
        performance.measure("checkout:total", { start: inicio.startTime });
        performance.clearMarks("checkout:inicio");
      }
    } catch { /* Medição opcional. */ }
  }, [pendente, pronto, montagem]);
  const [temCarteira, setTemCarteira] = useState(false);
  const [temApplePay, setTemApplePay] = useState(false);
  const areaCarteiras = useRef<HTMLDivElement>(null);
  const pedidoRolado = useRef<string | null>(null);
  const [temLinkExpresso, setTemLinkExpresso] = useState(false);
  const [metodo, setMetodo] = useState<"link" | "cartao">("link");
  const [emailLink, setEmailLink] = useState(email ?? "");
  const [processando, setProcessando] = useState(false);
  // O campo de e-mail do Link exige preenchimento; sem e-mail, sai do formulário antes de confirmar.
  const [semEmail, setSemEmail] = useState(false);

  useEffect(() => {
    setErro(null);
    setProcessando(false);
  }, [pedidoId]);

  useEffect(() => {
    if (!processando) return;
    let ativo = true;
    const verificar = async () => {
      try {
        const resultado = await sincronizarPedidoStripe({ data: { pedidoId } });
        if (ativo && resultado.status === "paid") onPago(pedidoId);
      } catch {
        // Uma nova verificação acontece enquanto o pagamento estiver em processamento.
      }
    };
    void verificar();
    const intervalo = window.setInterval(() => void verificar(), 4000);
    return () => {
      ativo = false;
      window.clearInterval(intervalo);
    };
  }, [processando, pedidoId, onPago]);

  useEffect(() => {
    if (!pedidoId || !confirmarMensal || !pronto || !temApplePay || pedidoRolado.current === pedidoId) return;
    const quadro = requestAnimationFrame(() => {
      const area = areaCarteiras.current;
      if (!area || !area.offsetHeight) return;
      pedidoRolado.current = pedidoId;
      area.scrollIntoView({ block: "center", behavior: "instant" });
    });
    return () => cancelAnimationFrame(quadro);
  }, [confirmarMensal, pronto, temApplePay, pedidoId]);

  function atualizarCarteiras(disponiveis: { link: boolean; applePay?: boolean } | undefined) {
    setTemApplePay(Boolean(disponiveis?.applePay));
    setTemCarteira(Boolean(disponiveis && Object.values(disponiveis).some(Boolean)));
    setTemLinkExpresso(Boolean(disponiveis?.link));
  }

  async function finalizar() {
    if (!stripe || !elements || pendente || carregando || processando) return;
    setErro(null);
    setCarregando(true);
    const pagina = window.location.pathname.replace(/^\//, "") || "home";
    window.__lovableEvents?.track?.("project.payment_attempted", { page: pagina });
    const emailConfirmacao = emailParaRecibo(emailLink);
    // Sem e-mail válido para entregar à Stripe, o formulário deixa de o exigir antes de confirmar.
    const campoEmailVisivel =
      metodo === "link" && !semEmail && !(pagamentoRapidoDestacado && temLinkExpresso);
    if (
      !emailConfirmacao &&
      !semEmail &&
      (estadoEmailPagamento(emailLink) === "vazio" || !campoEmailVisivel)
    ) {
      flushSync(() => setSemEmail(true));
      await new Promise((resolver) => window.setTimeout(resolver, 0));
    }
    if (emailConfirmacao) {
      try {
        await registarEmailPagamento({ data: { pedidoId, email: emailConfirmacao } });
      } catch {
        // O recibo ainda é solicitado na confirmação, mesmo se a sincronização do e-mail falhar.
      }
    }
    let resultado: PaymentIntentResult;
    try {
      if (antecipado) {
        const validacao = await elements.submit();
        if (validacao.error) {
          setErro(validacao.error.message || traduzir(en ? "Check your details." : "Verifique os dados."));
          setSemEmail(false);
          setCarregando(false);
          return;
        }
      }
      resultado = await stripe.confirmPayment({
        clientSecret,
        elements,
        redirect: "if_required",
        confirmParams: {
          ...(emailConfirmacao
            ? {
                receipt_email: emailConfirmacao,
                payment_method_data: { billing_details: { email: emailConfirmacao } },
              }
            : {}),
          return_url: `${window.location.origin}/obrigado?pedido=${pedidoId}`,
        },
      });
    } catch {
      // Uma falha inesperada da Stripe não pode deixar o botão preso em «a processar».
      window.__lovableEvents?.track?.("project.payment_failed", {
        page: pagina,
        reason: "confirm_exception",
      });
      setErro(
        traduzir(
          en ? "We couldn't complete the payment." : "Não foi possível concluir o pagamento.",
        ),
      );
      setSemEmail(false);
      setCarregando(false);
      return;
    }
    const { error, paymentIntent } = resultado;
    if (error) {
      window.__lovableEvents?.track?.("project.payment_failed", {
        page: pagina,
        reason: error.code ?? error.type ?? "unknown",
      });
      setErro(
        error.message ??
          traduzir(
            en ? "We couldn't complete the payment." : "Não foi possível concluir o pagamento.",
          ),
      );
      setSemEmail(false);
      setCarregando(false);
      return;
    }
    if (paymentIntent?.status === "succeeded") {
      window.__lovableEvents?.track?.("project.payment_succeeded", { page: pagina });
      onPago(pedidoId);
      return;
    }
    if (paymentIntent?.status === "processing") {
      window.__lovableEvents?.track?.("project.payment_processing", { page: pagina });
      setProcessando(true);
      setCarregando(false);
      return;
    }
    window.__lovableEvents?.track?.("project.payment_failed", {
      page: pagina,
      reason: paymentIntent?.status ?? "not_confirmed",
    });
    setErro(
      traduzir(
        en
          ? "Payment not confirmed. Please try again."
          : ptPT
            ? "Pagamento não confirmado. Tenta novamente."
            : "Pagamento não confirmado. Tente novamente.",
      ),
    );
    setSemEmail(false);
    setCarregando(false);
  }

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    await finalizar();
  }

  const carteiras =
    !somenteLink || mostrarCarteiras ? (
      <div ref={areaCarteiras} inert={pendente} className={temCarteira ? "space-y-3" : "hidden"}>
        <ExpressCheckoutElement
          options={{
            buttonTheme: { applePay: "black", googlePay: "black" },
            buttonType: { applePay: "buy", googlePay: "buy" },
            buttonHeight: 50,
            paymentMethods: {
              applePay: "auto",
              googlePay: somenteLink && !mostrarCarteiras ? "never" : "auto",
              link: !somenteLink && pagamentoRapidoDestacado ? "auto" : "never",
            },
            paymentMethodOrder: somenteLink
              ? ["applePay", "googlePay"]
              : pagamentoRapidoDestacado
                ? ["applePay", "googlePay", "link"]
                : ["applePay", "googlePay"],
            layout:
              somenteLink || pagamentoRapidoDestacado
                ? { maxColumns: 1, maxRows: 3, overflow: "auto" }
                : { maxColumns: 2, maxRows: 2 },
          }}
          onReady={({ availablePaymentMethods }) => atualizarCarteiras(availablePaymentMethods)}
          onAvailablePaymentMethodsChange={({ paymentMethods }) => {
            setTemApplePay(Boolean(paymentMethods?.applePay?.available));
            setTemCarteira(
              Boolean(
                paymentMethods && Object.values(paymentMethods).some((metodo) => metodo?.available),
              ),
            );
            setTemLinkExpresso(Boolean(paymentMethods?.link?.available));
          }}
          onConfirm={() => void finalizar()}
        />

        {!confirmarMensal && (
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            {somenteLink
              ? permitirPix
                ? traduzir(
                    en
                      ? "or pay with Link or Pix"
                      : ptPT
                        ? "ou paga com Link ou Pix"
                        : "ou pague com Link ou Pix",
                  )
                : traduzir(
                    en ? "or pay with Link" : ptPT ? "ou paga com Link" : "ou pague com Link",
                  )
              : traduzir(
                  en ? "or pay with card" : ptPT ? "ou paga com cartão" : "ou pague com cartão",
                )}
            <span className="h-px flex-1 bg-border" />
          </div>
        )}
      </div>
    ) : null;

  return (
    <form data-checkout data-etapa onSubmit={confirmar} className="space-y-4">
      {!confirmarMensal && carteiras}

      <div
        className={
          somenteLink || (pagamentoRapidoDestacado && temLinkExpresso) ? "hidden" : undefined
        }
      >
        <p
          className={
            pagamentoRapidoDestacado ? "sr-only" : "mb-2.5 text-center text-sm font-semibold"
          }
        >
          {traduzir(
            en
              ? "How would you like to pay?"
              : ptPT
                ? "Como queres pagar?"
                : "Como você quer pagar?",
          )}
        </p>
        <div
          role="group"
          aria-label={traduzir(
            en ? "Payment method" : ptPT ? "Método de pagamento" : "Forma de pagamento",
          )}
          className={pagamentoRapidoDestacado ? "grid gap-2.5" : "grid grid-cols-2 gap-2.5"}
        >
          <button
            type="button"
            aria-pressed={metodo === "link"}
            onClick={() => setMetodo("link")}
            className={`rounded-xl border px-3 py-3 text-left transition ${
              pagamentoRapidoDestacado
                ? "border-link-payment bg-link-payment text-link-payment-foreground hover:opacity-90"
                : metodo === "link"
                  ? variant === "cause"
                    ? "border-cause bg-cause-soft ring-1 ring-cause"
                    : "border-primary bg-accent ring-1 ring-primary"
                  : "border-input bg-background hover:border-primary/40"
            }`}
          >
            <span
              className={`block text-base font-extrabold ${pagamentoRapidoDestacado ? "text-center" : ""}`}
            >
              {pagamentoRapidoDestacado
                ? traduzir(en ? "Pay with Link" : "Pagar com Link")
                : "Stripe Link"}
            </span>
            {!pagamentoRapidoDestacado ? (
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {traduzir(en ? "Fast checkout" : ptPT ? "Pagamento rápido" : "Pagamento rápido")}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            aria-pressed={metodo === "cartao"}
            onClick={() => setMetodo("cartao")}
            className={`rounded-xl border px-3 py-3 text-left transition ${
              metodo === "cartao"
                ? variant === "cause"
                  ? "border-cause bg-cause-soft ring-1 ring-cause"
                  : "border-primary bg-accent ring-1 ring-primary"
                : "border-input bg-background hover:border-primary/40"
            }`}
          >
            <span className="block text-base font-extrabold">
              {traduzir(en ? "Card" : ptPT ? "Cartão" : "Cartão")}
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              {traduzir(
                en ? "Enter card details" : ptPT ? "Introduzir os dados" : "Informar os dados",
              )}
            </span>
          </button>
        </div>
      </div>

      {metodo === "link" && !semEmail && !(pagamentoRapidoDestacado && temLinkExpresso) ? (
        <div className="rounded-xl border border-border bg-muted/30 p-3">
          <p className="mb-3 text-xs leading-5 text-muted-foreground">
            {traduzir(
              en
                ? "Optional email: to get your receipt and use your saved Link details."
                : ptPT
                  ? "E-mail opcional: para receberes o recibo e usares os dados guardados no Link."
                  : "E-mail opcional: para receber o recibo e usar os dados salvos no Link.",
            )}
          </p>
          <div aria-label={traduzir(en ? "Link email" : "E-mail do Link")}>
            <LinkAuthenticationElement
              options={{ defaultValues: { email: email ?? "" } }}
              onChange={(evento) => setEmailLink(evento.value.email)}
            />
          </div>
        </div>
      ) : null}

      {(!pronto || pendente) && !erro && (
        <div role="status" className="flex items-center gap-2 py-3 text-sm text-muted-foreground">
          <span
            aria-hidden="true"
            className="size-4 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin"
          />
          {traduzir(en ? "Getting ready..." : "A preparar...")}
        </div>
      )}
      <PaymentElement
        onLoadError={({ error }) =>
          antecipado ? aoFalhar() : setErro(
            error.message ||
              traduzir(
                en ? "We couldn't complete the payment." : "Não foi possível concluir o pagamento.",
              ),
          )
        }
        onReady={() => {
          setPronto(true);
          if (pronto) return;
          try {
            performance.measure("checkout:stripe-elements", { start: montagem });
          } catch {
            // A medição é opcional nos navegadores sem User Timing Level 3.
          }
        }}
        options={{
          layout: { type: "tabs", defaultCollapsed: false },
          fields: { billingDetails: { email: semEmail ? "auto" : "never" } },
          wallets: { link: "auto" },
          defaultValues: {
            billingDetails: {
              ...(email ? { email } : {}),
              address: {
                country:
                  pais ??
                  (lang === "es"
                    ? "ES"
                    : lang === "fr"
                      ? "FR"
                      : lang === "de"
                        ? "DE"
                        : lang === "it"
                          ? "IT"
                          : en
                            ? "US"
                            : ptPT
                              ? "PT"
                              : "BR"),
              },
            },
          },
        }}
      />
      {confirmarMensal && carteiras}
      {erro ? (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      ) : null}
      {processando ? (
        <p
          role="status"
          className="rounded-xl border border-input bg-muted/30 p-3 text-center text-sm text-muted-foreground"
        >
          {traduzir(
            en
              ? "Your payment is being processed. Please don't try again."
              : ptPT
                ? "O pagamento está a ser processado. Não tentes novamente."
                : "Seu pagamento está sendo processado. Não tente novamente.",
          )}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pendente || !stripe || !pronto || carregando || processando}
        className={`w-full rounded-full py-3.5 font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 ${
          somenteLink
            ? "bg-link-payment text-link-payment-foreground"
            : variant === "cause"
              ? "bg-cause text-cause-foreground"
              : "bg-primary text-primary-foreground"
        }`}
      >
        {carregando
          ? traduzir(en ? "Processing..." : ptPT ? "A processar..." : "Processando...")
          : processando
            ? traduzir(
                en
                  ? "Awaiting confirmation..."
                  : ptPT
                    ? "A aguardar confirmação..."
                    : "Aguardando confirmação...",
              )
            : confirmarMensal
              ? traduzir(en ? "Confirm donation" : "Confirmar doação")
              : somenteLink
                ? traduzir(en ? `Pay · ${valor}` : `Pagar · ${valor}`)
                : traduzir(en ? `Pay ${valor}` : `Pagar ${valor}`)}
      </button>
      <Button
        type="button"
        variant="outline"
        onClick={onVoltar}
        disabled={pendente || processando || carregando}
        className="h-auto min-h-12 w-full whitespace-normal rounded-md px-4 py-3 text-center text-sm"
      >
        <ArrowLeft aria-hidden="true" />
        {traduzir(en ? "Go back and edit details" : "Voltar e alterar os dados")}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        {traduzir(
          en
            ? "Payment encrypted and processed by Stripe. You never leave this site."
            : ptPT
              ? "Pagamento encriptado e processado pela Stripe. Não sais desta página."
              : "Pagamento criptografado e processado pela Stripe. Você não sai deste site.",
        )}
      </p>
    </form>
  );
}
