import { campanhaDoUtm } from './produto-gorjeta';
/** Attribution for private transaction notices; never infer a visitor's country from currency. */
export function codigoPaisNotificacao(codigo: unknown): string | null {
  if (typeof codigo !== 'string') return null;
  const pais = codigo.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(pais) || pais === 'XX' || pais === 'T1') return null;
  return pais;
}

export function dadosNotificacao(raw: unknown, utm: string | null) {
  const payload = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? raw as Record<string, unknown> : {};
  const origem = typeof payload['campanha'] === 'string' ? payload['campanha'] : '';
  const chave = (origem || campanhaDoUtm(utm) || '').replace(/-oferta.*$/, '');
  const nomes: Record<string, string> = { nepal: 'Scarlett', scarlett: 'Scarlett', betty: 'Betty', shamila: 'Shamila' };
  const campanha = nomes[chave] ?? (origem || null);
  const anuncio = utm?.trim() && campanhaDoUtm(utm) !== (origem || chave) ? utm.trim() : null;
  return { campanha, anuncio, pais: codigoPaisNotificacao(payload['pais_visitante']) };
}

export function nomePaisNotificacao(codigo: string | null): string {
  if (!codigo) return 'Não identificado';
  return `${new Intl.DisplayNames(['pt'], { type: 'region' }).of(codigo) ?? codigo} (${codigo})`;
}