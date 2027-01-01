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
  } | null;
};

export type Action =
  | { type: 'theme'; themeId: string }
  | { type: 'start'; afterRound: number }
  | { type: 'guess'; roundId: string; turn: number; characterId: string }
  | { type: 'giveUp'; roundId: string }
  | { type: 'resetScores' }
  | { type: 'pass'; roundId: string; turn: number }
  | { type: 'remove'; playerId: string }
  | { type: 'claimHost' }
  | { type: 'leave' };
