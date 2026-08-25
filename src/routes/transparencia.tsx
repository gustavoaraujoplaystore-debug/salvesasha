import { createFileRoute } from "@tanstack/react-router";
import { PRECO_PRINCIPAL, brl, Secao, SiteFooter, SiteHeader } from "@/components/site-chrome";

export const Route = createFileRoute("/transparencia")({
  head: () => ({
    meta: [
      { title: "Transparência da campanha — 21 Dias Mais Perto de Deus" },
      {
        name: "description",
        content:
          "Política de destinação de recursos, critérios de cálculo do lucro líquido e prestação de contas da campanha.",
      },
      { property: "og:title", content: "Transparência da campanha" },
      {
        property: "og:description",
        content: "Como os recursos da campanha são calculados, separados e destinados.",
      },
    ],
  }),
  component: Transparencia,
});

function Transparencia() {
  return (
    <div className="min-h-screen">
      <SiteHeader />

      <Secao as="h1" chapeu="Transparência" titulo="Como os recursos desta campanha são tratados">
        <div className="max-w-3xl space-y-4 text-muted-foreground">
          <p>
            Esta página existe para que qualquer pessoa possa entender, antes de comprar, o que
            acontece com o dinheiro desta campanha. Nenhum número aqui é estimado, projetado ou
            ilustrativo: os valores só são publicados depois de apurados.
          </p>
          <p>
            A compra do e-book <strong>não é uma doação</strong>. Você paga {brl(PRECO_PRINCIPAL)}{" "}
            por um produto digital e recebe o produto. A contribuição voluntária para a causa é
            outra coisa: é opcional, aparece separada no checkout, vem desmarcada por padrão e é
            registrada em uma linha contábil própria.
          </p>
        </div>
      </Secao>

      <Secao chapeu="Política" titulo="Política de destinação de recursos">
        <div className="grid max-w-4xl gap-5 md:grid-cols-2">
          {[
            {
              t: "1. Receita do produto",
              d: "Todo valor pago pelo e-book é registrado como product_amount. É receita de venda de produto digital.",
            },
            {
              t: "2. Contribuições voluntárias",
              d: "Registradas como donation_amount, separadamente do produto. 100% do valor das contribuições voluntárias é destinado à causa, sem dedução de custos operacionais da campanha.",
            },
            {
              t: "3. Cálculo do lucro líquido",
              d: "Lucro líquido = receita do produto − taxas de pagamento (Pix/cartão) − impostos aplicáveis − custos diretos da campanha (hospedagem, ferramentas, mídia). Os custos são documentados por nota ou comprovante.",
            },
            {
              t: "4. Destinação",
              d: "50% do lucro líquido das vendas é destinado à causa informada nesta página, conforme estes critérios. Os outros 50% custeiam a continuidade do projeto e do conteúdo.",
            },
            {
              t: "5. Periodicidade",
              d: "A apuração é mensal, considerando o mês fechado, com repasse após o prazo de reembolso e de eventuais estornos.",
            },
            {
              t: "6. Prestação de contas",
              d: "Após cada apuração mensal, esta página publica: total vendido, total de contribuições, custos deduzidos, lucro líquido, valor repassado e comprovante do repasse.",
            },
          ].map((i) => (
            <div key={i.t} className="card-soft p-6">
              <h3 className="text-lg">{i.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{i.d}</p>
            </div>
          ))}
        </div>
      </Secao>

      <Secao chapeu="A causa" titulo="Instituição beneficiada">
        <div className="card-soft max-w-3xl p-6">
          <p className="text-muted-foreground">
            A instituição beneficiada, seu CNPJ e a descrição do trabalho apoiado serão publicados
            aqui antes do início das vendas. Enquanto essa informação não estiver confirmada e
            documentada, este espaço permanece explicitamente em branco — preferimos não publicar
            nada a publicar algo não verificado.
          </p>
        </div>
      </Secao>

      <Secao chapeu="Números" titulo="Prestação de contas">
        <div className="card-soft max-w-3xl overflow-x-auto p-6">
          <table className="w-full text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th className="pb-3">Período</th>
                <th className="pb-3">Vendas</th>
                <th className="pb-3">Contribuições</th>
                <th className="pb-3">Lucro líquido</th>
                <th className="pb-3">Repassado</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-border">
                <td className="py-4 text-muted-foreground" colSpan={5}>
                  Nenhum período apurado ainda. A campanha ainda não iniciou as vendas, portanto não
                  há valores a divulgar. O primeiro relatório será publicado após o primeiro mês
                  fechado de vendas.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Secao>

      <SiteFooter />
    </div>
  );
}
