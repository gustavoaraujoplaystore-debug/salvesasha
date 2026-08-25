import { createFileRoute } from "@tanstack/react-router";
import { Secao, SiteFooter, SiteHeader } from "@/components/site-chrome";

export const Route = createFileRoute("/reembolso")({
  head: () => ({
    meta: [
      { title: "Política de reembolso — 21 Dias Mais Perto de Deus" },
      {
        name: "description",
        content:
          "Prazo de arrependimento de 7 dias, como solicitar reembolso e como funciona a devolução em Pix e cartão.",
      },
      { property: "og:title", content: "Política de reembolso" },
      { property: "og:description", content: "Reembolso em até 7 dias, conforme o CDC." },
    ],
  }),
  component: Reembolso,
});

const blocos = [
  {
    t: "Prazo de arrependimento",
    d: "Você pode solicitar o reembolso integral em até 7 dias corridos após a confirmação da compra, conforme o artigo 49 do Código de Defesa do Consumidor. Não é necessário justificar o motivo.",
  },
  {
    t: "Como solicitar",
    d: "Responda ao e-mail de confirmação da compra pedindo o reembolso, informando o e-mail usado na compra. A solicitação é registrada com data e hora.",
  },
  {
    t: "Prazo de devolução",
    d: "Pix: devolução em até 5 dias úteis na mesma chave de origem. Cartão: estorno solicitado em até 5 dias úteis, com prazo de exibição na fatura definido pela operadora, geralmente em até dois ciclos.",
  },
  {
    t: "Complementos opcionais",
    d: "Os complementos “30 Dias de Oração” e “Diário de Gratidão e Reflexão” seguem a mesma política, com prazo contado a partir da confirmação de cada compra.",
  },
  {
    t: "Contribuição voluntária",
    d: "Se você pediu reembolso dentro do prazo e havia adicionado uma contribuição voluntária, ela também é devolvida caso o valor ainda não tenha sido repassado à causa. Se já tiver sido repassado, informamos a data do repasse e o comprovante.",
  },
  {
    t: "Acesso após o reembolso",
    d: "Concluído o reembolso, o acesso ao conteúdo é encerrado. Pedimos que o material já baixado não continue a ser utilizado ou compartilhado.",
  },
];

function Reembolso() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <Secao as="h1" chapeu="Legal" titulo="Política de reembolso">
        <div className="grid max-w-4xl gap-5 md:grid-cols-2">
          {blocos.map((b) => (
            <div key={b.t} className="card-soft p-6">
              <h2 className="text-lg">{b.t}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{b.d}</p>
            </div>
          ))}
        </div>
      </Secao>
      <SiteFooter />
    </div>
  );
}
