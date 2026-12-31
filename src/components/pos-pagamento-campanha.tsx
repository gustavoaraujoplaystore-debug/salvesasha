import type { IdiomaCampanha, PaisCampanha } from "@/lib/pais-campanha";
import { useTraducaoCampanha } from "@/hooks/use-idioma-checkout";
import { useRef, useState } from "react";
import { CartaoForm, usePreviaPagamento, PreparandoPagamento, aquecerPagamento } from "@/components/cartao-form-lazy";
import { DoacaoAgradecimento } from "@/components/doacao-agradecimento";
import { OfertaOutrasCriancas, type EscolhaOferta } from "@/components/oferta-outras-criancas";
import { UpsellOutraCrianca } from "@/components/upsell-outra-crianca";
import { formatarCentavosCampanha, type MoedaCampanha } from "@/lib/moedas";
import { CRIANCAS, outrasCriancas, percentagemMeta, type CampanhaId, type Crianca } from "@/lib/ofertas-campanhas";
import { dispararPurchase } from "@/lib/purchase-track";

export type PagamentoOferta = {
  clientSecret: string;
  publishableKey: string;
  pedidoId: string;
  totalCentavos: number;
  moeda: MoedaCampanha;
};

type Props = {
  campanhaAtual: CampanhaId;
  moeda: MoedaCampanha;
  lang: IdiomaCampanha;
  pais: PaisCampanha;
  valorPagoCentavos: number;
  /** Quem a pessoa acabou de ajudar, na frase de agradecimento. */
  campanhaLabel: string;
  linkWhatsApp: string;
  onVoltar: () => void;
  /** Cria a cobrança da oferta: recebe centavos, a chave da página e quem recebe. */
  criarPagamento: (valorCentavos: number, campanha: string, ofertaPara?: string) => Promise<PagamentoOferta>;
};

type Etapa = "bump" | "upsell" | "fim";

