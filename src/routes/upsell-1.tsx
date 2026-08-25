import { createFileRoute, useSearch } from "@tanstack/react-router";
import { z } from "zod";
import { oracao30 } from "@/content/oracao30";
import { PRECO_UPSELL_1, brl, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { UpsellCompra } from "@/components/upsell-compra";

export const Route = createFileRoute("/upsell-1")({
  head: () => ({
    meta: [
      { title: "30 Dias de Oração — complemento opcional" },
      {
        name: "description",
        content:
          "Complemento opcional de 30 dias de oração guiada por R$ 14,90, para transformar oração em hábito.",
      },
      { property: "og:title", content: "30 Dias de Oração" },
      { property: "og:description", content: "Trinta dias completos de oração guiada por R$ 14,90." },
    ],
  }),
  validateSearch: z.object({ pedido: z.string().optional() }),
  component: Upsell1,
});

function Upsell1() {
  const { pedido } = useSearch({ from: "/upsell-1" });
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 py-16">
        <p className="text-xs tracking-[0.22em] text-muted-foreground uppercase">
          Você começou uma nova jornada. Quer continuar?
        </p>
        <h1 className="mt-3 text-4xl">
          Você terminou os 21 dias. Agora transforme oração em hábito.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          <strong>30 Dias de Oração</strong> é um complemento opcional com trinta dias completos —
          tema, reflexão, oração, pergunta e prática — por {brl(PRECO_UPSELL_1)}.
        </p>

        <div className="card-soft mt-8 p-6">
          <h2 className="text-xl">Os 30 temas</h2>
          <ol className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
            {oracao30.map((d) => (
              <li key={d.numero}>
                Dia {d.numero} — {d.tema}
              </li>
            ))}
          </ol>
        </div>

        <UpsellCompra
          produto="oracao30"
          precoCentavos={PRECO_UPSELL_1}
          rotuloComprar="SIM, QUERO ADICIONAR"
          pedido={pedido}
          proximoPasso={{ to: "/upsell-2", search: pedido ? { pedido } : {} }}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
