import { SITE_PUBLICO } from "@/lib/site-publico";
import { useTraducaoCampanha } from "@/hooks/use-idioma-checkout";
import { campanhaDoUtm, ehGorjeta } from "@/lib/produto-gorjeta";
import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { z } from "zod";
import { dispararPurchase } from "@/lib/purchase-track";
import { useEffect, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Complementos } from "@/components/complementos";
import { DoacaoAgradecimento } from "@/components/doacao-agradecimento";
import { supabase } from "@/integrations/supabase/client";
import { consultarStatusPedido } from "@/lib/pagamentos.functions";
import { formatarCentavosCampanha, idiomaDaMoeda, type MoedaCampanha } from "@/lib/moedas";

export const Route = createFileRoute("/obrigado")({
  head: () => ({
    meta: [
      { title: "Confirmação do pedido — 21 Dias Mais Perto de Deus" },
      { name: "description", content: "Consulte a confirmação do pagamento e o acesso à jornada de 21 dias." },
      { property: "og:title", content: "Confirmação do pedido" },
      { property: "og:description", content: "Acompanhe a confirmação do seu pedido." },
      { name: "robots", content: "noindex" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: z.object({ pedido: z.string().optional(), concluido: z.string().optional() }),
  component: Obrigado,
});

type StatusPedido = "verificando" | "pago" | "pendente" | "desconhecido";
type ResultadoPedido = {
  produto?: string;
  total?: number;
  moeda?: MoedaCampanha;
  campanha?: string | null;
};

function RetornoDoacao({ resultado, status, onVerificar }: { resultado: ResultadoPedido; status: StatusPedido; onVerificar: () => void }) {
  const moeda = resultado.moeda ?? "EUR";
  const { en, lang, t, traduzir } = useTraducaoCampanha(moeda);
  const ayla = resultado.campanha === "ayla" || campanhaDoUtm(resultado.campanha) === "ayla";
  const betty = resultado.campanha === "betty" || campanhaDoUtm(resultado.campanha) === "betty";
  const shamila = resultado.campanha === "shamila" || campanhaDoUtm(resultado.campanha) === "shamila";
  const nome = ayla ? "Ayla" : shamila ? "Shamila" : betty ? "Betty" : "Scarlett";
  const rota = ayla ? "/ayla" : shamila ? "/donate3" : betty ? "/betty" : "/donate";
  const link = `${SITE_PUBLICO}${rota}`;

  useEffect(() => {
    const idiomaAnterior = document.documentElement.lang;
    const titulo = traduzir(en ? "Donation confirmation — 21 Dias com Deus" : "Confirmação do donativo — 21 Dias com Deus");
    const descricao = traduzir(en ? "Check your donation confirmation and return to the campaign." : "Consulta a confirmação do donativo e volta à campanha.");
    document.documentElement.lang = lang;
    document.title = titulo;
    document.querySelector('meta[name="description"]')?.setAttribute("content", descricao);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", titulo);
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", descricao);
    return () => {
      document.documentElement.lang = idiomaAnterior;
    };
  }, [en, lang]);

  return (
    <div className="donation-page min-h-screen bg-card">
      <main data-checkout data-etapa className="mx-auto max-w-md px-4 py-10">
        {status === "pago" ? (
          <DoacaoAgradecimento
            lang={lang}
            campanha={ayla ? "Ayla" : betty ? t("a Betty e à sua família", "Betty and her family") : t("a Scarlett", "Scarlett")}
            valorFormatado={formatarCentavosCampanha(resultado.total ?? 0, moeda)}
            linkWhatsApp={`https://wa.me/?text=${encodeURIComponent(traduzir(en ? `See ${nome}'s story and help if you can: ${link}` : `Vê a história da ${nome} e ajuda se puderes: ${link}`))}`}
            onVoltar={() => window.location.assign(rota)}
          />
        ) : (
          <div className="card-soft p-6 text-center">
            <LockKeyhole className="mx-auto size-10 text-cause" aria-hidden="true" />
            <h1 className="mt-4 text-2xl font-extrabold">
              {status === "verificando" ? t("A confirmar o pagamento…", "Confirming your payment…") : t("Pagamento ainda não confirmado", "Payment not confirmed yet")}
            </h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {status === "verificando"
                ? t("Estamos a consultar a confirmação. Não faças outro pagamento.", "We're checking the confirmation. Please don't make another payment.")
                : t("Se já concluíste o pagamento, aguarda alguns instantes e verifica novamente. Não tentes pagar outra vez.", "If you've completed the payment, wait a few moments and check again. Please don't try to pay again.")}
            </p>
            {status !== "verificando" ? (
              <button type="button" onClick={onVerificar} className="mt-6 rounded-full bg-cause px-7 py-3.5 font-semibold text-cause-foreground">
                {t("Verificar novamente", "Check again")}
              </button>
            ) : null}
          </div>
        )}
      </main>
      <footer className="px-5 pb-8 text-center text-xs text-muted-foreground">
        {t("Pagamento seguro processado pela Stripe.", "Secure payment processed by Stripe.")}
      </footer>
    </div>
  );
}

function Obrigado() {
  const [autenticado, setAutenticado] = useState<boolean | null>(null);
  const [status, setStatus] = useState<StatusPedido>("verificando");
  const [resultado, setResultado] = useState<ResultadoPedido | null>(null);
  const [verificacao, setVerificacao] = useState(0);
  const { pedido, concluido } = useSearch({ from: "/obrigado" });

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setAutenticado(!!data.user));
  }, []);

  useEffect(() => {
    let ativo = true;
    if (!pedido) {
      setStatus("desconhecido");
      return;
    }
    setStatus("verificando");
    setResultado(null);
    consultarStatusPedido({ data: { pedidoId: pedido } })
      .then((resposta) => {
        if (!ativo) return;
        setResultado("produto" in resposta ? resposta : {});
        setStatus(resposta.status === "paid" ? "pago" : "pendente");
      })
      .catch(() => {
        if (ativo) setStatus("desconhecido");
      });
    return () => {
      ativo = false;
    };
  }, [pedido, verificacao]);

  // Purchase só é disparado depois de o servidor confirmar o pagamento.
  useEffect(() => {
    if (!pedido || status !== "pago") return;
    void dispararPurchase(pedido);
  }, [pedido, status]);

  if (ehGorjeta(resultado?.produto)) {
    return <RetornoDoacao resultado={resultado} status={status} onVerificar={() => setVerificacao((valor) => valor + 1)} />;
  }

  const pago = status === "pago";
  const titulo = pago
    ? "Pagamento confirmado! 🙏"
    : status === "verificando"
      ? "A confirmar o pagamento…"
      : "Pagamento ainda não confirmado";

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main data-checkout data-etapa className="mx-auto max-w-3xl px-5 py-20">
        <div className="text-center">
          <h1 className="text-4xl">{titulo}</h1>
          {pago ? (
            <p className="mt-4 text-lg text-muted-foreground">
              Seu acesso ao programa <strong>21 Dias Mais Perto de Deus</strong> está liberado. Você
              também recebeu o bônus “7 Dias Para Continuar a Jornada”.
            </p>
          ) : (
            <p className="mt-4 text-lg text-muted-foreground">
              {status === "verificando"
                ? "Estamos consultando a confirmação. Não faça outro pagamento."
                : "Se você já concluiu o pagamento, aguarde alguns instantes e verifique novamente. Não tente pagar outra vez."}
            </p>
          )}
        </div>

        {!pago && status !== "verificando" ? (
          <div className="mt-8 text-center">
            {pedido ? (
              <button
                type="button"
                onClick={() => setVerificacao((valor) => valor + 1)}
                className="rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground"
              >
                Verificar novamente
              </button>
            ) : (
              <Link
                to="/checkout"
                className="inline-block rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground"
              >
                Ir para o checkout
              </Link>
            )}
          </div>
        ) : null}

        {pago && autenticado !== null ? (
          autenticado ? (
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Link
                to="/app"
                className="rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground"
              >
                Acessar minha jornada
              </Link>
            </div>
          ) : (
            <div className="card-soft mx-auto mt-10 max-w-md p-6 text-left">
              <h2 className="text-xl">Crie sua conta de acesso</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Use o mesmo e-mail usado na compra para ativar o acesso automaticamente.
              </p>
              <div className="mt-6 flex flex-col gap-3">
                <Link
                  to="/cadastrar"
                  className="rounded-full bg-primary px-7 py-3.5 text-center font-semibold text-primary-foreground"
                >
                  Criar conta com e-mail e senha
                </Link>
                <Link
                  to="/entrar"
                  className="rounded-full border border-border px-7 py-3.5 text-center text-muted-foreground"
                >
                  Já tenho conta
                </Link>
              </div>
            </div>
          )
        ) : null}

        {pago && !concluido ? (
          <Complementos pedido={pedido} titulo="Quer complementar sua jornada?" />
        ) : null}

        {pago ? (
          <p className="mt-10 text-center text-sm text-muted-foreground">
            O acesso é enviado para o e-mail informado na compra. Guarde-o com segurança.
          </p>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
