/**
 * Catálogo da vitrine do checkout.
 *
 * Fonte única de verdade de nome, descrição, preço e disponibilidade.
 * O checkout (navegador) e as funções de pagamento (servidor) leem daqui,
 * então o preço nunca vem do navegador — só o id do produto escolhido.
 *
 * Estrutura preparada para, no futuro, ser carregada de uma tabela no banco
 * (painel administrativo) sem mudar o resto do checkout.
 */

export type ProdutoId = "21dias" | "caixinha";

export type ProdutoVitrine = {
  id: ProdutoId;
  nome: string;
  emoji: string;
  descricao: string;
  precoCentavos: number;
  ativo: boolean;
  /** Produtos liberados na área de membros quando o pagamento é confirmado. */
  libera: string[];
  ordem: number;
};

export const CATALOGO: Record<ProdutoId, ProdutoVitrine> = {
  "21dias": {
    id: "21dias",
    nome: "21 Dias Mais Perto de Deus",
    emoji: "📖",
    descricao:
      "Devocional digital com 21 dias de leitura, oração e reflexão — mais o bônus 7 Dias Para Continuar.",
    precoCentavos: 1990,
    ativo: true,
    libera: ["21dias", "bonus7"],
    ordem: 1,
  },
  caixinha: {
    id: "caixinha",
    nome: "Caixinha Café com Jesus",
    emoji: "☕",
    descricao:
      "Kit digital para imprimir e montar em casa: molde da caixinha, cartões de mensagens, reflexões de fé e guia de montagem.",
    precoCentavos: 1190,
    ativo: true,
    libera: ["caixinha"],
    ordem: 2,
  },
};

export const PRODUTOS_VITRINE = Object.values(CATALOGO)
  .filter((p) => p.ativo)
  .sort((a, b) => a.ordem - b.ordem);

export const IDS_PRODUTOS = ["21dias", "caixinha"] as const;

export function precoCentavos(ids: ProdutoId[]) {
  return ids.reduce((soma, id) => soma + (CATALOGO[id]?.precoCentavos ?? 0), 0);
}

export function liberadosPor(ids: string[]) {
  const set = new Set<string>();
  for (const id of ids) {
    for (const p of CATALOGO[id as ProdutoId]?.libera ?? []) set.add(p);
  }
  return [...set];
}
