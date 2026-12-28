import { campanhaDoUtm } from './produto-gorjeta';

/** Only provider error codes are exposed; never forward card data or raw error objects. */
export function recusaNotificacao(raw: unknown) {
  const payload = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? raw as Record<string, unknown> : {};
  const erro = payload['ultimo_erro'];
  const detalhes = erro && typeof erro === 'object' && !Array.isArray(erro)
    ? erro as Record<string, unknown> : {};
  const codigoSeguro = (valor: unknown) => typeof valor === 'string' && /^[a-z_]{1,80}$/.test(valor) ? valor : null;
  const codigo = codigoSeguro(detalhes['decline_code']) ?? codigoSeguro(detalhes['codigo']);
  const motivos: Record<string, string> = {
    insufficient_funds: 'Saldo insuficiente.',
    expired_card: 'Cartão expirado.',
    incorrect_cvc: 'Código de segurança incorreto.',
    invalid_cvc: 'Código de segurança inválido.',
    incorrect_number: 'Número do cartão incorreto.',
    invalid_number: 'Número do cartão inválido.',
    incorrect_zip: 'Código postal incorreto.',
    currency_not_supported: 'O cartão não suporta esta moeda.',
    card_not_supported: 'O cartão não suporta este tipo de pagamento.',
    transaction_not_allowed: 'O banco não permite esta transação.',
    authentication_required: 'O banco exige autenticação do pagamento.',
    payment_intent_authentication_failure: 'A autenticação do pagamento falhou.',
    processing_error: 'Erro ao processar o pagamento.',
    issuer_not_available: 'O banco emissor está temporariamente indisponível.',
    try_again_later: 'O banco pediu uma nova tentativa mais tarde.',
    withdrawal_count_limit_exceeded: 'O limite de transações do cartão foi atingido.',
    card_velocity_exceeded: 'O limite de utilização do cartão foi atingido.',
    generic_decline: 'O banco recusou o pagamento sem informar um motivo específico.',
    do_not_honor: 'O banco recusou o pagamento sem informar um motivo específico.',
    card_declined: 'O cartão foi recusado sem motivo específico informado.',
  };
  return { codigo, motivo: (codigo ? motivos[codigo] : null) ?? 'O motivo específico não foi informado pela Stripe.' };
}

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
  const nomes: Record<string, string> = { nepal: 'Scarlett', scarlett: 'Scarlett', betty: 'Betty', ayla: 'Ayla', shamila: 'Shamila' };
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
  const nomes: Record<string, string> = { nepal: 'Scarlett', scarlett: 'Scarlett', betty: 'Betty', ayla: 'Ayla', shamila: 'Shamila' };
  const campanha = nomes[chave] ?? (origem || null);
  const anuncio = utm?.trim() && campanhaDoUtm(utm) !== (origem || chave) ? utm.trim() : null;
  return { campanha, anuncio, pais: codigoPaisNotificacao(payload['pais_visitante']) };
}

export function nomePaisNotificacao(codigo: string | null): string {
  if (!codigo) return 'Não identificado';
  return `${new Intl.DisplayNames(['pt'], { type: 'region' }).of(codigo) ?? codigo} (${codigo})`;
}
/** Read the saved billing type, not the payment method or the current page selector. */
export function assinaturaNotificacao(raw: unknown, referencia?: unknown) {
  const payload = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? raw as Record<string, unknown> : {};
  const renovacao = payload['renovacao'] === true;
  const mensal = payload['mensal'] === true || renovacao;
  const assinaturaStripe = typeof referencia === 'string' && /^sub_[a-zA-Z0-9]+$/.test(referencia);
  if (!mensal && !assinaturaStripe) return null;
  return { mensal, renovacao };
}
