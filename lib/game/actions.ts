import { getTheme } from '../people/themes';
import { answerQuestion, closeQuestion, openQuestion, settleQuestion } from './ask';
import { GameError } from './errors';
import { hostAway, removePlayer, type Player, type Room, type Round } from './room';
import { nextTurn, startRound } from './round';
import type { Action } from './types';

const FIELDS: { [T in Action['type']]: Record<Exclude<keyof Extract<Action, { type: T }>, 'type'>, 'string' | 'number' | 'boolean'> } = {
  theme: { themeId: 'string' },
  start: { afterRound: 'number' },
  guess: { roundId: 'string', turn: 'number', characterId: 'string' },
  giveUp: { roundId: 'string' },
  resetScores: {},
  pass: { roundId: 'string', turn: 'number' },
  ask: { roundId: 'string', turn: 'number', about: 'string' },
  answer: { roundId: 'string', questionId: 'string', yes: 'boolean' },
  remove: { playerId: 'string' },
  claimHost: {},
  leave: {},
};

/** Confere o pedido na porta de entrada: daqui para dentro, `Action` é confiável. */
export function parseAction(body: Record<string, unknown>): Action {
  const { type } = body;
  if (typeof type !== 'string' || !Object.hasOwn(FIELDS, type)) throw new GameError('Ação desconhecida.');
  for (const [field, kind] of Object.entries(FIELDS[type as Action['type']])) {
    if (typeof body[field] !== kind) throw new GameError('Pedido inválido.');
  }
  return body as Action;
}

/** Mão de quem está na vez; sem `hand` se a pessoa já revelou a sua. */
function handInTurn(room: Room, me: Player, roundId: string) {
  const round = room.round;
  if (!round || round.id !== roundId) throw new GameError('Essa rodada já acabou.', 409);
  const hand = round.hands.find((h) => h.playerId === me.id);
  if (!hand) throw new GameError('Você entra na próxima rodada.', 409);
  if (hand.result) return { round, hand: null };
  if (round.turn?.playerId !== me.id) throw new GameError('Espere a sua vez.', 409);
  return { round, hand };
}

function requireNoQuestion(round: Round) {
  if (round.question) throw new GameError('Espere as respostas da sua pergunta.', 409);
}

/** Uma jogada, com a pergunta aberta em dia antes e depois dela. */
export function applyAction(room: Room, me: Player, action: Action, now: number) {
  settleQuestion(room, now);
  play(room, me, action, now);
  settleQuestion(room, now);
}

function play(room: Room, me: Player, action: Action, now: number) {
  const requireHost = () => {
    if (room.hostId !== me.id) throw new GameError('Só quem comanda a sala pode fazer isso.', 403);
  };
  switch (action.type) {
    case 'theme':
      requireHost();
      if (!getTheme(action.themeId)) throw new GameError('Esse tema não existe.');
      if (room.themeId !== action.themeId) {
        room.themeId = action.themeId;
        room.used = [];
      }
      return;
    case 'start':
      requireHost();
      // Toque duplo ou pedido repetido: a rodada já foi sorteada.
      if (action.afterRound !== room.roundCount) return;
      return startRound(room);
    case 'guess': {
      const { round, hand } = handInTurn(room, me, action.roundId);
      // Toque duplo ou tela atrasada: esse palpite já foi dado.
      if (!hand || round.turn!.number !== action.turn) return;
      requireNoQuestion(round);
      if (!round.board.includes(action.characterId)) throw new GameError('Escolha alguém do tabuleiro.');
      const correct = hand.characterId === action.characterId;
      round.guess = { playerId: me.id, characterId: action.characterId, correct, turn: action.turn };
      if (correct) {
        round.solved += 1;
        hand.result = 'acertou';
        hand.place = round.solved;
        hand.points = Math.max(1, round.size - round.solved + 1);
        me.score += hand.points;
      }
      return nextTurn(round);
    }
    case 'giveUp': {
      const { round, hand } = handInTurn(room, me, action.roundId);
      if (!hand) return;
      requireNoQuestion(round);
      hand.result = 'desistiu';
      return nextTurn(round);
    }
    case 'resetScores':
      requireHost();
      for (const p of [...room.players, ...room.left.map((l) => l.player)]) p.score = 0;
      return;
    case 'pass': {
      const turn = room.round?.id === action.roundId ? room.round.turn : null;
      // Toque duplo ou tela atrasada: essa vez já passou.
      if (!turn || turn.number !== action.turn) return;
      // Quem comanda a sala pode pular alguém que esqueceu de passar.
      if (turn.playerId !== me.id) requireHost();
      closeQuestion(room.round!);
      return nextTurn(room.round!);
    }
    case 'ask': {
      const { round, hand } = handInTurn(room, me, action.roundId);
      // Toque duplo ou tela atrasada: essa pergunta já foi feita.
      if (!hand || round.turn!.number !== action.turn || round.question) return;
      return openQuestion(round, me, action.about, now);
    }
    case 'answer':
      return answerQuestion(room, me, action);
    case 'remove':
      requireHost();
      if (action.playerId === me.id) throw new GameError('Para sair, use "Sair da sala".');
      return removePlayer(room, action.playerId);
    case 'claimHost':
      if (!hostAway(room, now)) throw new GameError('Quem comanda a sala ainda está conectado.', 409);
      room.hostId = me.id;
      return;
    case 'leave':
      return removePlayer(room, me.id);
  }
}
