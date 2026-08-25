import { createFileRoute, Link } from "@tanstack/react-router";
import {
  diarioCampos,
  diarioPaginas,
  retrospectivaCampos,
  revisaoCampos,
  revisoesSemanais,
} from "@/content/diario";
import { Secao } from "@/components/site-chrome";

export const Route = createFileRoute("/_authenticated/app/diario")({
  head: () => ({
    meta: [
      { title: "Diário de Gratidão e Reflexão — 21 Dias Mais Perto de Deus" },
      { name: "description", content: "30 páginas de diário, 7 revisões semanais e retrospectiva." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Diario,
});

function Linha() {
  return <div className="mt-3 h-px w-full bg-border" />;
}

function Diario() {
  return (
    <>
      <Secao chapeu="Complemento" titulo="Diário de Gratidão e Reflexão">
        <p className="max-w-2xl text-muted-foreground">
          Trinta páginas para registrar o seu dia, sete revisões semanais e uma retrospectiva final.
          Use como quiser: preencha na tela, imprima ou copie para um caderno.
        </p>
        <Link to="/app" className="mt-6 inline-block text-sm text-primary">
          ← Minha jornada
        </Link>
      </Secao>

      <Secao chapeu="Páginas diárias" titulo="30 páginas de registro">
        <div className="grid gap-5 md:grid-cols-2">
          {diarioPaginas.map((p) => (
            <div key={p.numero} className="card-soft p-6">
              <div className="flex items-baseline justify-between">
                <span className="text-xs tracking-[0.18em] text-muted-foreground uppercase">
                  Página {p.numero}
                </span>
                <span className="text-xs text-muted-foreground">Data: ____ / ____ / ______</span>
              </div>
              <p className="mt-3 text-sm text-gold">{p.convite}</p>
              <div className="mt-5 space-y-5">
                {diarioCampos.map((c) => (
                  <div key={c}>
                    <p className="text-sm font-medium text-primary">{c}</p>
                    <Linha />
                    <Linha />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Secao>

      <Secao chapeu="Revisões" titulo="7 revisões semanais">
        <div className="grid gap-5 md:grid-cols-2">
          {revisoesSemanais.map((r) => (
            <div key={r.numero} className="card-soft p-6">
              <span className="text-xs tracking-[0.18em] text-muted-foreground uppercase">
                Revisão {r.numero}
              </span>
              <p className="mt-2 text-sm text-gold">{r.foco}</p>
              <div className="mt-5 space-y-5">
                {revisaoCampos.map((c) => (
                  <div key={c}>
                    <p className="text-sm font-medium text-primary">{c}</p>
                    <Linha />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Secao>

      <Secao chapeu="Encerramento" titulo="Minha retrospectiva">
        <div className="card-soft max-w-2xl space-y-6 p-6">
          {retrospectivaCampos.map((c) => (
            <div key={c}>
              <p className="text-sm font-medium text-primary">{c}</p>
              <Linha />
              <Linha />
            </div>
          ))}
        </div>
      </Secao>
    </>
  );
}