/** Depois de pagar: order bump para outra criança e, a seguir, o upsell. */
export function PosPagamentoCampanha({
  campanhaAtual,
  moeda,
  lang,
  pais,
  valorPagoCentavos,
  campanhaLabel,
  linkWhatsApp,
  onVoltar,
  criarPagamento,
}: Props) {
  const { en, t, traduzir } = useTraducaoCampanha(moeda, lang);
  const outras = outrasCriancas(campanhaAtual);
  const [etapa, setEtapa] = useState<Etapa>("bump");
  const [beneficiarios, setBeneficiarios] = useState<CampanhaId[]>([]);
  const [ajudadas, setAjudadas] = useState<CampanhaId[]>([]);
  const [oferta, setOferta] = useState<PagamentoOferta | null>(null);
  const iniciando = useRef(false);
  const [preparando, setPreparando] = useState<number | null>(null);
  const ocupado = preparando !== null;
  const [destino, setDestino] = useState<Etapa>("upsell");
  const [erro, setErro] = useState<string | null>(null);

  /** A criança do upsell: a que a pessoa não ajudou; se ajudou as duas, a mais longe da meta. */
  function criancaUpsell() {
    const lista = outras.filter(c => !ajudadas.includes(c.id));
    const alvo = lista.sort((a,b) => (a.angariado === null ? 101 : percentagemMeta(a)) - (b.angariado === null ? 101 : percentagemMeta(b)))[0] ?? outras[0];
    return { alvo, alternativas: outras.filter(c => c.id !== alvo.id) };
  }

  async function iniciar(valorUnidades: number, campanha: string, paraOnde: Etapa, ofertaPara?: string) {
    if (iniciando.current) return;
    iniciando.current = true;
    setDestino(paraOnde);
    setPreparando(Math.round(valorUnidades * 100));
    aquecerPagamento();
    setErro(null);
    try {
      const pagamento = await criarPagamento(Math.round(valorUnidades * 100), campanha, ofertaPara);
      setOferta(pagamento);
    } catch {
      setErro(t("Não foi possível iniciar o pagamento. Tenta novamente.", "We couldn't start the payment. Please try again."));
    } finally {
      iniciando.current = false;
      setPreparando(null);
    }
  }

  async function aceitarBump(escolhas: EscolhaOferta[]) {
    const totalUnidades = escolhas.reduce((s, e) => s + e.valor, 0);
    setBeneficiarios(escolhas.map(e => e.id));
    const para = escolhas.map((e) => CRIANCAS[e.id]?.chavePedido ?? e.id).join("+");
    await iniciar(totalUnidades, `${CRIANCAS[campanhaAtual].chavePedido}-oferta-order-bump`, "upsell", para);
  }

  async function aceitarUpsell(valorUnidades: number, alvo: Crianca) {
    setBeneficiarios([alvo.id]);
    await iniciar(valorUnidades, `${CRIANCAS[campanhaAtual].chavePedido}-oferta-upsell`, "fim", alvo.chavePedido);
  }

  function pagamentoConcluido(pedidoId: string) {
    void dispararPurchase(pedidoId);
    setOferta(null);
    if (destino === "upsell") setAjudadas(beneficiarios);
    setEtapa(destino);
  }

  const agradecimento = (
    <DoacaoAgradecimento
      lang={lang}
      campanha={campanhaLabel}
      valorFormatado={formatarCentavosCampanha(valorPagoCentavos, moeda)}
      linkWhatsApp={linkWhatsApp}
      onVoltar={onVoltar}
    />
  );

  const previa = usePreviaPagamento(preparando, moeda, destino === "fim");
  const exibido = oferta ?? previa;

  if (preparando !== null && !exibido) {
    return <PreparandoPagamento titulo={t("Pagamento seguro", "Secure payment")} valor={formatarCentavosCampanha(preparando, moeda)} />;
  }

  if (exibido) {
    const mensal = destino === "fim";
    return (
      <div data-etapa className="mt-6 rounded-2xl border border-cause/25 bg-card p-5 shadow-[var(--shadow-cause)]">
        <h3 className="text-lg font-extrabold">{mensal ? t("Doação mensal", "Monthly donation") : t("Confirma o teu apoio extra", "Confirm your extra support")}</h3>
        <p className="mt-1 font-semibold">{beneficiarios.map(id => CRIANCAS[id].nome).join(", ")}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("Valor", "Amount")}: {formatarCentavosCampanha(exibido.totalCentavos, exibido.moeda)}
        </p>
        {mensal && <p className="mt-2 text-sm font-medium">{t("O mesmo valor será cobrado automaticamente todos os meses.", "The same amount will be charged automatically every month.")}</p>}
        <div className="mt-4">
          <CartaoForm moedaAntecipada={exibido.moeda} mensalAntecipado={mensal}
            confirmarMensal={mensal}
            lang={lang}
            pais={pais}
            clientSecret={exibido.clientSecret}
            publishableKey={exibido.publishableKey}
            pedidoId={exibido.pedidoId}
            totalCentavos={exibido.totalCentavos}
            valorFormatado={formatarCentavosCampanha(exibido.totalCentavos, exibido.moeda)}
            variant="cause"
            somenteLink
            mostrarCarteiras
            permitirPix={!mensal && exibido.moeda === "BRL"}
            onPago={pagamentoConcluido}
            onVoltar={() => {
              setOferta(null);
              setEtapa(destino === "fim" ? "upsell" : "bump");
            }}
          />
        </div>
      </div>
    );
  }

  if (etapa === "bump") {
    return (
      <>
        {agradecimento}
        <OfertaOutrasCriancas criancas={outras} moeda={moeda} onAvancar={(e) => void aceitarBump(e)} onRecusar={() => setEtapa("upsell")} />
        {erro ? <p className="mt-3 text-sm text-red-600">{erro}</p> : null}
      </>
    );
  }

  if (etapa === "upsell") {
    const { alvo, alternativas } = criancaUpsell();
    return (
      <>
        <UpsellOutraCrianca
          crianca={alvo}
          alternativas={alternativas}
          moeda={moeda}
          ocupado={ocupado}
          onEscolher={aceitarUpsell}
          onRecusar={() => setEtapa("fim")}
        />
        {erro ? <p className="mt-3 text-sm text-red-600">{erro}</p> : null}
      </>
    );
  }

  return agradecimento;
}
