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

function FormularioInterno({ totalCentavos, email, pedidoId, onPago, onVoltar, lang, valorFormatado, variant }: Props) {
  const en = lang === "en";
  const ptPT = lang === "pt-PT";
  const valor = valorFormatado ?? brl(totalCentavos / 100);
  const stripe = useStripe();
  const elements = useElements();
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pronto, setPronto] = useState(false);
  const [temCarteira, setTemCarteira] = useState(false);

  useEffect(() => {
    setErro(null);
  }, [pedidoId]);

  async function finalizar() {
    if (!stripe || !elements) return;
    setErro(null);
    setCarregando(true);
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: {
        ...(email ? { receipt_email: email } : {}),
        return_url: `${window.location.origin}/obrigado?pedido=${pedidoId}`,
      },
    });
    if (error) {
      setErro(error.message ?? (en ? "We couldn't complete the payment." : "Não foi possível concluir o pagamento."));
      setCarregando(false);
      return;
    }
    if (paymentIntent && (paymentIntent.status === "succeeded" || paymentIntent.status === "processing")) {
      onPago(pedidoId);
      return;
    }
    setErro(
      en
        ? "Payment not confirmed. Please try again."
        : ptPT
          ? "Pagamento não confirmado. Tenta novamente."
          : "Pagamento não confirmado. Tente novamente ou use Pix.",
    );
    setCarregando(false);
  }

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    await finalizar();
  }

  return (
    <form onSubmit={confirmar} className="space-y-4">
      <div className={temCarteira ? "space-y-3" : "hidden"}>
        <ExpressCheckoutElement
          options={{
            buttonTheme: { applePay: "black", googlePay: "black" },
            buttonType: { applePay: "buy", googlePay: "buy" },
            buttonHeight: 50,
            paymentMethods: { applePay: "always", googlePay: "always", link: "auto" },
            paymentMethodOrder: ["link", "applePay", "googlePay"],
            layout: { maxColumns: 2, maxRows: 2 },
          }}
          onReady={({ availablePaymentMethods }) =>
            setTemCarteira(
              Boolean(availablePaymentMethods && Object.keys(availablePaymentMethods).length > 0),
            )
          }
          onConfirm={() => void finalizar()}
        />

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          {en ? "or pay with card" : ptPT ? "ou paga com cartão" : "ou pague com cartão"}
          <span className="h-px flex-1 bg-border" />
        </div>
      </div>

      <p className="text-center text-sm text-muted-foreground">
        {en
          ? "Pay by card or use Stripe Link for faster checkout."
          : ptPT
            ? "Paga com cartão ou usa o Stripe Link para um pagamento mais rápido."
            : "Pague com cartão ou use o Stripe Link para finalizar mais rápido."}
      </p>

      {!email ? (
        <div aria-label={en ? "Link email" : "E-mail do Link"}>
          <LinkAuthenticationElement />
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
          variant === "cause" ? "bg-cause text-cause-foreground" : "bg-primary text-primary-foreground"
        }`}
      >
        {carregando
          ? en ? "Processing..." : ptPT ? "A processar..." : "Processando..."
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
