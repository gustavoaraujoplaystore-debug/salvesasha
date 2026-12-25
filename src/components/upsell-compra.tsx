import { useIdiomaCheckout } from "@/hooks/use-idioma-checkout";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { brl } from "@/components/site-chrome";
import { CartaoForm } from "@/components/cartao-form";
import { comprarUpsell, contextoUpsell } from "@/lib/pagamentos.functions";
import { trackPixelUnico } from "@/components/meta-pixel";
import { dispararPurchase } from "@/lib/purchase-track";

type Props = {
  produto: "oracao30" | "diario";
  precoCentavos: number;
  rotuloComprar: string;
  pedido?: string | undefined;
  /** Para onde ir depois de comprar ou recusar. */
  proximoPasso: { to: string; search?: Record<string, string> };
};

type Cartao = {
  clientSecret: string;
  publishableKey: string;
  pedidoId: string;
  totalCentavos: number;
  email: string;
};

export function UpsellCompra({ produto, precoCentavos, rotuloComprar, pedido, proximoPasso }: Props) {
  const { t, lang, pais, en } = useIdiomaCheckout();
  const navigate = useNavigate();
  const [elegivel, setElegivel] = useState<boolean | null>(pedido ? null : false);
  const [jaPossui, setJaPossui] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const tentativaRef = useRef<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [cartao, setCartao] = useState<Cartao | null>(null);

  useEffect(() => {
    if (!pedido) return;
    contextoUpsell({ data: { pedidoId: pedido } })
      .then((r) => {
        setElegivel(r.elegivel);
        setJaPossui(r.produtos.includes(produto));
      })
      .catch(() => setElegivel(false));
  }, [pedido, produto]);

  function seguir() {
    void navigate({ to: proximoPasso.to, search: proximoPasso.search ?? {} } as never);
  }

  async function comprar() {
    if (!pedido) return;
    setErro(null);
    setCarregando(true);
    trackPixelUnico("InitiateCheckout", `${produto}:${precoCentavos}`, {
      currency: "BRL",
      value: Number((precoCentavos / 100).toFixed(2)),
      content_ids: [produto],
    });
    try {
      tentativaRef.current ??= crypto.randomUUID();
      const r = await comprarUpsell({
        data: { pedidoOrigem: pedido, produto, chaveIdempotencia: tentativaRef.current },
      });
      if (r.status === "ja_possui") {
        setJaPossui(true);
        return;
      }
      if (r.status === "pago") {
        void dispararPurchase(r.pedidoId);
        seguir();
        return;
      }
      if (r.status === "processando") {
        setErro(t("O pagamento está em processamento. Aguarde a confirmação antes de tentar novamente."));
        void dispararPurchase(r.pedidoId);
        return;
      }
      setCartao({
        clientSecret: r.clientSecret ?? "",
        publishableKey: r.publishableKey,
        pedidoId: r.pedidoId,
        totalCentavos: r.totalCentavos,
        email: r.email,
      });
    } catch (e) {
      setErro(en ? t("Não foi possível concluir agora.") : e instanceof Error ? e.message : t("Não foi possível concluir agora."));
    } finally {
      setCarregando(false);
    }
  }

  if (jaPossui) {
    return (
      <div data-etapa className="card-soft mt-8 p-6">
        <p className="text-sm text-muted-foreground">{t("Este complemento já está liberado na sua conta.")}</p>
        <button
          type="button"
          onClick={seguir}
          className="mt-4 rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground"
        >{t("Continuar")}</button>
      </div>
    );
  }

  // Sem pedido pago identificado: fluxo normal de checkout.
  if (!pedido || elegivel === false) {
    return (
      <div data-etapa className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link
          to="/checkout"
          search={{ upsell: produto }}
          className="rounded-full bg-primary px-7 py-3.5 text-center font-semibold text-primary-foreground"
        >
          {rotuloComprar} — {brl(precoCentavos / 100)}
        </Link>
        <Link
          to="/app"
          className="rounded-full border border-border px-7 py-3.5 text-center text-muted-foreground"
        >{t("Não, obrigado")}</Link>
      </div>
    );
  }

  if (elegivel === null) {
    return <p className="mt-8 text-sm text-muted-foreground">{t("Carregando sua oferta...")}</p>;
  }

  if (cartao) {
    return (
      <div data-etapa className="card-soft mt-8 p-6">
        <h2 className="text-xl">{t("Confirme o pagamento do complemento")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("Valor")}: {brl(cartao.totalCentavos / 100)}
        </p>
        <div className="mt-5">
          <CartaoForm
            lang={lang}
            pais={pais}
            clientSecret={cartao.clientSecret}
            publishableKey={cartao.publishableKey}
            pedidoId={cartao.pedidoId}
            totalCentavos={cartao.totalCentavos}
            email={cartao.email}
            onPago={(pedidoId) => {
              void dispararPurchase(pedidoId);
              seguir();
            }}
            onVoltar={() => setCartao(null)}
          />
        </div>
      </div>
    );
  }

  return (
    <div data-etapa className="mt-8">
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => void comprar()}
          disabled={carregando}
          className="rounded-full bg-primary px-7 py-3.5 text-center font-semibold text-primary-foreground disabled:opacity-60"
        >
          {carregando ? t("Processando...") : `${rotuloComprar} — ${brl(precoCentavos / 100)}`}
        </button>
        <button
          type="button"
          onClick={seguir}
          className="rounded-full border border-border px-7 py-3.5 text-center text-muted-foreground"
        >{t("Não, obrigado")}</button>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{t("Compra em 1 clique no mesmo cartão da sua compra. Recusar não afeta o seu acesso.")}</p>
      {erro ? <p className="mt-3 text-sm text-red-600">{erro}</p> : null}
    </div>
  );
}
