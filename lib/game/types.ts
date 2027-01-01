/** Estado da sala como cada jogador o enxerga. Nunca inclui a própria pessoa antes de revelar. */
export type Result = 'acertou' | 'desistiu';

export type HandView = {
  playerId: string;
  /** null quando é a mão de quem está olhando e ainda não foi revelada */
  characterId: string | null;
  result: Result | null;
  /** 1 para quem acertou primeiro, 2 para o segundo... */
  place: number | null;
  /** Pontos ganhos nesta rodada. */
  points: number;
};

/** Pergunta feita pelo site. `answers` diz quem marcou sim (true) ou não (false). */
export type AskedView = { id: string; playerId: string; about: string; answers: Record<string, boolean> };

export type RoomView = {
  code: string;
  version: number;
  meId: string;
  hostId: string;
  hostAway: boolean;
  themeId: string;
  roundCount: number;
  players: { id: string; name: string; color: number; online: boolean; score: number }[];
  round: {
    id: string;
    number: number;
    themeId: string;
    board: string[];
    turn: { playerId: string; number: number } | null;
    hands: HandView[];
    /** Último palpite, para avisar a mesa. `turn` é o número da vez em que foi dado. */
    guess: { playerId: string; characterId: string; correct: boolean; turn: number } | null;
    /** Pergunta aberta. Só quem perguntou vê as respostas dos outros. `endsIn` em ms. */
    question: (AskedView & { endsIn: number }) | null;
    /** Minhas perguntas já respondidas nesta rodada. */
    asked: AskedView[];
  } | null;
};

export type Action =
  | { type: 'theme'; themeId: string }
  | { type: 'start'; afterRound: number }
  | { type: 'guess'; roundId: string; turn: number; characterId: string }
  | { type: 'giveUp'; roundId: string }
  | { type: 'resetScores' }
  | { type: 'pass'; roundId: string; turn: number }
  | { type: 'ask'; roundId: string; turn: number; about: string }
  | { type: 'answer'; roundId: string; questionId: string; yes: boolean }
  | { type: 'remove'; playerId: string }
  | { type: 'claimHost' }
  | { type: 'leave' };
