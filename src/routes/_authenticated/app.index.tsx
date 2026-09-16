import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { dias21, rotinaCampos } from "@/content/dias21";
import { bonus7, checklistRotina } from "@/content/bonus7";
import { Progresso, Secao } from "@/components/site-chrome";
import { Checklist } from "@/components/checklist";
import { CampoEscrita } from "@/components/campo-escrita";

import { Complementos } from "@/components/complementos";
import { meusComplementos } from "@/lib/pagamentos.functions";
import { useProgressoGeral } from "@/lib/progresso";

export const Route = createFileRoute("/_authenticated/app/")({
  head: () => ({
    meta: [
      { title: "Bem-vindo à sua jornada — 21 Dias Mais Perto de Deus" },
      { name: "description", content: "Seu painel de leitura e progresso na jornada." },
      { property: "og:title", content: "Minha jornada" },
      { property: "og:description", content: "Acompanhe seu progresso na jornada de 21 dias." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AppHome,
});

function AppHome() {
  const estado = useProgressoGeral();
  const feitos21 = estado["21dias"] ?? [];
  const proximo = dias21.find((d) => !feitos21.includes(d.numero))?.numero ?? 21;
  const buscarAcessos = useServerFn(meusComplementos);
  const [temCaixinha, setTemCaixinha] = useState(false);

  useEffect(() => {
    buscarAcessos()
      .then((r) => setTemCaixinha(r.produtos.includes("caixinha")))
      .catch(() => setTemCaixinha(false));
  }, [buscarAcessos]);


  const produtos = [
    {
      titulo: "Continuar meu dia",
      descricao: `Dia ${proximo} de 21 — ${dias21[proximo - 1]?.tema ?? ""}`,
      params: { produto: "21dias", dia: String(proximo) },
      total: dias21.length,
      feitos: feitos21.length,
    },
    {
      titulo: "7 Dias Para Continuar",
      descricao: "Bônus incluído para o período seguinte ao desafio.",
      params: { produto: "bonus7", dia: "1" },
      total: bonus7.length,
      feitos: (estado["bonus7"] ?? []).length,
    },
  ];

  return (
    <>
      <Secao chapeu="Sua área" titulo="Bem-vindo à sua jornada 🙏">
        <div className="card-soft max-w-xl p-6">
          <p className="font-display text-2xl text-primary">
            Dia {Math.min(feitos21.length + 1, 21)} de 21
          </p>
          <div className="mt-4">
            <Progresso valor={feitos21.length} total={21} />
          </div>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {produtos.map((p) => (
            <Link
              key={p.titulo}
              to="/app/$produto/$dia"
              params={p.params}
              className="card-soft block p-6 transition hover:shadow-lg"
            >
              <h3 className="text-xl">{p.titulo}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{p.descricao}</p>
              <div className="mt-5">
                <Progresso valor={p.feitos} total={p.total} />
              </div>
            </Link>
          ))}
        </div>

        {temCaixinha ? (
          <Link
            to="/app/caixinha"
            className="card-soft mt-5 block p-6 transition hover:shadow-lg"
          >
            <h3 className="text-xl">☕ Caixinha Café com Jesus</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Molde, cartões de mensagens e guia de montagem do seu kit digital.
            </p>
          </Link>
        ) : null}

        <Complementos titulo="Desbloqueie seus complementos" />
      </Secao>



      <Secao chapeu="Todos os dias" titulo="Os 21 dias">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {dias21.map((d) => (
            <Link
              key={d.numero}
              to="/app/$produto/$dia"
              params={{ produto: "21dias", dia: String(d.numero) }}
              className="card-soft flex items-center justify-between p-4 transition hover:shadow-lg"
            >
              <span>
                <span className="text-xs tracking-[0.18em] text-muted-foreground uppercase">
                  Dia {d.numero}
                </span>
                <span className="block text-lg">{d.tema}</span>
              </span>
              <span className={feitos21.includes(d.numero) ? "text-gold" : "text-muted-foreground"}>
                {feitos21.includes(d.numero) ? "✓" : "—"}
              </span>
            </Link>
          ))}
        </div>
      </Secao>

      <Secao chapeu="Bônus" titulo="Checklist da minha rotina espiritual">
        <div className="card-soft max-w-xl p-6">
          <Checklist itens={checklistRotina} />
        </div>
      </Secao>

      <Secao chapeu="Plano pós-21 dias" titulo="Minha rotina daqui para frente">
        <div className="card-soft max-w-2xl space-y-6 p-6">
          {rotinaCampos.map((campo) => (
            <CampoEscrita key={campo} id={`rotina-${campo}`} rotulo={campo} linhas={2} />
          ))}
        </div>
      </Secao>

    </>
  );
}
