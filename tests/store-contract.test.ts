import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { applyAction } from '@/lib/game/actions';
import { createRoom, joinRoom } from '@/lib/game/room';
import { loadRoom, mutateRoom } from '@/lib/server/rooms';
import { getStore, type Store } from '@/lib/server/store';
import { hasRedis, startRedis } from './support/redis';

const shared = globalThis as unknown as { __caraACaraStore?: Store };
const newRoom = () => createRoom('Ana', 'turma', Date.now()).room;

/** Memória e Redis precisam se comportar igual. */
function contract() {
  it('cria, lê, e recusa código repetido', async () => {
    const room = newRoom();
    expect(await getStore().get(room.code)).toBeNull();
    expect(await getStore().create(room)).toBe(true);
    expect(await getStore().create(newRoomWithCode(room.code))).toBe(false);
    expect(await getStore().get(room.code)).toEqual(room);
  });

  it('só grava e só apaga em cima da versão esperada', async () => {
    const room = newRoom();
    await getStore().create(room);
    expect(await getStore().replace({ ...room, version: 2 }, 1)).toBe(true);
    expect(await getStore().replace({ ...room, version: 2 }, 1)).toBe(false);
    expect(await getStore().remove(room.code, 1)).toBe(false);
    expect(await getStore().remove(room.code, 2)).toBe(true);
    expect(await getStore().replace(room, 2)).toBe(false);
  });

  it('não perde nenhuma gravação com vários celulares ao mesmo tempo', async () => {
    const room = newRoom();
    await getStore().create(room);
    await Promise.all(['Bia', 'Caio', 'Davi'].map((n) => mutateRoom(room.code, (r) => joinRoom(r, n, Date.now()))));
    await Promise.all([1, 2, 3, 4].map(() => mutateRoom(room.code, (r) => void (r.players[0].score += 1))));
    const saved = await loadRoom(room.code);
    expect(saved.players.map((p) => p.name).sort()).toEqual(['Ana', 'Bia', 'Caio', 'Davi']);
    expect(saved.players[0].score).toBe(4);
    expect(saved.version).toBe(8);
  });

  it('apaga a sala parada há mais de 2 horas', async () => {
    const room = { ...newRoom(), activeAt: Date.now() - 3 * 3_600_000 };
    await getStore().create(room);
    await expect(loadRoom(room.code)).rejects.toMatchObject({ status: 404 });
    expect(await getStore().get(room.code)).toBeNull();
  });
}
const newRoomWithCode = (code: string) => ({ ...newRoom(), code });

describe('na memória', () => {
  beforeAll(() => void delete shared.__caraACaraStore);
  contract();
});

describe.runIf(hasRedis)('no Redis', () => {
  let redis: Awaited<ReturnType<typeof startRedis>>;
  beforeAll(async () => {
    redis = await startRedis();
    vi.stubEnv('KV_REST_API_URL', redis.url);
    vi.stubEnv('KV_REST_API_TOKEN', 'local');
    delete shared.__caraACaraStore;
  });
  afterAll(() => {
    vi.unstubAllEnvs();
    delete shared.__caraACaraStore;
    redis.stop();
  });
  contract();

  it('a validade é de 1 hora com gente e de 10 minutos vazia', async () => {
    const room = newRoom();
    const ttl = () => redis.command('TTL', `cara-a-cara:sala:${room.code}`);
    await getStore().create(room);
    expect(await ttl()).toBeGreaterThan(3_590);
    await mutateRoom(room.code, (r) => applyAction(r, r.players[0], { type: 'leave' }, Date.now()));
    expect(await ttl()).toBeGreaterThan(590);
    expect(await ttl()).toBeLessThanOrEqual(600);
  });
});

it('na Vercel sem Redis, avisa em vez de perder salas', () => {
  delete shared.__caraACaraStore;
  vi.stubEnv('VERCEL', '1');
  expect(() => getStore()).toThrow(/Upstash/);
  vi.unstubAllEnvs();
});
