import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef } from "react";
import { ArrowDown, ArrowRight, Check, Leaf, Salad, CalendarDays, Heart, Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";
import { semanasAlimentacao } from "@/content/alimentacao21";

const titulo = "21 dias para se alimentar mais saudável — um passo por dia";
const descricao =
  "Um guia de 21 dias com pequenas escolhas para uma alimentação mais variada, prática e equilibrada. Sem dietas radicais, no seu ritmo.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: titulo },
      { name: "description", content: descricao },
      { property: "og:title", content: titulo },
      { property: "og:description", content: descricao },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

/** A prévia de entrada usa apenas a primeira parte da página. */
export function Index({ discreta = false }: { discreta?: boolean } = {}) {
  const guia = useRef<HTMLElement>(null);
  const comecar = () => guia.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  return (
    <div className="healthy-page min-h-screen">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
          <Link to="/" className="flex items-center gap-2.5 text-primary" aria-label="21 dias — alimentação saudável">
            <Sprout className="size-7" strokeWidth={1.6} />
            <span className="font-display text-2xl">
              21 dias
              <span className="block font-sans text-xs text-muted-foreground">Alimentar-se bem. Viver melhor.</span>
            </span>
          </Link>
          <div className="flex items-center gap-6">
            <Link to="/deus" className="hidden text-sm text-muted-foreground transition hover:text-primary sm:block">
              21 dias com Deus
            </Link>
            <Button onClick={comecar} className="h-10">
              Começar <ArrowRight />
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="healthy-hero border-b border-border">
          <img src="/media/mesa.svg" alt="Ilustração de um prato com vegetais e grãos" {...(discreta ? { fetchPriority: "auto" as const } : { fetchPriority: "high" as const })} />
          <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
            <div className={discreta ? "max-w-xl" : "max-w-xl animate-rise"}>
              <p className="healthy-eyebrow flex items-center gap-2 text-xs font-bold uppercase">
                <Leaf className="size-4" /> Uma escolha melhor, a cada dia
              </p>
              <h1 className="mt-6 text-4xl leading-[1.12] md:text-6xl">21 dias para se alimentar mais saudável.</h1>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">
                Mais comida de verdade. Mais cor no prato. Pequenas mudanças que cabem na sua rotina — sem dietas
                radicais e sem culpa.
              </p>
              <Button size="lg" onClick={comecar} className="mt-8 h-12 px-6 text-base">
                Começar os 21 dias <ArrowRight />
              </Button>
              <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                <Check className="size-4 text-primary" /> Um guia simples, no seu ritmo
              </p>
            </div>
          </div>
        </section>

        <div className="border-b border-border bg-background">
          <div className="mx-auto grid max-w-6xl gap-4 px-5 py-6 sm:grid-cols-3">
            {[
              { icon: Salad, text: "Comida de verdade" },
              { icon: CalendarDays, text: "Uma pequena ação por dia" },
              { icon: Heart, text: "Equilíbrio, não perfeição" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 text-sm font-medium text-primary">
                <Icon className="size-5" strokeWidth={1.5} />
                {text}
              </div>
            ))}
          </div>
        </div>

        {!discreta && (<>
          <section className="mx-auto max-w-6xl px-5 py-16 md:py-20">
            <div className="grid gap-8 md:grid-cols-[1fr_1.2fr] md:gap-16">
              <div>
                <p className="healthy-eyebrow text-xs font-bold uppercase">Um novo começo</p>
                <h2 className="mt-4 text-3xl leading-tight md:text-4xl">Comer melhor não precisa ser complicado.</h2>
              </div>
              <div>
                <p className="text-lg leading-relaxed text-muted-foreground">
                  Você não precisa mudar tudo de uma vez. Comece com uma fruta, um prato mais colorido ou uma refeição
                  feita com calma. O próximo passo pode ser pequeno — e ainda assim valer a pena.
                </p>
                <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium">
                  {["Sem alimentos proibidos", "Sem promessa de emagrecimento", "Sem cobrança por perfeição"].map(
                    (text) => (
                      <span key={text} className="flex items-center gap-2">
                        <Check className="size-4 text-primary" />
                        {text}
                      </span>
                    ),
                  )}
                </div>
              </div>
            </div>
          </section>

          <section ref={guia} className="border-y border-border bg-secondary/50">
            <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
              <div className="flex flex-wrap items-end justify-between gap-5">
                <div>
                  <p className="healthy-eyebrow text-xs font-bold uppercase">Seu próximo passo</p>
                  <h2 className="mt-4 text-3xl md:text-4xl">Um dia de cada vez.</h2>
                </div>
                <p className="max-w-sm text-muted-foreground">
                  21 convites para trazer mais equilíbrio à mesa. Comece hoje e adapte ao seu dia.
                </p>
              </div>
              <div className="mt-10 grid items-start gap-6 md:grid-cols-3">
                {semanasAlimentacao.map((semana, index) => (
                  <div key={semana.titulo} className="rounded-lg border border-border bg-background p-5 md:p-6">
                    <span className="font-display text-4xl text-primary">0{index + 1}</span>
                    <h3 className="mt-4 text-2xl">{semana.titulo}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">{semana.subtitulo}</p>
                    <div className="mt-6 border-t border-border">
                      {semana.dias.map(([nome, texto], dia) => (
                        <details key={nome} className="group border-b border-border py-3">
                          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium">
                            <span>
                              <span className="mr-2 text-muted-foreground">
                                {String(index * 7 + dia + 1).padStart(2, "0")}
                              </span>
                              {nome}
                            </span>
                            <ArrowDown className="size-3.5 shrink-0 text-primary transition group-open:rotate-180" />
                          </summary>
                          <p className="pt-3 text-sm leading-relaxed text-muted-foreground">{texto}</p>
                        </details>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-6 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                Este guia é educativo e não é uma dieta individualizada. Necessidades alimentares, alergias e condições de
                saúde variam; procure um nutricionista para orientação pessoal. Criar hábitos pode levar mais de 21 dias.
              </p>
            </div>
          </section>

          <section className="mx-auto max-w-6xl px-5 py-16 text-center md:py-20">
            <Leaf className="mx-auto size-8 text-primary" strokeWidth={1.4} />
            <h2 className="mx-auto mt-5 max-w-xl text-3xl md:text-4xl">
              Seu primeiro passo pode ser a próxima refeição.
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
              Escolha uma mudança possível para hoje. Amanhã, você continua.
            </p>
            <Button onClick={comecar} className="mt-7 h-12 px-6">
              Ver o primeiro dia <ArrowRight />
            </Button>
          </section>
        </>)}
      </main>

      {!discreta && (<>
        <footer className="border-t border-border bg-secondary/50">
          <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-5 py-8 sm:flex-row sm:items-center">
            <p className="font-display text-xl text-primary">
              21 dias <span className="block font-sans text-sm text-muted-foreground">Mais equilíbrio à sua mesa.</span>
            </p>
            <nav className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted-foreground" aria-label="Links do rodapé">
              <Link to="/deus" className="hover:text-primary">
                21 dias com Deus <span aria-hidden="true">↗</span>
              </Link>
              <Link to="/privacidade" className="hover:text-primary">
                Privacidade
              </Link>
              <Link to="/termos" className="hover:text-primary">
                Termos de uso
              </Link>
            </nav>
          </div>
        </footer>
      </>)}
    </div>
  );
}
