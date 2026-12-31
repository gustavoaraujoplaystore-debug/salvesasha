import { LINKS_CAMPANHAS } from "./site-publico";
import { valorSugeridoNaMoedaCampanha, type MoedaCampanha } from "./moedas";

/** As crianças apoiadas pelo site. */
export type CampanhaId = "scarlett" | "betty" | "shamila" | "ayla";

export type Crianca = {
  id: CampanhaId;
  nome: string;
  /** Chave usada nos pedidos (e no pixel) para esta campanha. */
  chavePedido: string;
  /** Página onde a criança aparece, emURL absoluta para abrir em novo separador. */
  url: string;
  foto: { url: string };
  fotoAlt: { pt: string; en: string };
  necessidade: { pt: string; en: string };
  hero: { url: string };
  heroAlt: { pt: string; en: string };
  titulo: { pt: string; en: string };
  resumo: { pt: string; en: string };
  citacao: { pt: string; en: string };
  citacaoFonte: { pt: string; en: string };
  angariado: number | null;
  meta: number;
  doadores: number | null;
};

export const CRIANCAS: Record<CampanhaId, Crianca> = {
  ayla: {
    id: "ayla",
    nome: "Ayla",
    chavePedido: "ayla",
    url: LINKS_CAMPANHAS.ayla,
    foto: { url: "/media/ayla-en-v2.jpg" },
    fotoAlt: { pt: "Ayla", en: "Ayla" },
    hero: { url: "/media/ayla-en-v2.jpg" },
    heroAlt: { pt: "Ayla e sua mãe", en: "Ayla and her mother" },
    necessidade: { pt: "Gerador de energia e oxigênio de reserva", en: "Generator and backup oxygen" },
    titulo: { pt: "Ayla precisa de energia sem parar", en: "Ayla needs uninterrupted power" },
    resumo: {
      pt: "Ayla depende de aparelhos médicos em casa. Sua ajuda contribui para um gerador e cilindros de oxigênio de reserva.",
      en: "Ayla relies on medical equipment at home. Your donation helps fund a generator and backup oxygen cylinders.",
    },
    citacao: { pt: "“Por favor, se você puder doar qualquer valor, ajude a minha Ayla.”", en: "“Please, if you can donate any amount, help my Ayla.”" },
    citacaoFonte: { pt: "Mãe da Ayla", en: "Ayla’s mother" },
    angariado: null,
    meta: 23500,
    doadores: null,
  },
  scarlett: {
    id: "scarlett",
    nome: "Scarlett",
    chavePedido: "nepal",
    url: LINKS_CAMPANHAS.scarlett,
    foto: { url: "/media/scarlett-mini.webp" },
    fotoAlt: { pt: "A Scarlett a sorrir", en: "Scarlett smiling" },
    necessidade: {
      pt: "Cirurgias de reconstrução e reabilitação na Ucrânia",
      en: "Reconstruction surgery and rehabilitation in Ukraine",
    },
    hero: { url: "/media/scarlett-red.webp" },
    heroAlt: { pt: "Scarlett de camisola vermelha", en: "Scarlett in a red shirt" },
    titulo: { pt: "A Scarlett precisa de recuperar", en: "Scarlett needs to recover" },
    resumo: {
      pt: "A primeira operação foi gratuita. A recuperação não é: reabilitação, pensos e acompanhamento custam todos os meses.",
      en: "The first surgery was free. The recovery isn't: rehabilitation, dressings and follow-up cost every month.",
    },
    citacao: {
      pt: "“As cicatrizes dela não crescem com ela.”",
      en: "“Her scars don't grow with her.”",
    },
    citacaoFonte: { pt: "A história da Scarlett", en: "Scarlett's story" },
    angariado: 1131,
    meta: 2200,
    doadores: 21,
  },
  betty: {
    id: "betty",
    nome: "Betty",
    chavePedido: "betty",
    url: LINKS_CAMPANHAS.betty,
    foto: { url: "/media/betty-mini.webp" },
    fotoAlt: { pt: "A Betty a sorrir", en: "Betty smiling" },
    necessidade: {
      pt: "Neuroblastoma em fase 4 — tratamento em Barcelona",
      en: "Stage 4 neuroblastoma — treatment in Barcelona",
    },
    hero: { url: "/media/betty-portrait.webp" },
    heroAlt: { pt: "Retrato da Betty", en: "Portrait of Betty" },
    titulo: { pt: "A Betty precisa de chegar a Barcelona", en: "Betty needs to reach Barcelona" },
    resumo: {
      pt: "Tem 3 anos e um neuroblastoma em fase 4. O tratamento existe — o que falta é o transporte, o alojamento e os medicamentos em volta dele.",
      en: "She is 3 years old with stage 4 neuroblastoma. The treatment exists — what is missing is transport, lodging and the medicine around it.",
    },
    citacao: {
      pt: "“Cada dia sem tratamento é um dia que ela não recupera.”",
      en: "“Every day without treatment is a day she doesn't get back.”",
    },
    citacaoFonte: { pt: "A história da Betty", en: "Betty's story" },
    angariado: 300,
    meta: 2200,
    doadores: 12,
  },
  shamila: {
    id: "shamila",
    nome: "Shamila",
    chavePedido: "shamila",
    url: LINKS_CAMPANHAS.shamila,
    foto: { url: "/media/shamila-mini.webp" },
    fotoAlt: { pt: "A Shamila com um cartaz escrito à mão", en: "Shamila holding a handwritten sign" },
    necessidade: {
      pt: "Epidermólise bolhosa — pensos e cuidados diários",
      en: "Epidermolysis bullosa — daily dressings and care",
    },
    hero: { url: "/media/shamila-rest.webp" },
    heroAlt: { pt: "Shamila com o seu peluche", en: "Shamila with her soft toy" },
    titulo: { pt: "A Shamila precisa de pensos todos os dias", en: "Shamila needs dressings every day" },
    resumo: {
      pt: "Nasceu com epidermólise bolhosa. Até uma manga a roçar deixa bolha. O teu donativo ajuda a ter pensos limpos prontos para a próxima troca.",
      en: "She was born with epidermolysis bullosa. Even a sleeve rubbing leaves a blister. Your donation helps keep clean dressings ready for the next change.",
    },
    citacao: {
      pt: "“Dá-lhe conforto nos momentos difíceis, força para enfrentar cada novo dia.”",
      en: "“Give her comfort in the hard moments, strength to face each new day.”",
    },
    citacaoFonte: { pt: "A nossa oração pela Shamila", en: "Our prayer for Shamila" },
    angariado: 8350,
    meta: 25000,
    doadores: 187,
  },
};

