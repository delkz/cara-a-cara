import { hostAway, type Room } from './room';
import { ONLINE_MS } from './rules';
import type { RoomView } from './types';

/** O que cada jogador recebe. Daqui nunca sai a própria carta antes de revelar. */
export function viewFor(room: Room, meId: string, now: number): RoomView {
  const inRound = room.round?.hands.some((h) => h.playerId === meId);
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
      hands: room.round.hands.map((h) => ({
        ...h,
        // Quem chegou no meio da rodada espera: também não recebe as cartas dos outros.
        characterId: !h.result && (h.playerId === meId || !inRound) ? null : h.characterId,
      })),
    },
  };
}
