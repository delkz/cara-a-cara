import { GameError } from '../game/errors';
import type { Player, Room } from '../game/room';
import { SEEN_EVERY_MS } from '../game/rules';
import { getStore } from './store';

/** Há celular aberto, mas ninguém joga: fecha mesmo assim. */
export const IDLE_MS = 2 * 60 * 60 * 1000;

/** Completa salas gravadas por uma versão anterior do site, para uma publicação não derrubar jogos. */
function upgrade(room: Room) {
  room.left ??= [];
  for (const p of room.players) p.score ??= 0;
  if (room.round && !room.round.size) room.round = null;
  return room;
}

export async function loadRoom(code: string): Promise<Room> {
  const room = await getStore().get(code);
  if (room && Date.now() - (room.activeAt ?? Date.now()) <= IDLE_MS) return upgrade(room);
  if (room) await getStore().remove(code, room.version);
  throw new GameError('Essa sala não existe ou já fechou.', 404);
}

/** Lê, altera e grava a sala, repetindo se outro jogador gravar no meio. */
export async function mutateRoom<T>(code: string, change: (room: Room) => T) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const room = await loadRoom(code);
    const expected = room.version;
    const result = change(room);
    room.version = expected + 1;
    room.activeAt = Date.now();
    if (await getStore().replace(room, expected)) return { room, result };
    await new Promise((r) => setTimeout(r, 15 + Math.random() * 40 * (attempt + 1)));
  }
  throw new GameError('A sala está ocupada. Tente de novo.', 503);
}

/** Marca que o jogador está com o site aberto, sem contar como jogada. Não repete: a próxima consulta tenta de novo. */
export async function markSeen(room: Room, player: Player, now: number) {
  if (now - player.lastSeen <= SEEN_EVERY_MS) return;
  const expected = room.version;
  player.lastSeen = now;
  room.activeAt ??= now;
  room.version += 1;
  if (!(await getStore().replace(room, expected))) room.version = expected;
}
