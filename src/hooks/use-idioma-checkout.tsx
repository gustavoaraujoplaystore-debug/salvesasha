import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { detectarMoedaCampanha } from '@/lib/pagamentos.functions';
import { localizacaoCheckout } from '@/lib/idioma-checkout';
import type { MoedaCampanha } from '@/lib/moedas';
import { textosCheckout, textosCheckoutPortugal } from '@/lib/textos-checkout';
import { idiomaTraduzido, idiomaDoIdioma, paisDoIdioma, moedaDoPais, type PaisCampanha, type IdiomaCampanha } from '@/lib/pais-campanha';
import { traduzirCampanha, usaTextoIngles } from '@/lib/traducao-campanhas';

type LocalCheckout = { moeda: MoedaCampanha; pais: PaisCampanha; idioma: IdiomaCampanha };
const Contexto = createContext<LocalCheckout & { pronto: boolean }>({ moeda: 'BRL', pais: 'BR', idioma: 'pt-PT', pronto: false });
/** `inicial` comes from the server render; without it the browser asks after loading. */
export function IdiomaCheckoutProvider({ children, inicial }: { children: ReactNode; inicial?: LocalCheckout | null }) {
  const detectar = useServerFn(detectarMoedaCampanha);
  const [moeda, setMoeda] = useState<MoedaCampanha>(inicial?.moeda ?? 'BRL');
  const [pais, setPais] = useState<PaisCampanha>(inicial?.pais ?? 'BR');
  const [idioma, setIdioma] = useState<IdiomaCampanha>(inicial?.idioma ?? 'pt-PT');
  const [pronto, setPronto] = useState(Boolean(inicial));
  useEffect(() => {
    if (inicial) return;
    let ativo = true;
    const idiomasNavegador = navigator.languages?.length ? navigator.languages : [navigator.language];
    const paisFallback = paisDoIdioma(idiomasNavegador);
    const idiomaFallback = idiomaDoIdioma(idiomasNavegador);
    const fallback = moedaDoPais(paisFallback);
    detectar({ data: { fallback, paisFallback } }).then(r => { if (ativo) { setMoeda(r.moeda); setPais(r.pais); setIdioma(r.idioma); } })
      .catch(() => { if (ativo) { setMoeda(fallback); setPais(paisFallback); setIdioma(idiomaFallback); } })
      .finally(() => { if (ativo) setPronto(true); });
    return () => { ativo = false; };
  }, [detectar, inicial]);
  useEffect(() => {
    if (!pronto) return;
    const anterior = document.documentElement.lang;
    const idiomaLocal = localizacaoCheckout(moeda, pais, idioma).idioma;
    document.documentElement.lang = idiomaLocal === 'pt-PT' && moeda === 'BRL' ? 'pt-BR' : idiomaLocal;
    return () => { document.documentElement.lang = anterior; };
  }, [moeda, pais, idioma, pronto]);
  return <Contexto.Provider value={{ moeda, pais, idioma, pronto }}><div hidden={!pronto}>{children}</div></Contexto.Provider>;
}
export function useIdiomaCheckout() {
  const { moeda, pais: paisDetetado, idioma: idiomaDetetado, pronto } = useContext(Contexto);
  const { idioma, pais } = localizacaoCheckout(moeda, paisDetetado, idiomaDetetado);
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
  const local = localizacaoCheckout(moeda, contexto.pais, contexto.idioma);
  const lang = idioma ?? (local.idioma === 'pt' ? 'pt-PT' : local.idioma);
  const en = usaTextoIngles(lang);
  const traduzir = (texto: string) => traduzirCampanha(lang, texto);
  return { en, lang, pais: local.pais, pronto: contexto.pronto, moedaContexto: contexto.moeda, traduzir, t: (pt: string, ingles: string) => traduzir(en ? ingles : pt) };
}
