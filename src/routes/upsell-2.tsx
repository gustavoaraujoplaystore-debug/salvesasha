import { useEffect } from "react";
import { useIdiomaCheckout } from "@/hooks/use-idioma-checkout";
import { createFileRoute, useSearch } from "@tanstack/react-router";
import { z } from "zod";
import { diarioCampos, revisaoCampos } from "@/content/diario";
import { PRECO_UPSELL_2, brl, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { UpsellCompra } from "@/components/upsell-compra";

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
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: z.object({ pedido: z.string().optional() }),
  component: Upsell2,
});

function Upsell2() {
  const { t, lang, en } = useIdiomaCheckout();
  useEffect(() => {
    const title = en ? "Gratitude and Reflection Journal — optional add-on" : "Diário de Gratidão e Reflexão — complemento opcional";
    const description = en ? "A guided journal with weekly reviews as an optional add-on." : "Diário guiado com revisões semanais como complemento opcional.";
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", title);
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", description);
  }, [en]);
  const { pedido } = useSearch({ from: "/upsell-2" });
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main data-checkout data-etapa className="mx-auto max-w-3xl px-5 py-16">
        <h1 className="text-4xl">{t("Diário de Gratidão e Reflexão")}</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          {t("Trinta páginas guiadas, sete revisões semanais e uma retrospectiva final por")}{" "}
          {brl(PRECO_UPSELL_2)}. {t("Complemento opcional.")}
        </p>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="card-soft p-6">
            <h2 className="text-xl">{t("Cada página diária")}</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {diarioCampos.map((c) => (
                <li key={c}>• {t(c)}</li>
              ))}
            </ul>
          </div>
          <div className="card-soft p-6">
            <h2 className="text-xl">{t("Cada revisão semanal")}</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {revisaoCampos.map((c) => (
                <li key={c}>• {t(c)}</li>
              ))}
            </ul>
          </div>
        </div>

        <UpsellCompra
          produto="diario"
          precoCentavos={PRECO_UPSELL_2}
          rotuloComprar={t("SIM, QUERO MEU DIÁRIO")}
          pedido={pedido}
          proximoPasso={{ to: "/obrigado", search: pedido ? { pedido, concluido: "1" } : {} }}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
