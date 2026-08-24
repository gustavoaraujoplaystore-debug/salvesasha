# Fase 2 — Pagamento real e acesso com e-mail e senha

Acesso ao conteúdo passa a exigir conta (e-mail + senha). Nada de link compartilhável: mesmo que alguém repasse o endereço, precisa da senha.

## Fluxo do comprador

```text
Checkout (e-mail + nome)
   -> Cartão (Stripe) ou Pix (Mercado Pago)
   -> Webhook confirma pagamento de verdade
   -> Compra liberada para aquele e-mail
   -> /obrigado pede para criar a senha da conta
   -> Login em /entrar dá acesso a /app
```

Se a pessoa fechar a página, ela pode voltar depois em /entrar e criar a senha com o mesmo e-mail da compra.

## O que será construído

1. **Backend (Lovable Cloud)** ativado: banco, contas de usuário e funções de servidor.
2. **Tabelas**: `pedidos` (e-mail, valor, produto, método, status, contribuição voluntária separada, UTMs) e `acessos` (quais produtos o usuário liberou). Regras de segurança: cada pessoa só enxerga os próprios dados.
3. **Pagamentos reais**
   - Stripe (cartão): sessão de pagamento criada no servidor, confirmação via webhook assinado.
   - Mercado Pago (Pix): cobrança Pix com QR Code e copia-e-cola na própria página, confirmação via webhook + verificação ativa do status.
   - Contribuição voluntária vai como item separado, nunca embutida no preço do produto.
4. **Contas**: cadastro/login por e-mail e senha, recuperação de senha, e página `/entrar`. O acesso só é concedido ao e-mail que consta em um pedido pago.
5. **Área /app protegida**: sem login, redireciona para `/entrar`. O progresso passa a ser salvo na conta (com o que já está salvo no navegador migrando na primeira entrada).
6. **Upsells** cobrados pelo mesmo fluxo, liberando o produto extra na mesma conta.

## Chaves necessárias

Vou pedir por um campo seguro (não colar no chat):
- Stripe: chave secreta e segredo do webhook
- Mercado Pago: access token e chave do webhook

## Detalhes técnicos

- Server functions do TanStack Start criam as cobranças; webhooks ficam em rotas públicas `/api/public/*` com validação de assinatura antes de qualquer gravação.
- A liberação de acesso acontece **apenas** dentro do webhook/verificação de status — nunca no navegador nem na página de obrigado.
- Vínculo compra→conta: o pedido pago guarda o e-mail; ao criar a conta com esse e-mail, uma função de servidor confere os pedidos pagos e cria as linhas em `acessos`.
- Recuperação de senha com página `/redefinir-senha`.
- Meta Pixel/CAPI e Utmify ficam para a Fase 3, mas os campos de UTM já são gravados no pedido desde agora.

## Ainda pendente

Dados da instituição beneficiada para completar a página de transparência (pode ser depois).
