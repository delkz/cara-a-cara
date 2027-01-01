import { randomBytes, randomInt } from 'node:crypto';
import { getTheme, type Character } from '../people/themes';
import { arrange, pickBoard } from './board';
import { GameError } from './errors';
import { shuffle } from './random';
import type { Room, Round } from './room';
import { MIN_PLAYERS } from './rules';

export function startRound(room: Room) {
  const count = room.players.length;
  if (count < MIN_PLAYERS) throw new GameError(`Precisa de pelo menos ${MIN_PLAYERS} jogadores.`, 409);
  const theme = getTheme(room.themeId)!;
  const last = new Set(room.round?.board);
  const fresh = (c: Character) => !room.used.includes(c.id);
  if (theme.characters.filter(fresh).length < count) room.used = [];
  const board = arrange(pickBoard(theme.characters, new Set(room.used), last));
  // Sorteia entre as cartas já escolhidas: nada no tabuleiro dá pista de quem saiu.
  const dealt = shuffle(board).sort((a, b) => Number(fresh(b)) - Number(fresh(a))).slice(0, count).map((c) => c.id);
  room.used.push(...dealt);
  room.roundCount += 1;
  room.round = {
    id: randomBytes(6).toString('hex'),
    number: room.roundCount,
    themeId: theme.id,
    board: board.map((c) => c.id),
    turn: { playerId: room.players[randomInt(count)].id, number: 1 },
    hands: room.players.map((p, i) => ({
      playerId: p.id,
      characterId: dealt[i],
      result: null,
      place: null,
      points: 0,
    })),
    size: count,
    solved: 0,
    guess: null,
    question: null,
    asked: [],
  };
}

/** Passa a vez para o próximo que ainda não revelou; sem ninguém, a rodada termina. */
export function nextTurn(round: Round) {
  if (!round.turn) return;
  const { playerId, number } = round.turn;
  const from = round.hands.findIndex((h) => h.playerId === playerId);
  const next = round.hands
    .map((_, i) => round.hands[(from + 1 + i) % round.hands.length])
    .find((h) => !h.result);
  round.turn = next ? { playerId: next.playerId, number: number + 1 } : null;
}
