import { useEffect, useMemo, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  ExpressCheckoutElement,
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
  lang?: "pt" | "en";
  valorFormatado?: string;
  onPago: (pedidoId: string) => void;
  onVoltar: () => void;
};

export function CartaoForm(props: Props) {
  const stripePromise = useMemo(
    () => loadStripe(props.publishableKey, { locale: props.lang === "en" ? "en" : "pt-BR" }),
    [props.publishableKey, props.lang],
  );

  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret: props.clientSecret,
        appearance: {
          theme: "flat",
          variables: {
            colorPrimary: "#1b2c54",
            colorBackground: "#ffffff",
            colorText: "#1f2530",
            colorDanger: "#b3261e",
            fontFamily: "Karla, ui-sans-serif, system-ui",
            borderRadius: "10px",
            spacingUnit: "4px",
          },
          rules: {
            ".Input": { border: "1px solid #e2ddd2", boxShadow: "none", padding: "12px" },
            ".Input:focus": { border: "1px solid #c9a227", boxShadow: "0 0 0 3px rgba(201,162,39,.15)" },
            ".Label": { fontWeight: "600", color: "#4a5160" },
          },
        },
      }}
    >
      <FormularioInterno {...props} />
    </Elements>
  );
}

function FormularioInterno({ totalCentavos, email, pedidoId, onPago, onVoltar, lang, valorFormatado }: Props) {
  const en = lang === "en";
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
    setErro(en ? "Payment not confirmed. Please try again." : "Pagamento não confirmado. Tente novamente ou use Pix.");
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
          {en ? "or pay with card" : "ou pague com cartão"}
          <span className="h-px flex-1 bg-border" />
        </div>
      </div>
      <PaymentElement
        onReady={() => setPronto(true)}

        options={{
          layout: { type: "tabs", defaultCollapsed: false },
          fields: { billingDetails: { email: "never" } },
          defaultValues: { billingDetails: { address: { country: en ? "US" : "BR" } } },
        }}
      />
      {erro ? <p className="text-sm text-red-600">{erro}</p> : null}
      <button
        type="submit"
        disabled={!stripe || !pronto || carregando}
        className="w-full rounded-full bg-primary py-3.5 font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {carregando
          ? en ? "Processing..." : "Processando..."
          : en ? `Pay ${valor} by card` : `Pagar ${valor} com cartão`}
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
          : "Pagamento criptografado e processado pela Stripe. Você não sai deste site."}
      </p>
    </form>
  );
}
