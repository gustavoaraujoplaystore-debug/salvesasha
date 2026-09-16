import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Secao } from "@/components/site-chrome";
import { CampoEscrita } from "@/components/campo-escrita";
import { meusComplementos } from "@/lib/pagamentos.functions";
import { caixinhaCartoes, caixinhaIdeias, caixinhaIntro, caixinhaMontagem } from "@/content/caixinha";

export const Route = createFileRoute("/_authenticated/app/caixinha")({
  head: () => ({
    meta: [
      { title: "Caixinha Café com Jesus — sua área" },
      { name: "description", content: "Kit digital para imprimir e montar sua Caixinha Café com Jesus." },
      { property: "og:title", content: "Caixinha Café com Jesus" },
      { property: "og:description", content: "Molde, cartões e guia de montagem do kit digital." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CaixinhaPagina,
});

function CaixinhaPagina() {
  const buscar = useServerFn(meusComplementos);
  const [liberado, setLiberado] = useState<boolean | null>(null);

  useEffect(() => {
    buscar()
      .then((r) => setLiberado(r.produtos.includes("caixinha")))
      .catch(() => setLiberado(false));
  }, [buscar]);

  if (liberado === null) {
    return (
      <Secao chapeu="Caixinha" titulo="Café com Jesus">
        <p className="text-muted-foreground">Carregando…</p>
      </Secao>
    );
  }

  if (!liberado) {
    return (
      <Secao chapeu="Caixinha" titulo="Café com Jesus">
        <div className="card-soft max-w-xl p-6">
          <p className="text-muted-foreground">
            Este kit ainda não está liberado nesta conta. Ele é liberado automaticamente após a
            confirmação do pagamento.
          </p>
          <Link
            to="/checkout"
            search={{ produto: "caixinha" }}
            className="mt-5 inline-block rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
          >
            Quero a Caixinha Café com Jesus
          </Link>
        </div>
      </Secao>
    );
  }

  return (
    <>
      <Secao chapeu="Kit digital" titulo="☕ Caixinha Café com Jesus">
        <p className="max-w-2xl text-muted-foreground">{caixinhaIntro}</p>
      </Secao>

      <Secao chapeu="Passo a passo" titulo="Como montar">
        <ol className="card-soft max-w-2xl list-decimal space-y-3 p-6 pl-10 text-sm">
          {caixinhaMontagem.map((passo) => (
            <li key={passo}>{passo}</li>
          ))}
        </ol>
      </Secao>

      <Secao chapeu="Para recortar" titulo="Cartões de mensagens">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {caixinhaCartoes.map((c, i) => (
            <div key={c.referencia + i} className="card-soft p-5">
              <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">
                Cartão {i + 1}
              </p>
              <p className="mt-3 font-display text-lg text-primary">“{c.versiculo}”</p>
              <p className="mt-1 text-xs text-gold">{c.referencia}</p>
              <p className="mt-3 text-sm text-muted-foreground">{c.reflexao}</p>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="mt-6 rounded-full border border-border px-5 py-2.5 text-sm hover:bg-accent"
        >
          Imprimir esta página
        </button>
      </Secao>

      <Secao chapeu="Ideias" titulo="Formas de usar">
        <ul className="card-soft max-w-2xl list-disc space-y-2 p-6 pl-10 text-sm">
          {caixinhaIdeias.map((ideia) => (
            <li key={ideia}>{ideia}</li>
          ))}
        </ul>
      </Secao>

      <Secao chapeu="Seu cantinho" titulo="Minhas anotações do café">
        <div className="card-soft max-w-2xl space-y-6 p-6">
          <CampoEscrita id="caixinha-oracao" rotulo="Minha oração de hoje" linhas={3} />
          <CampoEscrita id="caixinha-gratidao" rotulo="Sou grato(a) por" linhas={3} />
        </div>
      </Secao>
    </>
  );
}
