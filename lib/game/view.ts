import { hostAway, type Room } from './room';
import { ANSWER_MS, ONLINE_MS } from './rules';
import type { RoomView } from './types';

/** O que cada jogador recebe. Daqui nunca sai a própria carta antes de revelar. */
export function viewFor(room: Room, meId: string, now: number): RoomView {
  const inRound = room.round?.hands.some((h) => h.playerId === meId);
  const question = inRound && room.round?.question;
  return {
    code: room.code,
    version: room.version,
    meId,
    hostId: room.hostId,
    hostAway: hostAway(room, now),
    themeId: room.themeId,
    roundCount: room.roundCount,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      online: now - p.lastSeen < ONLINE_MS,
      score: p.score,
    })),
    round: room.round && {
      id: room.round.id,
      number: room.round.number,
      themeId: room.round.themeId,
      board: room.round.board,
      turn: room.round.turn,
      guess: room.round.guess,
      question: question
        ? {
            id: question.id,
            playerId: question.playerId,
            about: question.about,
            endsIn: Math.max(0, question.askedAt + ANSWER_MS - now),
            answers: question.playerId === meId
              ? question.answers
              : Object.fromEntries(Object.entries(question.answers).filter(([id]) => id === meId)),
          }
        : null,
      asked: room.round.asked.filter((a) => a.playerId === meId),
      hands: room.round.hands.map((h) => ({
        ...h,
        // Quem chegou no meio da rodada espera: também não recebe as cartas dos outros.
        characterId: !h.result && (h.playerId === meId || !inRound) ? null : h.characterId,
      })),
    },
  };
}
