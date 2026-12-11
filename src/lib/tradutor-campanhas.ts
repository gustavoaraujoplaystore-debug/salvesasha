/** Builds a render-time translator from exact strings and {0}-style patterns; never mutates payment values. */
export function criarTradutor(textos: Record<string, string>, padroes: readonly (readonly [string, string])[]) {
  const expressoes = padroes.map(([original, traducao]) => ({
    expressao: new RegExp('^' + original.split(/\{\d+\}/).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.*?)') + '$'),
    traducao,
  }));
  return (texto: string): string => {
    const exato = textos[texto];
    if (exato) return exato;
    for (const { expressao, traducao } of expressoes) {
      const partes = texto.match(expressao);
      if (partes) return traducao.replace(/\{(\d+)\}/g, (_, n: string) => partes[Number(n) + 1] ?? '');
    }
    return texto;
  };
}
