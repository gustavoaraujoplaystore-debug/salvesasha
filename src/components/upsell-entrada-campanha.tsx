import { useTraducaoCampanha } from "@/hooks/use-idioma-checkout";
import { useRef, useState } from "react";
import { CartaoForm, usePreviaPagamento, PreparandoPagamento, aquecerPagamento } from "@/components/cartao-form-lazy";
import { UpsellOutraCrianca } from "@/components/upsell-outra-crianca";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DoacaoAgradecimento } from "@/components/doacao-agradecimento";
import { CRIANCAS, outrasCriancas, type Crianca, type CampanhaId } from "@/lib/ofertas-campanhas";
import { formatarCentavosCampanha, type MoedaCampanha } from "@/lib/moedas";
import { localizacaoCheckout } from "@/lib/idioma-checkout";
import { dispararPurchase } from "@/lib/purchase-track";
import type { PagamentoOferta } from "@/components/pos-pagamento-campanha";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campanhaAtual: CampanhaId;
  moeda: MoedaCampanha;
  criarPagamento: (valor: number, campanha: string, ofertaPara?: string) => Promise<PagamentoOferta>;
};

/** An optional invitation, not an acknowledgement of an unpaid original donation. */
export function UpsellEntradaCampanha({ open, onOpenChange, campanhaAtual, moeda, criarPagamento }: Props) {
  const [inicial, ...alternativas] = outrasCriancas(campanhaAtual);
  const [alvo, setAlvo] = useState(inicial);
  const [pagamento, setPagamento] = useState<PagamentoOferta | null>(null);
  const [pago, setPago] = useState(false);
  const [preparando, setPreparando] = useState<number | null>(null);
  const ocupado = preparando !== null;
  const ocupadoRef = useRef(false);
  const [erro, setErro] = useState(false);
  const { en, t, traduzir, lang, pais } = useTraducaoCampanha(moeda);

  async function escolher(valor: number, escolhida: Crianca) {
    if (ocupadoRef.current) return;
    ocupadoRef.current = true;
    setAlvo(escolhida);
    setPreparando(Math.round(valor * 100));
    aquecerPagamento();
    setErro(false);
    try {
      setPagamento(await criarPagamento(Math.round(valor * 100), `${CRIANCAS[campanhaAtual].chavePedido}-oferta-upsell`, escolhida.chavePedido));
    } catch {
      setErro(true);
    } finally {
      ocupadoRef.current = false;
      setPreparando(null);
    }
  }

  const previa = usePreviaPagamento(preparando, moeda, true);
  const exibido = pagamento ?? previa;

  return (
    <Dialog open={open} onOpenChange={(novo) => { if (!ocupadoRef.current) onOpenChange(novo); }}>
      <DialogContent data-checkout closeLabel={t("Fechar", "Close")} className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-lg bg-card p-4">
        <DialogTitle className="pr-8">{t("Ajudar outra criança", "Help another child")}</DialogTitle>
        <DialogDescription>{t("Se quiseres, podes apoiar esta história também.", "If you wish, you can support this story too.")}</DialogDescription>
        {preparando !== null && !exibido ? (
          <PreparandoPagamento titulo={t("Pagamento seguro", "Secure payment")} valor={formatarCentavosCampanha(preparando, moeda)} />
        ) : exibido ? pago ? (
          <DoacaoAgradecimento lang={lang} campanha={alvo.nome} valorFormatado={formatarCentavosCampanha(exibido.totalCentavos, exibido.moeda)} linkWhatsApp={`https://wa.me/?text=${encodeURIComponent(alvo.url)}`} onVoltar={() => onOpenChange(false)} />
        ) : (
          <div>
            <p className="font-semibold">{alvo.nome} · {t("Doação mensal", "Monthly donation")} · {formatarCentavosCampanha(exibido.totalCentavos, exibido.moeda)}</p>
            <p className="mb-4 mt-1 text-sm">{t("O mesmo valor será cobrado automaticamente todos os meses.", "The same amount will be charged automatically every month.")}</p>
            <CartaoForm moedaAntecipada={exibido.moeda} mensalAntecipado={true} confirmarMensal clientSecret={exibido.clientSecret} publishableKey={exibido.publishableKey} pedidoId={exibido.pedidoId} totalCentavos={exibido.totalCentavos} valorFormatado={formatarCentavosCampanha(exibido.totalCentavos, exibido.moeda)} lang={lang} pais={pais} variant="cause" somenteLink mostrarCarteiras onPago={(pedidoId) => { void dispararPurchase(pedidoId); setPago(true); }} onVoltar={() => setPagamento(null)} />
          </div>
        ) : (
          <UpsellOutraCrianca crianca={alvo} alternativas={[inicial, ...alternativas].filter(c => c.id !== alvo.id)} moeda={moeda} onEscolher={escolher} onRecusar={() => onOpenChange(false)} ocupado={ocupado} jaAjudou={false} />
        )}
        {erro && <div role="alert" className="text-sm text-destructive">{t("Não foi possível iniciar o pagamento. Tenta novamente.", "We couldn't start the payment. Please try again.")}<Button variant="ghost" onClick={() => setErro(false)}>{t("Fechar", "Dismiss")}</Button></div>}
      </DialogContent>
    </Dialog>
  );
}