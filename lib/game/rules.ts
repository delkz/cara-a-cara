/** Números do jogo. Sem dependências: servidor e telas leem daqui. */
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
export const NAME_MAX = 16;
export const CODE_LENGTH = 4;
export const BOARD_SIZE = 24;

/** Sem consultar por este tempo, o jogador aparece como ausente e o lugar pode ser retomado. */
export const ONLINE_MS = 45_000;
/** Sem quem comanda por este tempo, outro jogador pode assumir. */
export const HOST_AWAY_MS = 90_000;
/** De quanto em quanto tempo uma consulta regrava a presença do jogador. */
export const SEEN_EVERY_MS = 25_000;
/** Tempo da mesa para responder uma pergunta feita pelo site. */
export const ANSWER_MS = 30_000;

export const normalizeCode = (code: string) => code.trim().toUpperCase();
