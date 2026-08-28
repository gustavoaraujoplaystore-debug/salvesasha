import { createFileRoute, Link } from "@tanstack/react-router";
import { dias21 } from "@/content/dias21";
import {
  PRECO_PRINCIPAL,
  PRECO_UPSELL_1,
  PRECO_UPSELL_2,
  brl,
  Secao,
  SiteFooter,
  SiteHeader,
} from "@/components/site-chrome";

const titulo = "21 Dias Mais Perto de Deus — jornada devocional digital";
const descricao =
  "Programa digital de 21 dias com reflexão, oração, referência bíblica e prática diária. Acesso imediato por R$ 19,90.";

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

const comoFunciona = [
  {
    passo: "01",
    titulo: "Escolha um horário",
    texto: "Manhã, intervalo ou antes de dormir. O que importa é a constância, não o relógio.",
  },
  {
    passo: "02",
    titulo: "Leia e reflita",
    texto: "Cada dia traz uma referência bíblica real e uma reflexão curta, escrita para o dia comum.",
  },
  {
    passo: "03",
    titulo: "Ore e pratique",
    texto: "Uma oração, uma pergunta e uma pequena atitude concreta para levar ao seu dia.",
  },
];

const faq = [
  {
    q: "O que exatamente eu recebo?",
    a: "O programa completo de 21 dias em uma área de leitura online, com reflexão, oração, pergunta e prática para cada dia, além do bônus “7 Dias Para Continuar a Jornada” e do checklist de rotina espiritual.",
  },
  {
    q: "Preciso ter experiência com devocionais?",
    a: "Não. O material foi escrito tanto para quem já tem uma rotina espiritual quanto para quem sente que se afastou e quer recomeçar.",
  },
  {
    q: "É uma doação?",
    a: "Não. Você está comprando um produto digital por R$ 19,90. A contribuição para a causa é separada, voluntária e aparece no checkout com a opção “nenhuma contribuição” selecionada por padrão.",
  },
  {
    q: "Quanto tempo leva por dia?",
    a: "Entre 10 e 15 minutos. Você pode voltar aos dias anteriores quando quiser.",
  },
  {
    q: "Este material substitui acompanhamento profissional?",
    a: "Não. É um recurso de reflexão e devoção pessoal e não substitui aconselhamento pastoral, psicológico, médico ou profissional.",
  },
  {
    q: "Como funciona o reembolso?",
    a: "Você pode pedir reembolso em até 7 dias após a compra, conforme o Código de Defesa do Consumidor. Os detalhes estão na página de reembolso.",
  },
];

