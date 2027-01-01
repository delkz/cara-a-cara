import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { applyAction } from '@/lib/game/actions';
import { createRoom, joinRoom } from '@/lib/game/room';
import { IDLE_MS, loadRoom, mutateRoom } from '@/lib/server/rooms';
import { getStore } from '@/lib/server/store';

const MINUTE = 60_000;
beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

async function open() {
  const { room, player } = createRoom('Ana', 'turma', Date.now());
  await getStore().create(room);
  await mutateRoom(room.code, (r) => joinRoom(r, 'Bia', Date.now()));
  return { code: room.code, ana: player.id };
}
const leave = (code: string, name: string) =>
  mutateRoom(code, (r) => applyAction(r, r.players.find((p) => p.name === name)!, { type: 'leave' }, Date.now()));
/** O que a consulta do celular faz: renova a presença, sem contar como jogada. */
async function look(code: string) {
  const room = await loadRoom(code);
  const expected = room.version++;
  await getStore().replace(room, expected);
}

it('fecha 10 minutos depois que o último sai, e até lá dá para voltar com os pontos', async () => {
  const { code } = await open();
  await leave(code, 'Ana');
  expect((await loadRoom(code)).players.map((p) => p.name)).toEqual(['Bia']);
  await mutateRoom(code, (r) => void (r.players[0].score = 7));
  await leave(code, 'Bia');
  vi.advanceTimersByTime(9 * MINUTE);
  const { result } = await mutateRoom(code, (r) => joinRoom(r, 'Bia', Date.now()));
  expect(result.score).toBe(7);
  await leave(code, 'Bia');
  vi.advanceTimersByTime(11 * MINUTE);
  await expect(loadRoom(code)).rejects.toMatchObject({ status: 404 });
});

it('fecha 1 hora depois que todos fecham o site', async () => {
  const { code } = await open();
  vi.advanceTimersByTime(59 * MINUTE);
  await loadRoom(code);
  vi.advanceTimersByTime(2 * MINUTE);
  await expect(loadRoom(code)).rejects.toMatchObject({ status: 404 });
});

it('fecha sem jogadas mesmo com uma tela esquecida aberta', async () => {
  const { code } = await open();
  for (let t = 0; t < IDLE_MS; t += 30 * MINUTE) {
    await look(code);
    vi.advanceTimersByTime(30 * MINUTE);
  }
  await look(code);
  vi.advanceTimersByTime(MINUTE);
  await expect(look(code)).rejects.toMatchObject({ status: 404 });
});

it('uma jogada renova o prazo', async () => {
  const { code } = await open();
  for (let i = 0; i < 10; i++) {
    vi.advanceTimersByTime(50 * MINUTE);
    await mutateRoom(code, () => {});
  }
  expect((await loadRoom(code)).players).toHaveLength(2);
});
