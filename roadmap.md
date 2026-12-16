# Tarefas
- [x] Incluir motivo e código Stripe nas recusas do Telegram, sem expor dados do cartão e sem inventar motivos ausentes.
- [x] Identificar order bump, upsell e beneficiários nos avisos do Telegram, preservando pedidos antigos sem classificação; 26 testes e 18 avisos simulados verificados, sem envio real.
- [x] Corrigir a regra de produtos dos pedidos para aceitar «gorjeta» sem bloquear pagamentos antigos.
- [x] Mostrar campanha, campanha do anúncio e país do visitante separadamente nas notificações do Telegram; guardar país nos novos pedidos sem inferir pela moeda.

- [x] Mostrar o upsell ao regressar ao checkout pelo navegador ou à aba, sem depender do botão interno, e colocar o botão de voltar numa caixa.

- [x] Reformular toda a aba `/donate` no estilo das referências, usando a história e as fotografias da Scarlett.
- [x] Preservar pagamento por cartão em dólares, valor mínimo de US$ 30 e rastreamento.
- [x] Usar as nove fotografias enviadas na galeria e nas secções da página.
- [x] Traduzir toda a página e o checkout para português de Portugal.
- [x] Corrigir o nome para Scarlett e ajustar os pronomes para o feminino.
- [x] Verificar a página no navegador e salvar as alterações no projeto.
- [x] Permitir arrastar a fotografia principal para os lados para trocar de imagem, com dedo, rato ou setas do teclado.
- [x] Esconder a barra de rolagem horizontal das miniaturas sem impedir o deslize.
- [x] Substituir o arraste manual por um carrossel estável, suave e sem trocas incorretas de fotografia.
- [x] Criar a tela da imagem enviada após 5 segundos de navegação e ao abandonar o checkout.
- [x] Unir a barra da meta ao cartão de donativo no estilo da referência enviada.
- [x] Alterar a taxa opcional do cartão para 4,99 €, conforme a escolha mais recente.
- [x] Exibir o lembrete após 6 segundos sem checkout e, separadamente, ao abandonar o checkout sem pagar.
- [x] Trocar o pixel Meta da página /donate pelo novo ID 1196114416073991, só nessa página, substituindo o anterior.
- [x] Adicionar pagamento com Stripe Link ao checkout embutido e validar sem concluir cobrança.
- [x] Remover o Pix do Mercado Pago de todo o site: checkout, complementos, página /pix e funções do servidor.
- [x] Exibir o botão real do Stripe Link antes do cartão nos checkouts principal e da Scarlett.
- [x] Auditar todas as telas e fluxos de pagamento para manter Stripe Link disponível onde houver checkout.
- [x] Mostrar botões oficiais de pagamento rápido empilhados, como na referência, somente na página da Scarlett.
- [x] Usar autenticação Stripe Link no checkout incorporado da Scarlett, sem opção separada de cartão.
- [x] Criar a nova área `/donate2` com a mesma estrutura visual da página da Scarlett, sem fotografias nem história.
- [x] Manter donativos em euros, taxa opcional de 4,99 €, lembretes e pagamento Stripe Link na nova área.
- [x] Verificar `/donate2` no navegador e confirmar que não contém imagens ou referências à Scarlett.
- [x] Usar em `/donate2` a história enviada na imagem de referência.
- [x] Adicionar as três fotografias enviadas à galeria arrastável de `/donate2`.
- [x] Corrigir a recusa de cartões por moeda nas campanhas, cobrando em reais a conversão dos valores em euros.
- [x] Criar área administrativa protegida para listar cobranças recusadas.
- [x] Permitir nova cobrança automática apenas quando houver cartão reutilizável com autorização.
- [x] Gerar ligação segura para o cliente confirmar a nova tentativa nos demais casos.
- [x] Testar segurança, deduplicação e abertura da nova tentativa sem concluir cobrança real.
- [ ] Conceder acesso administrativo à conta do utilizador; aguardando o e-mail da conta.
- [x] Mostrar agradecimento na própria página após o donativo, sem redirecionar ao site principal.
- [x] Apresentar e cobrar EUR em Portugal e BRL no Brasil, preservando a conversão e o rastreamento.
- [x] Ativar Apple Pay no checkout da Betty, mantendo Stripe Link.
- [x] Ativar Google Pay no checkout da Betty, mantendo Stripe Link.

