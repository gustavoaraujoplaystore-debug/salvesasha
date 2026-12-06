import bettyFamilia from "@/assets/betty-familia.jpg.asset.json";
import bettyHospital from "@/assets/betty-hospital.jpg.asset.json";
import bettySorriso from "@/assets/betty-sorriso.jpg.asset.json";
import shamilaCartaz from "@/assets/shamila-cartaz.jpg.asset.json";
import shamilaMae from "@/assets/shamila-mae.jpg.asset.json";
import yuriiHospital from "@/assets/yurii-hospital.jpg.asset.json";
import yuriiSmile from "@/assets/yurii-smile.webp.asset.json";
import { valorSugeridoNaMoedaCampanha, type MoedaCampanha } from "./moedas";

/** As três crianças apoiadas pelo site. */
export type CampanhaId = "scarlett" | "betty" | "shamila";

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
  angariado: number;
  meta: number;
  doadores: number;
};

const DOMINIO = "https://www.21diascomdeus.life";

export const CRIANCAS: Record<CampanhaId, Crianca> = {
  scarlett: {
    id: "scarlett",
    nome: "Scarlett",
    chavePedido: "nepal",
    url: `${DOMINIO}/donate`,
    foto: { url: yuriiSmile.url },
    fotoAlt: { pt: "A Scarlett a sorrir", en: "Scarlett smiling" },
    necessidade: {
      pt: "Cirurgias de reconstrução e reabilitação na Ucrânia",
      en: "Reconstruction surgery and rehabilitation in Ukraine",
    },
    hero: { url: yuriiHospital.url },
    heroAlt: { pt: "A Scarlett a receber cuidados no hospital", en: "Scarlett receiving care in the hospital" },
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
    url: `${DOMINIO}/donate2`,
    foto: { url: bettySorriso.url },
    fotoAlt: { pt: "A Betty a sorrir", en: "Betty smiling" },
    necessidade: {
      pt: "Neuroblastoma em fase 4 — tratamento em Barcelona",
      en: "Stage 4 neuroblastoma — treatment in Barcelona",
    },
    hero: { url: bettyHospital.url },
    heroAlt: { pt: "A Betty a descansar na cama do hospital", en: "Betty resting in her hospital bed" },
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
    url: `${DOMINIO}/donate3`,
    foto: { url: shamilaCartaz.url },
    fotoAlt: { pt: "A Shamila com um cartaz escrito à mão", en: "Shamila holding a handwritten sign" },
    necessidade: {
      pt: "Epidermólise bolhosa — pensos e cuidados diários",
      en: "Epidermolysis bullosa — daily dressings and care",
    },
    hero: { url: shamilaMae.url },
    heroAlt: { pt: "A Shamila com a mãe", en: "Shamila with her mother" },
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
export function outrasCriancas(atual: CampanhaId): [Crianca, Crianca] {
  const lista = (Object.keys(CRIANCAS) as CampanhaId[])
    .filter((id) => id !== atual)
    .map((id) => CRIANCAS[id]);
  const [primeira, segunda] = lista;
  if (!primeira || !segunda) throw new Error("Faltam crianças na lista de ofertas.");
  return [primeira, segunda];
}

/** Percentagem da meta já atingida, entre 0 e 100. */
export function percentagemMeta(crianca: Crianca) {
  if (crianca.meta <= 0) return 0;
  return Math.min(100, Math.round((crianca.angariado / crianca.meta) * 100));
}
