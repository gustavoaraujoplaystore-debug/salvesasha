import { useEffect } from "react";
import { useIdiomaCheckout } from "@/hooks/use-idioma-checkout";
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
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: z.object({ pedido: z.string().optional() }),
  component: Upsell1,
});

function Upsell1() {
  const { t, lang, en } = useIdiomaCheckout();
  useEffect(() => {
    const title = en ? "30 Days of Prayer — optional add-on" : "30 Dias de Oração — complemento opcional";
    const description = en ? "Thirty days of guided prayer as an optional add-on." : "Trinta dias de oração guiada como complemento opcional.";
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", title);
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", description);
  }, [en]);
  const { pedido } = useSearch({ from: "/upsell-1" });
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main data-checkout data-etapa className="mx-auto max-w-3xl px-5 py-16">
        <p className="text-xs tracking-[0.22em] text-muted-foreground uppercase">{t("Você começou uma nova jornada. Quer continuar?")}</p>
        <h1 className="mt-3 text-4xl">{t("Você terminou os 21 dias. Agora transforme oração em hábito.")}</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          <strong>{t("30 Dias de Oração")}</strong> {t("é um complemento opcional com trinta dias completos — tema, reflexão, oração, pergunta e prática — por")} {brl(PRECO_UPSELL_1)}.
        </p>

        <div className="card-soft mt-8 p-6">
          <h2 className="text-xl">{t("Os 30 temas")}</h2>
          <ol className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
            {oracao30.map((d) => (
              <li key={d.numero}>
                {t("Dia")} {d.numero} — {t(d.tema)}
              </li>
            ))}
          </ol>
        </div>

        <UpsellCompra
          produto="oracao30"
          precoCentavos={PRECO_UPSELL_1}
          rotuloComprar={t("SIM, QUERO ADICIONAR")}
          pedido={pedido}
          proximoPasso={{ to: "/upsell-2", search: pedido ? { pedido } : {} }}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