- [x] Donativo mensal (Betty e Scarlett)
- [x] Oferta extra de 15 € para medicamentos após a compra (Betty e Scarlett)
- [x] Criar e proteger os avisos automáticos da Stripe ao vivo.
- [ ] Confirmar a nova assinatura no site publicado; aguardando a conclusão do deploy.
- [x] Sincronizar pagamentos aprovados, mensalidades, renovações e falhas.
- [x] Corrigir moeda e conversão nas ligações de nova tentativa.
- [x] Impedir pedidos e assinaturas duplicados por cliques ou repetições.
- [x] Corrigir e-mail, estado em processamento e valores personalizados.
- [x] Testar os fluxos sem concluir uma cobrança real em euros.
- [ ] Testar uma aprovação real em EUR; depende de uma cobrança com cartão real.
- [x] Rever todos os fluxos para garantir moeda correta, confirmação e ausência de duplicação.
- [ ] Adicionar MB Way aos donativos únicos em EUR da Betty e da Scarlett; bloqueado porque a conta Stripe atual é do Brasil e a Stripe não a lista como elegível. Requer uma conta Stripe num país elegível, como Portugal.
- [x] Usar valores redondos de 15/25/50/100 em USD e CAD na Betty e na Scarlett, mantendo a taxa convertida.
- [x] Corrigir os textos que ainda ficam em português nas versões em inglês da Betty e da Scarlett.
- [x] Auditar e corrigir o idioma nas novas tentativas e no regresso do pagamento das campanhas.
- [x] Ativar Pix pela Stripe somente no Brasil nas campanhas Betty e Scarlett, sem alterar mensalidades nem outros países.
- [x] Criar /donate3 (Shamila) com o visual das referências e o mesmo pagamento.
- [ ] Trocar as fotos da Shamila pelas originais; aguardando os ficheiros.
- [x] Substituir a imagem do terço no topo de `/donate3` pelo vídeo VSL enviado.
- [x] Iniciar o vídeo da Shamila automaticamente, sem som, ao abrir a página.
- [x] Retirar o início automático do vídeo da Shamila e pôr um botão de iniciar no centro, com o vídeo a começar com som.
- [x] Tirar a percentagem da taxa do texto da Shamila: dizer apenas que o valor serve para cobrir a taxa.
- [x] Mostrar a página principal por 2 milissegundos ao entrar em `/donate3`, antes da campanha, sem mudar o endereço.
- [x] Aumentar para 10 segundos o tempo do lembrete de navegação da Shamila.
- [x] Fazer a entrada em `/donate3` abrir logo na campanha, sem a página principal à vista.
- [x] Trocar o pixel Meta de /donate3 (Shamila) para o ID 915160734983527, só nessa página.
- [x] Guardar a chave CAPI do pixel novo da Shamila e validar o envio ao servidor do Meta.
- [x] Mostrar order bump e upsell com a Scarlett e a Betty em todas as campanhas (/donate, /donate2, /donate3); prévia apresentada e ofertas implementadas.
- [x] Rever idiomas por país nas campanhas, checkout e ofertas existentes, e reutilizar a entrada invisível da Shamila nessas páginas.

- [x] Order bump «Ajudar outra criança» com botões de 20/30/50 e ligação «Quero ajudar com mais» nas três campanhas.
- [x] Upsell com história, barra da meta e valores depois do order bump nas três campanhas.
- [x] Guardar no pedido quem recebeu a oferta e manter o pixel da página que converteu.
- [x] Acrescentar o upsell nas três campanhas ao fechar o checkout e após 40 segundos sem iniciar o checkout, mantendo a sequência após aprovação.

- [x] Trocar a página principal por «21 dias para se alimentar mais saudável», preservando a página devocional em `/deus` e os pagamentos existentes.

- [x] Aplicar taxa opcional de 8% na Betty, com o mesmo cálculo da Shamila.
- [x] Incluir Espanha em EUR e espanhol nas campanhas, pagamentos e ofertas, e verificar os outros países.
- [x] Adicionar francês (França, EUR) às três campanhas, checkout e ofertas, com a mesma sistematização dos outros países.
- [x] Adicionar alemão (Alemanha, EUR) e italiano (Itália, EUR) às três campanhas, checkout e ofertas, com a mesma sistematização dos outros países.

- [x] Criar o PDF do ebook «21 Dias com Deus», guardá-lo em privado e registar cada doador (uma vez por email) com a data de envio dois dias após o pagamento, visível em `/admin/ebooks`.
- [x] Enviar o email com o ebook em anexo na data registada (verificação de hora a hora) e marcar cada registo com o resultado real.
- [ ] Confirmar um envio real do ebook; aguardando a verificação do domínio de email e a publicação do site.

- [x] Trocar o nome interno «doacao» por «gorjeta» em novos registos, avisos do Telegram e área administrativa, sem alterar as páginas públicas.
- [ ] Converter os 261 registos antigos (produto, campanha por omissão e emails de reserva) para «gorjeta»; aguardando a publicação do site, porque a versão no ar ainda só reconhece o nome antigo.

- [x] Enviar as compras das campanhas ao mesmo pixel no navegador e no servidor, com a mesma moeda, e dirigir os outros eventos só ao pixel da página aberta.
- [ ] Confirmar na Meta que o servidor aceita as compras no pixel atual; aguardando a publicação e uma compra real (a chave de acesso pode não pertencer a este pixel).

- [x] Identificar o donativo mensal no resumo e botão de pagamento das três campanhas, com aviso de renovação automática traduzido; 6 fluxos simulados no celular e 33 testes passaram, sem registos nem cobranças reais.

- [x] Melhorar o carregamento principal de /donate3: capa prioritária com dimensões reservadas, vídeo só ao toque e desenho adiado das secções fora do ecrã; verificado em celular/computador e medido sob conexão limitada, sem alterar pagamentos.

- [x] Identificar assinatura e renovação nos avisos de transação do Telegram a partir do pedido guardado; 9 avisos completos simulados e testes passaram, sem envio externo.

- [ ] Confirmar a melhoria do LCP de /donate3 com novas medições dos visitantes; aguarda publicação e novas leituras.

- [x] Substituir o script da Utmify pelo código oficial da Zuptos, com bloqueio regional e por privacidade do navegador na rota sem banner.
- [ ] Substituir o envio de vendas da Utmify pela Zuptos; aguardando as instruções de API/webhook para checkout próprio.
