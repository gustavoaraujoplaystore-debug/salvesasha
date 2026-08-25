import { createFileRoute, Link } from "@tanstack/react-router";
import { dias21, rotinaCampos } from "@/content/dias21";
import { oracao30 } from "@/content/oracao30";
import { bonus7, checklistRotina } from "@/content/bonus7";
import { Progresso, Secao } from "@/components/site-chrome";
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

  const produtos = [
    {
      titulo: "Continuar meu dia",
      descricao: `Dia ${proximo} de 21 — ${dias21[proximo - 1]?.tema ?? ""}`,
      to: "/app/$produto/$dia" as const,
      params: { produto: "21dias", dia: String(proximo) },
      total: dias21.length,
      feitos: feitos21.length,
    },
    {
      titulo: "30 Dias de Oração",
      descricao: "Complemento opcional para transformar oração em hábito.",
      to: "/app/$produto/$dia" as const,
      params: { produto: "oracao30", dia: "1" },
      total: oracao30.length,
      feitos: (estado["oracao30"] ?? []).length,
    },
    {
      titulo: "7 Dias Para Continuar",
      descricao: "Bônus incluído para o período seguinte ao desafio.",
      to: "/app/$produto/$dia" as const,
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

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {produtos.map((p) => (
            <Link key={p.titulo} to={p.to} params={p.params} className="card-soft block p-6 transition hover:shadow-lg">
              <h3 className="text-xl">{p.titulo}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{p.descricao}</p>
              <div className="mt-5">
                <Progresso valor={p.feitos} total={p.total} />
              </div>
            </Link>
          ))}
          <Link to="/app/diario" className="card-soft block p-6 transition hover:shadow-lg">
            <h3 className="text-xl">Diário de Gratidão</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              30 páginas de registro, 7 revisões semanais e retrospectiva final.
            </p>
          </Link>
        </div>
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
          <ul className="space-y-3">
            {checklistRotina.map((item) => (
              <li key={item} className="flex items-center gap-3 text-muted-foreground">
                <span className="inline-block h-4 w-4 rounded-sm border border-border" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </Secao>

      <Secao chapeu="Plano pós-21 dias" titulo="Minha rotina daqui para frente">
        <div className="card-soft max-w-2xl space-y-6 p-6">
          {rotinaCampos.map((campo) => (
            <div key={campo}>
              <p className="text-sm font-medium text-primary">{campo}:</p>
              <div className="mt-2 h-px w-full bg-border" />
              <div className="mt-6 h-px w-full bg-border" />
            </div>
          ))}
        </div>
      </Secao>
    </>
  );
}
