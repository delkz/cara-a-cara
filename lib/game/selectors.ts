import type { RoomView } from './types';

export const playerOf = (view: RoomView, id: string) => view.players.find((p) => p.id === id);
export const nameOf = (view: RoomView, id: string) => playerOf(view, id)?.name ?? 'Alguém';
export const isHost = (view: RoomView) => view.meId === view.hostId;

/** Cartas que ainda podem ser a minha: as dos outros já estão à vista; `down` são os meus descartes. */
export function splitBoard(view: RoomView, down: string[]) {
  const round = view.round!;
  const taken = new Set(round.hands.filter((h) => h.playerId !== view.meId).map((h) => h.characterId));
  const possible = round.board.filter((id) => !taken.has(id));
  const dropped = new Set(down);
  return {
    taken,
    standing: possible.filter((id) => !dropped.has(id)),
    dropped: possible.filter((id) => dropped.has(id)),
  };
}
