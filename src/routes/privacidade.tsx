import { createFileRoute } from "@tanstack/react-router";
import { Secao, SiteFooter, SiteHeader } from "@/components/site-chrome";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Política de privacidade — 21 Dias Mais Perto de Deus" },
      {
        name: "description",
        content:
          "Quais dados coletamos, por que coletamos, com quem compartilhamos e como exercer seus direitos pela LGPD.",
      },
      { property: "og:title", content: "Política de privacidade" },
      { property: "og:description", content: "Tratamento de dados pessoais conforme a LGPD." },
    ],
  }),
  component: Privacidade,
});

const blocos = [
  {
    t: "Dados coletados",
    d: "Nome e e-mail informados na compra; dados de transação fornecidos pelo provedor de pagamento (status, método, identificadores); parâmetros de origem da visita (utm_source, utm_medium, utm_campaign, utm_content, utm_term, utm_id e fbclid), quando presentes na URL.",
  },
  {
    t: "Dados que não coletamos",
    d: "Não armazenamos dados completos de cartão de crédito. Esses dados são tratados exclusivamente pelo provedor de pagamento em ambiente próprio.",
  },
  {
    t: "Finalidades",
    d: "Processar o pagamento, liberar e manter o acesso ao produto, prestar suporte, cumprir obrigações fiscais e medir a eficácia das campanhas de divulgação.",
  },
  {
    t: "Base legal",
    d: "Execução de contrato (entrega do produto), cumprimento de obrigação legal (fiscal) e legítimo interesse ou consentimento, conforme o caso, para medição de marketing.",
  },
  {
    t: "Compartilhamento",
    d: "Compartilhamos o mínimo necessário com: provedores de pagamento, provedor de hospedagem e banco de dados, ferramentas de mensuração de campanhas (Utmify e Zuptos) e plataformas de métricas de anúncios. Não vendemos dados pessoais.",
  },
  {
    t: "Cookies e mensuração",
    d: "Utilizamos cookies e identificadores de eventos para medir a jornada de compra e a eficácia dos anúncios. A Zuptos recebe os parâmetros de origem, um identificador aleatório do navegador e eventos de anúncio permitidos; não recebe dados digitados no checkout. Sem aceite de publicidade, ela fica bloqueada nas regiões que exigem consentimento, quando a localização não pode ser confirmada e quando o navegador envia Global Privacy Control. Você pode apagar os cookies ou recusar o rastreamento nas definições do navegador.",
  },
  {
    t: "Retenção",
    d: "Dados de compra são mantidos pelo prazo exigido pela legislação fiscal. Dados de contato são mantidos enquanto o acesso ao produto estiver ativo.",
  },
  {
    t: "Seus direitos",
    d: "Você pode solicitar confirmação de tratamento, acesso, correção, portabilidade, anonimização ou exclusão dos seus dados, bem como revogar consentimento, pelo canal de contato informado no e-mail de compra.",
  },
];

function Privacidade() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <Secao as="h1" chapeu="Legal" titulo="Política de privacidade">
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
