/**
 * Nome interno dos pagamentos das campanhas. Os registos antigos usavam outro
 * nome; as leituras aceitam os dois até os registos antigos serem convertidos,
 * e tudo o que é gravado ou mostrado usa «gorjeta».
 */
export const PRODUTO_GORJETA = "gorjeta";
const PRODUTO_ANTIGO = "doacao";

export function ehGorjeta(produto: string | null | undefined) {
  return produto === PRODUTO_GORJETA || produto === PRODUTO_ANTIGO;
}

/** Nome a gravar ou mostrar: o nome antigo passa a «gorjeta». */
export function nomeProduto<T extends string>(produto: T): Exclude<T, "doacao"> | "gorjeta" {
  return (ehGorjeta(produto) ? PRODUTO_GORJETA : produto) as Exclude<T, "doacao"> | "gorjeta";
}

/** Endereço de reserva gravado quando a pessoa ainda não indicou email. */
export function emailDeReserva() {
  return `anonimo-${crypto.randomUUID()}@${PRODUTO_GORJETA}.sem-email`;
}

export function ehEmailDeReserva(email: string) {
  return email.endsWith(`@${PRODUTO_GORJETA}.sem-email`) || email.endsWith(`@${PRODUTO_ANTIGO}.sem-email`);
}

/** Campanha de anúncio gravada por omissão, quando o link não traz nenhuma. */
export function utmDaCampanha(campanha: string) {
  return `${PRODUTO_GORJETA}-${campanha}`;
}

/** Devolve a campanha de um valor gravado por omissão (novo ou antigo), ou null. */
export function campanhaDoUtm(utm: string | null | undefined) {
  for (const prefixo of [`${PRODUTO_GORJETA}-`, `${PRODUTO_ANTIGO}-`]) {
    if (utm?.startsWith(prefixo)) return utm.slice(prefixo.length);
  }
  return null;
}
