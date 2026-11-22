export type TentativaPagamento = {
  assinatura: string;
  chave: string;
};

/** Mantém a identidade da tentativa apenas enquanto os dados cobrados não mudarem. */
export function manterChaveDaTentativa(
  atual: TentativaPagamento | null,
  assinatura: string,
  novaChave: string,
): TentativaPagamento {
  return atual?.assinatura === assinatura ? atual : { assinatura, chave: novaChave };
}
