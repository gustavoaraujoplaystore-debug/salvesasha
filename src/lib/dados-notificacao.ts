import { campanhaDoUtm } from './produto-gorjeta';

export function tipoOfertaDaCampanha(campanha: string): 'order_bump' | 'upsell' | null {
  if (campanha.endsWith('-oferta-order-bump')) return 'order_bump';
  if (campanha.endsWith('-oferta-upsell')) return 'upsell';
  return null;
}

/** Old extra payments have no reliable distinction between bump and upsell. */
export function ofertaNotificacao(raw: unknown) {
  const payload = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? raw as Record<string, unknown> : {};
  const campanha = typeof payload['campanha'] === 'string' ? payload['campanha'] : '';
  const tipo = payload['oferta_tipo'] === 'order_bump' || payload['oferta_tipo'] === 'upsell'
    ? payload['oferta_tipo'] : tipoOfertaDaCampanha(campanha);
  const nomes: Record<string, string> = { nepal: 'Scarlett', scarlett: 'Scarlett', betty: 'Betty', shamila: 'Shamila' };
  const destinatarios = typeof payload['oferta_para'] === 'string'
    ? payload['oferta_para'].split('+').filter(Boolean).map((chave) => nomes[chave] ?? chave) : [];
  return { tipo, adicional: Boolean(tipo || destinatarios.length || campanha.includes('-oferta')), destinatarios };
}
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