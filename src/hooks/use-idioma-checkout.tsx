import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { detectarMoedaCampanha } from '@/lib/pagamentos.functions';
import { localizacaoCheckout } from '@/lib/idioma-checkout';
import type { MoedaCampanha } from '@/lib/moedas';
import { textosCheckout, textosCheckoutPortugal } from '@/lib/textos-checkout';
import { idiomaTraduzido, paisDoIdioma, moedaDoPais, type PaisCampanha, type IdiomaCampanha } from '@/lib/pais-campanha';
import { traduzirCampanha, usaTextoIngles } from '@/lib/traducao-campanhas';

const Contexto = createContext<{ moeda: MoedaCampanha; pais: PaisCampanha; pronto: boolean }>({ moeda: 'BRL', pais: 'BR', pronto: false });
/** `inicial` comes from the server render; without it the browser asks after loading. */
export function IdiomaCheckoutProvider({ children, inicial }: { children: ReactNode; inicial?: { moeda: MoedaCampanha; pais: PaisCampanha } | null }) {
  const detectar = useServerFn(detectarMoedaCampanha);
  const [moeda, setMoeda] = useState<MoedaCampanha>(inicial?.moeda ?? 'BRL');
  const [pais, setPais] = useState<PaisCampanha>(inicial?.pais ?? 'BR');
  const [pronto, setPronto] = useState(Boolean(inicial));
  useEffect(() => {
    if (inicial) return;
    let ativo = true;
    const paisFallback = paisDoIdioma(navigator.languages?.length ? navigator.languages : [navigator.language]);
    const fallback = moedaDoPais(paisFallback);
    detectar({ data: { fallback, paisFallback } }).then(r => { if (ativo) { setMoeda(r.moeda); setPais(r.pais); } })
      .catch(() => { if (ativo) { setMoeda(fallback); setPais(paisFallback); } })
      .finally(() => { if (ativo) setPronto(true); });
    return () => { ativo = false; };
  }, [detectar, inicial]);
  useEffect(() => {
    if (!pronto) return;
    const anterior = document.documentElement.lang;
    document.documentElement.lang = moeda === 'BRL' ? 'pt-BR' : localizacaoCheckout(moeda, pais).idioma;
    return () => { document.documentElement.lang = anterior; };
  }, [moeda, pais, pronto]);
  return <Contexto.Provider value={{ moeda, pais, pronto }}><div hidden={!pronto}>{children}</div></Contexto.Provider>;
}
export function useIdiomaCheckout() {
  const { moeda, pais: paisDetetado, pronto } = useContext(Contexto);
  const { idioma, pais } = localizacaoCheckout(moeda, paisDetetado);
  const en = idioma === 'en';
  return { moeda, pronto, lang: idioma, pais, en, t: (texto: string) => idiomaTraduzido(idioma) ? traduzirCampanha(idioma, textosCheckout[texto] ?? texto) : en ? textosCheckout[texto] ?? texto : moeda === 'EUR' ? textosCheckoutPortugal[texto] ?? texto : texto };
}

/** Starting currency for a campaign page, already known on the first render when the server resolved it. */
export function useLocalInicial() {
  const { moeda, pronto } = useContext(Contexto);
  return { moeda: pronto ? moeda : 'EUR' as MoedaCampanha, pronto };
}

export function useTraducaoCampanha(moeda: MoedaCampanha, idioma?: IdiomaCampanha) {
  const contexto = useContext(Contexto);
  const local = localizacaoCheckout(moeda, contexto.pais);
  const lang = idioma ?? (local.idioma === 'pt' ? 'pt-PT' : local.idioma);
  const en = usaTextoIngles(lang);
  const traduzir = (texto: string) => traduzirCampanha(lang, texto);
  return { en, lang, pais: local.pais, pronto: contexto.pronto, moedaContexto: contexto.moeda, traduzir, t: (pt: string, ingles: string) => traduzir(en ? ingles : pt) };
}