/** Botões de valor do order bump, na moeda local. */
export const VALORES_OFERTA = [20, 30, 50];

/** Botões de valor do upsell, com o que cada um paga. */
export const VALORES_UPSELL: { valor: number; dias: { pt: string; en: string } }[] = [
  { valor: 15, dias: { pt: "1 DIA", en: "1 DAY" } },
  { valor: 25, dias: { pt: "3 DIAS", en: "3 DAYS" } },
  { valor: 50, dias: { pt: "1 SEMANA", en: "1 WEEK" } },
];

/** O valor redondo apresentado e cobrado na moeda da pessoa. */
export function valorOferta(valor: number, moeda: MoedaCampanha) {
  return valorSugeridoNaMoedaCampanha(valor, moeda);
}

/** As outras crianças: nunca a da página em que a pessoa está. */
export function outrasCriancas(atual: CampanhaId): [Crianca, Crianca, Crianca] {
  const lista = (["scarlett", "betty", "shamila", "ayla"] as const)
    .filter((id) => id !== atual)
    .map((id) => CRIANCAS[id]);
  const [primeira, segunda, terceira] = lista;
  if (!primeira || !segunda || !terceira) throw new Error("Faltam crianças na lista de ofertas.");
  return [primeira, segunda, terceira];
}

/** Percentagem da meta já atingida, entre 0 e 100. */
export function percentagemMeta(crianca: Crianca) {
  if (crianca.angariado === null || crianca.meta <= 0) return 0;
  return Math.min(100, Math.round((crianca.angariado / crianca.meta) * 100));
}
