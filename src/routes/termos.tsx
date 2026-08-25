import { createFileRoute } from "@tanstack/react-router";
import { PRECO_PRINCIPAL, brl, Secao, SiteFooter, SiteHeader } from "@/components/site-chrome";

export const Route = createFileRoute("/termos")({
  head: () => ({
    meta: [
      { title: "Termos de uso — 21 Dias Mais Perto de Deus" },
      {
        name: "description",
        content: "Condições de uso, licença de conteúdo e regras de acesso ao produto digital.",
      },
      { property: "og:title", content: "Termos de uso" },
      { property: "og:description", content: "Condições de uso do produto digital." },
    ],
  }),
  component: Termos,
});

const blocos = [
  {
    t: "1. Objeto",
    d: `Estes termos regulam a compra e o uso do produto digital "21 Dias Mais Perto de Deus", vendido por ${brl(PRECO_PRINCIPAL)}, e de seus complementos opcionais.`,
  },
  {
    t: "2. Natureza do produto",
    d: "O produto é digital, entregue por acesso online, sem envio físico. A compra não constitui doação nem contribuição a qualquer entidade.",
  },
  {
    t: "3. Acesso",
    d: "O acesso é liberado após a confirmação efetiva do pagamento pelo provedor. Pagamentos pendentes não liberam acesso até a confirmação.",
  },
  {
    t: "4. Licença de uso",
    d: "É concedida licença pessoal e intransferível de uso. É vedada a revenda, redistribuição, cópia comercial ou publicação do conteúdo, no todo ou em parte.",
  },
  {
    t: "5. Conteúdo bíblico",
    d: "As referências bíblicas indicadas no material são reais e devem ser lidas na Bíblia ou aplicativo de preferência do usuário. Reproduções literais de texto bíblico, quando houver, seguem tradução com licença apropriada e são devidamente atribuídas.",
  },
  {
    t: "6. Limites e responsabilidade",
    d: "O material é um recurso de reflexão e devoção pessoal. Não substitui aconselhamento pastoral, psicológico, médico ou profissional, e não garante resultados espirituais, emocionais, financeiros ou de saúde.",
  },
  {
    t: "7. Contribuição voluntária",
    d: "A contribuição para a causa é opcional, escolhida pelo comprador, registrada separadamente do valor do produto e regida pela política publicada na página de transparência.",
  },
  {
    t: "8. Alterações",
    d: "Estes termos podem ser atualizados. A versão vigente é sempre a publicada nesta página, com data de atualização.",
  },
  {
    t: "9. Foro e contato",
    d: "Aplica-se a legislação brasileira, incluindo o Código de Defesa do Consumidor. O canal de contato para dúvidas e solicitações é informado no e-mail de confirmação da compra.",
  },
];

function Termos() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <Secao as="h1" chapeu="Legal" titulo="Termos de uso">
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
