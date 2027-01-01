import { randomBytes } from 'node:crypto';
import { GameError } from './errors';
import { findQuestion } from './questions';
import type { Player, Room, Round } from './room';
import { nextTurn } from './round';
import { ANSWER_MS } from './rules';

/** Abre uma pergunta para a mesa responder. A vez só passa quando ela fecha. */
export function openQuestion(round: Round, me: Player, about: string, now: number) {
  if (!findQuestion(round.themeId, about)) throw new GameError('Escolha uma pergunta da lista.');
  round.question = { id: randomBytes(6).toString('hex'), playerId: me.id, about, askedAt: now, answers: {} };
}

export function answerQuestion(room: Room, me: Player, { roundId, questionId, yes }: { roundId: string; questionId: string; yes: boolean }) {
  const round = room.round;
  const question = round?.question;
  if (!question || round.id !== roundId || question.id !== questionId) {
    throw new GameError('O tempo para responder essa pergunta acabou.', 409);
  }
  if (question.playerId === me.id) throw new GameError('Quem responde são os outros.', 409);
  if (!round.hands.some((h) => h.playerId === me.id)) throw new GameError('Você entra na próxima rodada.', 409);
  // Toque duplo: vale o primeiro.
  question.answers[me.id] ??= yes;
}

/** Guarda o que foi respondido para as notas de quem perguntou. */
export function closeQuestion(round: Round) {
  const { question } = round;
  round.question = null;
  if (!question || !Object.keys(question.answers).length) return false;
  round.asked.push({ id: question.id, playerId: question.playerId, about: question.about, answers: question.answers });
  return true;
}

/**
 * Fecha a pergunta quando todos responderam ou o tempo acabou. Não há relógio no servidor:
 * toda consulta e toda jogada passam por aqui. Devolve se algo mudou.
 */
export function settleQuestion(room: Room, now: number) {
  const round = room.round;
  const question = round?.question;
  if (!question) return false;
  const answered = round.hands.every((h) => h.playerId === question.playerId || h.playerId in question.answers);
  if (!answered && now - question.askedAt < ANSWER_MS) return false;
  // Sem nenhuma resposta a vez não foi usada: quem perguntou tenta de novo.
  if (closeQuestion(round)) nextTurn(round);
  return true;
}
