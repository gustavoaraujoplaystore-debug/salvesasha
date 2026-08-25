import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { z } from "zod";
import { trackPixel } from "@/components/meta-pixel";
import { getEventoCompra } from "@/lib/tracking.functions";
import { useEffect, useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/obrigado")({
  head: () => ({
    meta: [
      { title: "Pagamento confirmado — 21 Dias Mais Perto de Deus" },
      { name: "description", content: "Seu acesso à jornada de 21 dias foi liberado." },
      { property: "og:title", content: "Pagamento confirmado" },
      { property: "og:description", content: "Sua jornada de 21 dias começa agora." },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: z.object({ pedido: z.string().optional(), concluido: z.string().optional() }),
  component: Obrigado,
});

function Obrigado() {
  const [autenticado, setAutenticado] = useState<boolean | null>(null);
  const { pedido, concluido } = useSearch({ from: "/obrigado" });

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setAutenticado(!!data.user));
  }, []);

  // Purchase no navegador com o mesmo event_id enviado pela CAPI (deduplicação no Meta)
  useEffect(() => {
    if (!pedido) return;
    let disparado = false;
    getEventoCompra({ data: { pedidoId: pedido } })
      .then((evento) => {
        if (!evento || disparado) return;
        disparado = true;
        trackPixel(
          "Purchase",
          { currency: "BRL", value: evento.valor, content_ids: evento.contentIds, content_type: "product" },
          evento.eventId,
        );
      })
      .catch(() => undefined);
    return () => {
      disparado = true;
    };
  }, [pedido]);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-5 py-20 text-center">
        <h1 className="text-4xl">Pagamento confirmado! 🙏</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Seu acesso ao programa <strong>21 Dias Mais Perto de Deus</strong> está liberado. Você
          também recebeu o bônus “7 Dias Para Continuar a Jornada”.
        </p>

        {autenticado === null ? null : autenticado ? (
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link
              to="/app"
              className="rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground"
            >
              Acessar minha jornada
            </Link>
            {pedido && !concluido ? (
              <Link
                to="/upsell-1"
                search={{ pedido }}
                className="rounded-full border border-gold px-7 py-3.5 text-gold"
              >
                Ver complementos
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="card-soft mx-auto mt-10 max-w-md p-6 text-left">
            <h2 className="text-xl">Crie sua conta de acesso</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Use o mesmo e-mail usado na compra para ativar o acesso automaticamente.
            </p>
            {pedido && !concluido ? (
              <Link
                to="/upsell-1"
                search={{ pedido }}
                className="mt-4 block rounded-full border border-gold px-7 py-3.5 text-center text-gold"
              >
                Ver complementos opcionais
              </Link>
            ) : null}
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
        )}

        <p className="mt-10 text-sm text-muted-foreground">
          O acesso é enviado para o e-mail informado na compra. Guarde-o com segurança.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
