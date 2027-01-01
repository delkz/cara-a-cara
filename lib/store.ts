import { Redis } from '@upstash/redis';
import { GameError, type Room } from './engine';

const TTL_SECONDS = 6 * 60 * 60;
const key = (code: string) => `cara-a-cara:sala:${code}`;

export interface Store {
  get(code: string): Promise<Room | null>;
  /** false se o código já estiver em uso */
  create(room: Room): Promise<boolean>;
  /** Grava só se a versão guardada ainda for `expected`; false se alguém gravou antes. */
  replace(room: Room, expected: number): Promise<boolean>;
}

class MemoryStore implements Store {
  private rooms = new Map<string, { json: string; expires: number }>();
  async get(code: string) {
    const hit = this.rooms.get(code);
    return hit && hit.expires > Date.now() ? (JSON.parse(hit.json) as Room) : null;
  }
  async create(room: Room) {
    if (await this.get(room.code)) return false;
    this.write(room);
    return true;
  }
  async replace(room: Room, expected: number) {
    if ((await this.get(room.code))?.version !== expected) return false;
    this.write(room);
    return true;
  }
  private write(room: Room) {
    this.rooms.set(room.code, { json: JSON.stringify(room), expires: Date.now() + TTL_SECONDS * 1000 });
  }
}

const REPLACE_SCRIPT = `
local current = redis.call('GET', KEYS[1])
if not current or cjson.decode(current).version ~= tonumber(ARGV[1]) then return 0 end
redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3])
return 1`;

class RedisStore implements Store {
  constructor(private redis: Redis) {}
  async get(code: string) {
    const json = await this.redis.get<string>(key(code));
    return json ? (JSON.parse(json) as Room) : null;
  }
  async create(room: Room) {
    return (await this.redis.set(key(room.code), JSON.stringify(room), { nx: true, ex: TTL_SECONDS })) === 'OK';
  }
  async replace(room: Room, expected: number) {
    const ok = await this.redis.eval(REPLACE_SCRIPT, [key(room.code)], [
      String(expected),
      JSON.stringify(room),
      String(TTL_SECONDS),
    ]);
    return Number(ok) === 1;
  }
}

const shared = globalThis as unknown as { __caraACaraStore?: Store };

export function getStore(): Store {
  if (shared.__caraACaraStore) return shared.__caraACaraStore;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    shared.__caraACaraStore = new RedisStore(new Redis({ url, token, automaticDeserialization: false }));
  } else if (process.env.VERCEL) {
    // Na Vercel cada função tem sua memória: sem Redis as salas sumiriam ao acaso.
    throw new Error('Faltam KV_REST_API_URL e KV_REST_API_TOKEN: conecte o Upstash Redis ao projeto.');
  } else {
    shared.__caraACaraStore = new MemoryStore();
  }
  return shared.__caraACaraStore;
}

export async function loadRoom(code: string): Promise<Room> {
  const room = await getStore().get(code);
  if (!room) throw new GameError('Essa sala não existe ou já expirou.', 404);
  return room;
}

/** Lê, altera e grava a sala, repetindo se outro jogador gravar no meio. */
export async function mutateRoom<T>(code: string, change: (room: Room) => T) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const room = await loadRoom(code);
    const expected = room.version;
    const result = change(room);
    room.version = expected + 1;
    if (await getStore().replace(room, expected)) return { room, result };
    await new Promise((r) => setTimeout(r, 15 + Math.random() * 40 * (attempt + 1)));
  }
  throw new GameError('A sala está ocupada. Tente de novo.', 503);
}
