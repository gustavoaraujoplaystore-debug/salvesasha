import { createFileRoute, Link } from "@tanstack/react-router";
import { diarioCampos, revisaoCampos } from "@/content/diario";
import { PRECO_UPSELL_2, brl, SiteFooter, SiteHeader } from "@/components/site-chrome";

export const Route = createFileRoute("/upsell-2")({
  head: () => ({
    meta: [
      { title: "Diário de Gratidão e Reflexão — complemento opcional" },
      {
        name: "description",
        content:
          "Complemento opcional com 30 páginas de diário, 7 revisões semanais e retrospectiva final por R$ 9,90.",
      },
      { property: "og:title", content: "Diário de Gratidão e Reflexão" },
      { property: "og:description", content: "30 páginas de registro guiado por R$ 9,90." },
    ],
  }),
  component: Upsell2,
});

function Upsell2() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 py-16">
        <h1 className="text-4xl">Diário de Gratidão e Reflexão</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Trinta páginas guiadas, sete revisões semanais e uma retrospectiva final por{" "}
          {brl(PRECO_UPSELL_2)}. Complemento opcional.
        </p>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="card-soft p-6">
            <h2 className="text-xl">Cada página diária</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {diarioCampos.map((c) => (
                <li key={c}>• {c}</li>
              ))}
            </ul>
          </div>
          <div className="card-soft p-6">
            <h2 className="text-xl">Cada revisão semanal</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {revisaoCampos.map((c) => (
                <li key={c}>• {c}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            to="/checkout"
            search={{ upsell: "diario" }}
            className="rounded-full bg-primary px-7 py-3.5 text-center font-semibold text-primary-foreground"
          >
            SIM, QUERO MEU DIÁRIO — {brl(PRECO_UPSELL_2)}
          </Link>
          <Link
            to="/app"
            className="rounded-full border border-border px-7 py-3.5 text-center text-muted-foreground"
          >
            Não, obrigado
          </Link>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Em qualquer caso, seu acesso ao produto principal continua liberado.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
