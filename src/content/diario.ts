export const diarioCampos = [
  "Hoje eu agradeço por…",
  "Como estou me sentindo hoje?",
  "Que situação preciso entregar a Deus?",
  "O que aprendi hoje?",
  "Quem posso abençoar hoje?",
  "Minha oração de hoje:",
  "Uma pequena atitude que vou praticar amanhã:",
];

export const revisaoCampos = [
  "O que aprendi?",
  "Pelo que sou grato?",
  "Onde tive dificuldade?",
  "O que quero melhorar?",
  "Qual oração quero continuar fazendo?",
  "Qual atitude quero levar para a próxima semana?",
];

export type DiarioPagina = {
  numero: number;
  convite: string;
};

/** 30 páginas de diário, cada uma com um convite de foco próprio. */
export const diarioPaginas: DiarioPagina[] = [
  { numero: 1, convite: "Comece registrando por que você decidiu escrever." },
  { numero: 2, convite: "Observe hoje uma pessoa pela qual você é grato." },
  { numero: 3, convite: "Repare em algo bonito que você quase não notou." },
  { numero: 4, convite: "Nomeie um sentimento que você vem evitando." },
  { numero: 5, convite: "Escreva sobre uma conversa recente que ficou com você." },
  { numero: 6, convite: "Registre um pequeno progresso desta semana." },
  { numero: 7, convite: "Escreva sobre o descanso: você tem descansado?" },
  { numero: 8, convite: "Pense em uma preocupação e no que depende de você nela." },
  { numero: 9, convite: "Lembre-se de uma oração respondida no passado." },
  { numero: 10, convite: "Escreva sobre alguém que precisa da sua paciência." },
  { numero: 11, convite: "Registre um erro recente e o que ele ensinou." },
  { numero: 12, convite: "Escreva sobre o seu trabalho de hoje." },
  { numero: 13, convite: "Pense no que você tem adiado por medo." },
  { numero: 14, convite: "Registre uma bênção pequena e concreta." },
  { numero: 15, convite: "Metade do caminho: o que mudou em você?" },
  { numero: 16, convite: "Escreva sobre alguém que você precisa perdoar." },
  { numero: 17, convite: "Registre uma qualidade sua que você esquece." },
  { numero: 18, convite: "Pense em como você tratou as pessoas hoje." },
  { numero: 19, convite: "Escreva sobre o seu corpo e o cuidado com ele." },
  { numero: 20, convite: "Registre um limite saudável que precisa estabelecer." },
  { numero: 21, convite: "Escreva sobre o que te dá esperança agora." },
  { numero: 22, convite: "Pense numa decisão que está aberta." },
  { numero: 23, convite: "Registre um momento de silêncio desta semana." },
  { numero: 24, convite: "Escreva sobre uma pessoa que te ajudou." },
  { numero: 25, convite: "Pense em como você pode servir esta semana." },
  { numero: 26, convite: "Registre uma frustração e o que ainda é possível." },
  { numero: 27, convite: "Escreva sobre o que você quer manter na sua rotina." },
  { numero: 28, convite: "Pense no futuro sem tentar controlá-lo." },
  { numero: 29, convite: "Registre o que você entrega a Deus hoje." },
  { numero: 30, convite: "Última página: escreva uma carta de gratidão." },
];

export const revisoesSemanais = [
  { numero: 1, foco: "Primeira semana: comece observando o ritmo do seu dia." },
  { numero: 2, foco: "Segunda semana: observe seus relacionamentos." },
  { numero: 3, foco: "Terceira semana: observe seus pensamentos recorrentes." },
  { numero: 4, foco: "Quarta semana: observe suas atitudes práticas." },
  { numero: 5, foco: "Quinta semana: observe seu descanso e seus limites." },
  { numero: 6, foco: "Sexta semana: observe onde você tem servido." },
  { numero: 7, foco: "Sétima semana: observe o que já se tornou hábito." },
];

export const retrospectivaCampos = [
  "Como eu estava quando comecei este diário?",
  "O que mudou na minha forma de olhar para os dias?",
  "Quais orações eu vi sendo respondidas?",
  "Que dificuldades ainda permanecem?",
  "O que aprendi sobre mim?",
  "O que quero continuar praticando?",
];
