import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { detectarMoedaCampanha } from '@/lib/pagamentos.functions';
import { localizacaoCheckout, moedaDoIdioma } from '@/lib/idioma-checkout';
import type { MoedaCampanha } from '@/lib/moedas';
import { textosCheckout, textosCheckoutPortugal } from '@/lib/textos-checkout';

const Contexto = createContext<MoedaCampanha>('BRL');
export function IdiomaCheckoutProvider({ children }: { children: ReactNode }) {
  const detectar = useServerFn(detectarMoedaCampanha);
  const [moeda, setMoeda] = useState<MoedaCampanha>('BRL');
  const [pronto, setPronto] = useState(false);
  useEffect(() => {
    let ativo = true;
    const fallback = moedaDoIdioma(navigator.languages?.length ? navigator.languages : [navigator.language]);
    detectar({ data: { fallback } }).then(r => { if (ativo) setMoeda(r.moeda); })
      .catch(() => { if (ativo) setMoeda(fallback); })
      .finally(() => { if (ativo) setPronto(true); });
    return () => { ativo = false; };
  }, [detectar]);
  useEffect(() => {
    if (!pronto) return;
    const anterior = document.documentElement.lang;
    document.documentElement.lang = moeda === 'BRL' ? 'pt-BR' : localizacaoCheckout(moeda).idioma;
    return () => { document.documentElement.lang = anterior; };
  }, [moeda, pronto]);
  return <Contexto.Provider value={moeda}><div hidden={!pronto}>{children}</div></Contexto.Provider>;
}
export function useIdiomaCheckout() {
  const moeda = useContext(Contexto);
  const { idioma, pais } = localizacaoCheckout(moeda);
  const en = idioma === 'en';
  return { lang: idioma, pais, en, t: (texto: string) => en ? textosCheckout[texto] ?? texto : moeda === 'EUR' ? textosCheckoutPortugal[texto] ?? texto : texto };
}
