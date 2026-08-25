import { createFileRoute, Link } from "@tanstack/react-router";
import {
  diarioCampos,
  diarioPaginas,
  retrospectivaCampos,
  revisaoCampos,
  revisoesSemanais,
} from "@/content/diario";
import { Secao } from "@/components/site-chrome";
import { CampoEscrita } from "@/components/campo-escrita";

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

function Diario() {
  return (
    <>
      <Secao chapeu="Complemento" titulo="Diário de Gratidão e Reflexão">
        <p className="max-w-2xl text-muted-foreground">
          Trinta páginas para registrar o seu dia, sete revisões semanais e uma retrospectiva final.
          Escreva direto na tela: tudo é salvo automaticamente neste dispositivo.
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
              </div>
              <p className="mt-3 text-sm text-gold">{p.convite}</p>
              <div className="mt-5 space-y-4">
                <CampoEscrita id={`pagina-${p.numero}-data`} rotulo="Data" linhas={1} />
                {diarioCampos.map((c, i) => (
                  <CampoEscrita key={c} id={`pagina-${p.numero}-campo-${i}`} rotulo={c} />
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
              <div className="mt-5 space-y-4">
                {revisaoCampos.map((c, i) => (
                  <CampoEscrita key={c} id={`revisao-${r.numero}-campo-${i}`} rotulo={c} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Secao>

      <Secao chapeu="Encerramento" titulo="Minha retrospectiva">
        <div className="card-soft max-w-2xl space-y-4 p-6">
          {retrospectivaCampos.map((c, i) => (
            <CampoEscrita key={c} id={`retrospectiva-${i}`} rotulo={c} linhas={3} />
          ))}
        </div>
      </Secao>
    </>
  );
}
