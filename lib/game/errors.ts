/** Erro esperado, com mensagem para o jogador ler. Qualquer outro vira "algo deu errado". */
export class GameError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}
