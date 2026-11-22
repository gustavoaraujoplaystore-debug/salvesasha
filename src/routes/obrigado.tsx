import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { z } from "zod";
import { dispararPurchase } from "@/lib/purchase-track";
import { useEffect, useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Complementos } from "@/components/complementos";
import { supabase } from "@/integrations/supabase/client";
import { consultarStatusPedido } from "@/lib/pagamentos.functions";

export const Route = createFileRoute("/obrigado")({
  head: () => ({
    meta: [
      { title: "Confirmação do pedido — 21 Dias Mais Perto de Deus" },
      { name: "description", content: "Consulte a confirmação do pagamento e o acesso à jornada de 21 dias." },
      { property: "og:title", content: "Confirmação do pedido" },
      { property: "og:description", content: "Acompanhe a confirmação do seu pedido." },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: z.object({ pedido: z.string().optional(), concluido: z.string().optional() }),
  component: Obrigado,
});

type StatusPedido = "verificando" | "pago" | "pendente" | "desconhecido";

function Obrigado() {
  const [autenticado, setAutenticado] = useState<boolean | null>(null);
  const [status, setStatus] = useState<StatusPedido>("verificando");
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
    consultarStatusPedido({ data: { pedidoId: pedido } })
      .then((resultado) => {
        if (!ativo) return;
        setStatus(resultado.status === "paid" ? "pago" : "pendente");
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

  const pago = status === "pago";
  const titulo = pago
    ? "Pagamento confirmado! 🙏"
    : status === "verificando"
      ? "A confirmar o pagamento…"
      : "Pagamento ainda não confirmado";

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 py-20">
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
