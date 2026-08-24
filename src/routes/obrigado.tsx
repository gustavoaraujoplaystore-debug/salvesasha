import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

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
  component: Obrigado,
});

function Obrigado() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-5 py-20 text-center">
        <h1 className="text-4xl">Pagamento confirmado! 🙏</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Seu acesso ao programa <strong>21 Dias Mais Perto de Deus</strong> está liberado. Você
          também recebeu o bônus “7 Dias Para Continuar a Jornada”.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link
            to="/app"
            className="rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground"
          >
            Acessar minha jornada
          </Link>
          <Link to="/upsell-1" className="rounded-full border border-gold px-7 py-3.5 text-gold">
            Ver complementos
          </Link>
        </div>
        <p className="mt-10 text-sm text-muted-foreground">
          Guarde este link. O acesso também é enviado para o e-mail informado na compra.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
