import { useEffect, useMemo, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  ExpressCheckoutElement,
  LinkAuthenticationElement,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { brl } from "@/components/site-chrome";

type Props = {
  clientSecret: string;
  publishableKey: string;
  pedidoId: string;
  totalCentavos: number;
  email?: string;
  lang?: "pt" | "pt-PT" | "en";
  valorFormatado?: string;
  variant?: "default" | "cause";
  pagamentoRapidoDestacado?: boolean;
  somenteLink?: boolean;
  mostrarCarteiras?: boolean;
  onPago: (pedidoId: string) => void;
  onVoltar: () => void;
};

export function CartaoForm(props: Props) {
  const stripePromise = useMemo(
    () => loadStripe(props.publishableKey, {
      locale: props.lang === "en" ? "en" : props.lang === "pt-PT" ? "pt" : "pt-BR",
    }),
    [props.publishableKey, props.lang],
  );
  const causa = props.variant === "cause";

  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret: props.clientSecret,
        appearance: {
          theme: "flat",
          variables: {
            colorPrimary: causa ? "#e71d63" : "#1b2c54",
            colorBackground: "#ffffff",
            colorText: "#1f2530",
            colorDanger: "#b3261e",
            fontFamily: causa ? "Nunito Sans, ui-sans-serif, system-ui" : "Karla, ui-sans-serif, system-ui",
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
      <FormularioInterno {...props} />
    </Elements>
  );
}

function FormularioInterno({ totalCentavos, email, pedidoId, onPago, onVoltar, lang, valorFormatado, variant, pagamentoRapidoDestacado = false, somenteLink = false, mostrarCarteiras = false }: Props) {
  const en = lang === "en";
  const ptPT = lang === "pt-PT";
  const valor = valorFormatado ?? brl(totalCentavos / 100);
  const stripe = useStripe();
  const elements = useElements();
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pronto, setPronto] = useState(false);
  const [temCarteira, setTemCarteira] = useState(false);
  const [temLinkExpresso, setTemLinkExpresso] = useState(false);
  const [metodo, setMetodo] = useState<"link" | "cartao">("link");

  useEffect(() => {
    setErro(null);
  }, [pedidoId]);

  function atualizarCarteiras(disponiveis: { link: boolean } | undefined) {
    setTemCarteira(Boolean(disponiveis && Object.values(disponiveis).some(Boolean)));
    setTemLinkExpresso(Boolean(disponiveis?.link));
  }

  async function finalizar() {
    if (!stripe || !elements) return;
    setErro(null);
    setCarregando(true);
    const pagina = window.location.pathname.replace(/^\//, "") || "home";
    window.__lovableEvents?.track?.("project.payment_attempted", { page: pagina });
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: {
        ...(email ? { receipt_email: email } : {}),
        return_url: `${window.location.origin}/obrigado?pedido=${pedidoId}`,
      },
    });
    if (error) {
      window.__lovableEvents?.track?.("project.payment_failed", { page: pagina, reason: error.code ?? error.type ?? "unknown" });
      setErro(error.message ?? (en ? "We couldn't complete the payment." : "Não foi possível concluir o pagamento."));
      setCarregando(false);
      return;
    }
    if (paymentIntent && (paymentIntent.status === "succeeded" || paymentIntent.status === "processing")) {
      window.__lovableEvents?.track?.("project.payment_succeeded", { page: pagina });
      onPago(pedidoId);
      return;
    }
    window.__lovableEvents?.track?.("project.payment_failed", { page: pagina, reason: paymentIntent?.status ?? "not_confirmed" });
    setErro(
      en
        ? "Payment not confirmed. Please try again."
        : ptPT
          ? "Pagamento não confirmado. Tenta novamente."
          : "Pagamento não confirmado. Tente novamente.",
    );
    setCarregando(false);
  }

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    await finalizar();
  }

  return (
    <form onSubmit={confirmar} className="space-y-4">
      {!somenteLink || mostrarCarteiras ? (
      <div className={temCarteira ? "space-y-3" : "hidden"}>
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
            layout: somenteLink || pagamentoRapidoDestacado
              ? { maxColumns: 1, maxRows: 3, overflow: "auto" }
              : { maxColumns: 2, maxRows: 2 },
          }}
          onReady={({ availablePaymentMethods }) => atualizarCarteiras(availablePaymentMethods)}
          onAvailablePaymentMethodsChange={({ paymentMethods }) => {
            setTemCarteira(Boolean(
              paymentMethods && Object.values(paymentMethods).some((metodo) => metodo?.available),
            ));
            setTemLinkExpresso(Boolean(paymentMethods?.link?.available));
          }}
          onConfirm={() => void finalizar()}
        />

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          {somenteLink
            ? en ? "or pay with Link" : ptPT ? "ou paga com Link" : "ou pague com Link"
            : en ? "or pay with card" : ptPT ? "ou paga com cartão" : "ou pague com cartão"}
          <span className="h-px flex-1 bg-border" />
        </div>
      </div>
      ) : null}

      <div className={somenteLink || (pagamentoRapidoDestacado && temLinkExpresso) ? "hidden" : undefined}>
        <p className={pagamentoRapidoDestacado ? "sr-only" : "mb-2.5 text-center text-sm font-semibold"}>
          {en ? "How would you like to pay?" : ptPT ? "Como queres pagar?" : "Como você quer pagar?"}
        </p>
        <div
          role="group"
          aria-label={en ? "Payment method" : ptPT ? "Método de pagamento" : "Forma de pagamento"}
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
            <span className={`block text-base font-extrabold ${pagamentoRapidoDestacado ? "text-center" : ""}`}>
              {pagamentoRapidoDestacado
                ? en ? "Pay with Link" : "Pagar com Link"
                : "Stripe Link"}
            </span>
            {!pagamentoRapidoDestacado ? (
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {en ? "Fast checkout" : ptPT ? "Pagamento rápido" : "Pagamento rápido"}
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
              {en ? "Card" : ptPT ? "Cartão" : "Cartão"}
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              {en ? "Enter card details" : ptPT ? "Introduzir os dados" : "Informar os dados"}
            </span>
          </button>
        </div>
      </div>

      {metodo === "link" && !(pagamentoRapidoDestacado && temLinkExpresso) ? (
        <div className="rounded-xl border border-border bg-muted/30 p-3">
          <p className="mb-3 text-xs leading-5 text-muted-foreground">
            {en
              ? "Enter your email to use your Link details or create a faster checkout for next time."
              : ptPT
                ? "Introduz o teu e-mail para usares os dados guardados no Link ou agilizares a próxima compra."
                : "Informe seu e-mail para usar os dados salvos no Link ou agilizar sua próxima compra."}
          </p>
          <div aria-label={en ? "Link email" : "E-mail do Link"}>
            <LinkAuthenticationElement options={{ defaultValues: { email: email ?? "" } }} />
          </div>
        </div>
      ) : null}

      <PaymentElement
        onReady={() => setPronto(true)}
        options={{
          layout: { type: "tabs", defaultCollapsed: false },
          fields: { billingDetails: { email: "never" } },
          wallets: { link: "auto" },
          defaultValues: {
            billingDetails: {
              ...(email ? { email } : {}),
              address: { country: en ? "US" : ptPT ? "PT" : "BR" },
            },
          },
        }}
      />
      {erro ? <p className="text-sm text-destructive">{erro}</p> : null}
      <button
        type="submit"
        disabled={!stripe || !pronto || carregando}
        className={`w-full rounded-full py-3.5 font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 ${
          somenteLink
            ? "bg-link-payment text-link-payment-foreground"
            : variant === "cause"
              ? "bg-cause text-cause-foreground"
              : "bg-primary text-primary-foreground"
        }`}
      >
        {carregando
          ? en ? "Processing..." : ptPT ? "A processar..." : "Processando..."
          : somenteLink
            ? en ? `Pay with Link · ${valor}` : `Pagar com Link · ${valor}`
            : en ? `Pay ${valor}` : `Pagar ${valor}`}
      </button>
      <button
        type="button"
        onClick={onVoltar}
        className="w-full text-center text-sm text-muted-foreground underline"
      >
        {en ? "Go back and edit details" : "Voltar e alterar os dados"}
      </button>
      <p className="text-center text-xs text-muted-foreground">
        {en
          ? "Payment encrypted and processed by Stripe. You never leave this site."
          : ptPT
            ? "Pagamento encriptado e processado pela Stripe. Não sais desta página."
            : "Pagamento criptografado e processado pela Stripe. Você não sai deste site."}
      </p>
    </form>
  );
}