function Index() {
  return (
    <div className="min-h-screen">
      <SiteHeader />

      <section className="surface-dawn border-b border-border">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-24">
          <div className="animate-rise">
            <p className="text-xs tracking-[0.22em] text-muted-foreground uppercase">
              Jornada devocional digital
            </p>
            <h1 className="mt-4 text-4xl leading-[1.1] md:text-5xl">
              Você sente que poderia estar mais perto de Deus?
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted-foreground">
              21 Dias Mais Perto de Deus é uma jornada digital simples para criar um momento diário
              de oração, reflexão e conexão com a Palavra.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/checkout"
                className="rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground shadow-soft transition hover:opacity-90"
              >
                COMEÇAR POR {brl(PRECO_PRINCIPAL)}
              </Link>
              <Link
                to="/doacao"
                className="rounded-full border border-cause px-6 py-3.5 font-semibold text-cause shadow-soft transition hover:bg-cause hover:text-cause-foreground"
              >
                Doe para o Nepal
              </Link>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              Acesso imediato após a confirmação do pagamento
            </p>
            <p className="mt-6 text-sm text-muted-foreground">
              Sem promessas milagrosas. Um convite honesto para criar espaço, um dia de cada vez.
            </p>
          </div>

          <div className="flex justify-center">
            <div
              className="surface-deep w-64 rounded-r-xl rounded-l-sm border-l-8 border-gold px-8 py-14 text-center md:w-72"
              style={{ boxShadow: "var(--shadow-book)" }}
            >
              <p className="text-xs tracking-[0.3em] text-gold uppercase">Programa digital</p>
              <p className="mt-8 font-display text-4xl leading-tight">
                21 DIAS
                <br />
                MAIS PERTO
                <br />
                DE DEUS
              </p>
              <div className="mx-auto mt-8 h-px w-16 bg-gold/70" />
              <p className="mt-6 text-sm opacity-85">
                “Um momento por dia para fortalecer sua caminhada.”
              </p>
            </div>
          </div>
        </div>
      </section>

      <Secao id="como-funciona" chapeu="Como funciona" titulo="Simples o bastante para caber no seu dia">
        <div className="grid gap-5 md:grid-cols-3">
          {comoFunciona.map((item) => (
            <div key={item.passo} className="card-soft p-6">
              <span className="font-display text-3xl text-gold">{item.passo}</span>
              <h3 className="mt-3 text-xl">{item.titulo}</h3>
              <p className="mt-2 text-muted-foreground">{item.texto}</p>
            </div>
          ))}
        </div>
      </Secao>

      <Secao chapeu="O que você recebe" titulo="Tudo o que está incluído por R$ 19,90">
        <div className="grid gap-5 md:grid-cols-2">
          {[
            {
              t: "E-book “21 Dias Mais Perto de Deus”",
              d: "Introdução, guia de uso e os 21 dias completos: tema, referência bíblica, reflexão, oração, pergunta e prática.",
            },
            {
              t: "Área de leitura online",
              d: "Acompanhe seu progresso, marque cada dia como concluído e volte aos dias anteriores quando quiser.",
            },
            {
              t: "Bônus: 7 Dias Para Continuar a Jornada",
              d: "Um mini-programa para o período seguinte, para que a prática não termine no dia 21.",
            },
            {
              t: "Checklist da Minha Rotina Espiritual",
              d: "Um apoio simples para manter oração, leitura, gratidão, silêncio e boas ações no dia a dia.",
            },
          ].map((i) => (
            <div key={i.t} className="card-soft p-6">
              <h3 className="text-xl">{i.t}</h3>
              <p className="mt-2 text-muted-foreground">{i.d}</p>
            </div>
          ))}
        </div>
      </Secao>

      <Secao id="conteudo" chapeu="Conheça os 21 dias" titulo="Cada dia tem um convite próprio">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {dias21.map((d) => (
            <div key={d.numero} className="card-soft p-5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs tracking-[0.18em] text-muted-foreground uppercase">
                  Dia {d.numero}
                </span>
                <span className="text-xs text-gold">{d.referencia}</span>
              </div>
              <h3 className="mt-2 text-lg">{d.tema}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{d.subtitulo}</p>
            </div>
          ))}
        </div>
      </Secao>

      <Secao chapeu="Bônus e complementos" titulo="Você pode ir além depois do dia 21">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              t: "7 Dias Para Continuar a Jornada",
              p: "Incluído",
              d: "Sete dias com reflexão, oração, pergunta e prática para consolidar o hábito.",
            },
            {
              t: "30 Dias de Oração",
              p: brl(PRECO_UPSELL_1),
              d: "Complemento opcional oferecido após a compra, com 30 dias completos de oração guiada.",
            },
            {
              t: "Diário de Gratidão e Reflexão",
              p: brl(PRECO_UPSELL_2),
              d: "Complemento opcional com 30 páginas de registro, 7 revisões semanais e retrospectiva.",
            },
          ].map((b) => (
            <div key={b.t} className="card-soft p-6">
              <span className="text-xs tracking-[0.18em] text-gold uppercase">{b.p}</span>
              <h3 className="mt-2 text-xl">{b.t}</h3>
              <p className="mt-2 text-muted-foreground">{b.d}</p>
            </div>
          ))}
        </div>
      </Secao>

      <section className="surface-deep">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
          <p className="text-xs tracking-[0.22em] text-gold uppercase">A campanha e a causa</p>
          <h2 className="mt-3 max-w-2xl text-3xl md:text-4xl">
            Sua compra também pode gerar impacto.
          </h2>
          <p className="mt-5 max-w-2xl opacity-90">
            Esta campanha destina 50% do lucro líquido das vendas para a causa informada nesta
            página, conforme os critérios publicados na política de transparência.
          </p>
          <p className="mt-4 max-w-2xl text-sm opacity-80">
            A compra do e-book é uma compra de produto digital, não uma doação. No checkout você
            pode, se quiser, adicionar uma contribuição voluntária para a causa — separada do preço
            do produto e registrada de forma independente. A opção padrão é nenhuma contribuição.
          </p>
          <Link
            to="/transparencia"
            className="mt-8 inline-block rounded-full border border-gold px-6 py-3 text-sm font-semibold text-gold transition hover:bg-gold hover:text-gold-foreground"
          >
            Ver a política de transparência
          </Link>
        </div>
      </section>

      <Secao chapeu="Perguntas frequentes" titulo="Dúvidas honestas, respostas diretas">
        <div className="grid gap-4 md:grid-cols-2">
          {faq.map((f) => (
            <div key={f.q} className="card-soft p-6">
              <h3 className="text-lg">{f.q}</h3>
              <p className="mt-2 text-muted-foreground">{f.a}</p>
            </div>
          ))}
        </div>
      </Secao>

      <SiteFooter />
      <div className="h-20 md:hidden" aria-hidden="true" />

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        <div className="flex gap-2">
          <Link
            to="/checkout"
            className="flex-1 rounded-full bg-primary py-3.5 text-center font-semibold text-primary-foreground"
          >
            COMEÇAR
          </Link>
          <Link
            to="/doacao"
            className="flex-1 rounded-full border border-cause py-3.5 text-center font-semibold text-cause shadow-soft"
          >
            DOE NEPAL
          </Link>
        </div>
      </div>
    </div>
  );
}
