import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { dias21, aviso, type Dia } from "@/content/dias21";
import { oracao30 } from "@/content/oracao30";
import { bonus7 } from "@/content/bonus7";
import { Progresso } from "@/components/site-chrome";
import { useProgresso, type ProdutoId } from "@/lib/progresso";

const catalogos: Record<ProdutoId, { nome: string; dias: Dia[] }> = {
  "21dias": { nome: "21 Dias Mais Perto de Deus", dias: dias21 },
  oracao30: { nome: "30 Dias de Oração", dias: oracao30 },
  bonus7: { nome: "7 Dias Para Continuar a Jornada", dias: bonus7 },
};

export const Route = createFileRoute("/_authenticated/app/$produto/$dia")({
  head: () => ({
    meta: [
      { title: "Leitura do dia — 21 Dias Mais Perto de Deus" },
      { name: "description", content: "Reflexão, oração e prática do dia." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Leitura,
  notFoundComponent: () => (
    <div className="mx-auto max-w-3xl px-5 py-24 text-center">
      <h1 className="text-2xl">Conteúdo não encontrado</h1>
      <Link to="/app" className="mt-4 inline-block text-gold">
        Voltar para a jornada
      </Link>
    </div>
  ),
});

function Leitura() {
  const { produto, dia } = Route.useParams();
  const catalogo = catalogos[produto as ProdutoId];
  if (!catalogo) throw notFound();
  const numero = Number(dia);
  const conteudo = catalogo.dias.find((d) => d.numero === numero);
  if (!conteudo) throw notFound();

  const { concluidos, alternar } = useProgresso(produto as ProdutoId);
  const feito = concluidos.includes(numero);
  const anterior = numero > 1 ? numero - 1 : null;
  const proximo = numero < catalogo.dias.length ? numero + 1 : null;

  return (
    <article className="mx-auto max-w-3xl px-5 py-12">
      <Link to="/app" className="text-sm text-muted-foreground hover:text-primary">
        ← Minha jornada
      </Link>

      <div className="mt-6">
        <Progresso valor={concluidos.length} total={catalogo.dias.length} />
      </div>

      <header className="mt-8">
        <p className="text-xs tracking-[0.22em] text-muted-foreground uppercase">
          {catalogo.nome} · Dia {conteudo.numero}
        </p>
        <h1 className="mt-3 text-4xl">{conteudo.tema}</h1>
        <p className="mt-2 text-lg text-muted-foreground">{conteudo.subtitulo}</p>
        <div className="rule-gold mt-5" />
      </header>

      <p className="mt-8 font-display text-lg text-gold">{conteudo.referencia}</p>
      <p className="text-sm text-muted-foreground">
        Leia esta passagem na sua Bíblia ou no aplicativo bíblico de sua preferência.
      </p>

      <section className="mt-8 space-y-4 text-lg leading-relaxed">
        {conteudo.reflexao.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </section>

      <section className="card-soft mt-10 p-6">
        <h2 className="text-xl">Oração</h2>
        <div className="mt-3 space-y-1 text-muted-foreground italic">
          {conteudo.oracao.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </div>
      </section>

      {conteudo.pergunta ? (
        <section className="mt-8">
          <h2 className="text-xl">Pergunta</h2>
          <p className="mt-2 text-muted-foreground">{conteudo.pergunta}</p>
        </section>
      ) : null}

      <section className="mt-8">
        <h2 className="text-xl">Prática</h2>
        <p className="mt-2 text-muted-foreground">{conteudo.pratica}</p>
      </section>

      <button
        type="button"
        onClick={() => alternar(numero)}
        className={`mt-10 w-full rounded-full px-6 py-3.5 font-semibold transition ${
          feito
            ? "border border-gold text-gold"
            : "bg-primary text-primary-foreground hover:opacity-90"
        }`}
      >
        {feito ? "Concluído ✓ (desmarcar)" : "Marcar como concluído"}
      </button>

      <nav className="mt-8 flex justify-between text-sm">
        {anterior ? (
          <Link to="/app/$produto/$dia" params={{ produto, dia: String(anterior) }} className="text-primary">
            ← Dia {anterior}
          </Link>
        ) : (
          <span />
        )}
        {proximo ? (
          <Link to="/app/$produto/$dia" params={{ produto, dia: String(proximo) }} className="text-primary">
            Dia {proximo} →
          </Link>
        ) : (
          <span />
        )}
      </nav>

      <p className="mt-12 text-xs text-muted-foreground">{aviso}</p>
    </article>
  );
}
