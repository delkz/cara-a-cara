import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as act } from '@/app/api/rooms/[code]/action/route';
import { POST as join } from '@/app/api/rooms/[code]/join/route';
import { GET as view } from '@/app/api/rooms/[code]/route';
import { POST as create } from '@/app/api/rooms/route';
import type { Action, RoomView } from '@/lib/game/types';

beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'] }));
afterEach(() => void vi.useRealTimers());

const request = (body?: unknown, token?: string) =>
  new Request('http://local/', {
    method: body === undefined ? 'GET' : 'POST',
    headers: token ? { 'x-player-token': token } : {},
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
const at = (code: string) => ({ params: Promise.resolve({ code }) });
const read = async <T = any>(response: Promise<Response>) => {
  const r = await response;
  return { status: r.status, body: (await r.json()) as T, cache: r.headers.get('cache-control') };
};
const open = async () => (await read<{ code: string; token: string }>(create(request({ name: 'Ana' })))).body;
const enter = async (code: string, name: string) =>
  (await read<{ code: string; token: string }>(join(request({ name }), at(code)))).body;
const look = (code: string, token?: string) => read<RoomView>(view(request(undefined, token), at(code)));
const send = (code: string, token: string, action: Action | object) => read(act(request(action, token), at(code)));

describe('API', () => {
  it('cria, entra com código em minúsculas e mostra a sala sem guardar em cache', async () => {
    const ana = await open();
    expect(ana.code).toMatch(/^[A-Z]{4}$/);
    const bia = await read(join(request({ name: 'Bia' }), at(` ${ana.code.toLowerCase()} `)));
    expect(bia.body.code).toBe(ana.code);
    const seen = await look(ana.code, ana.token);
    expect(seen).toMatchObject({ status: 200, cache: 'no-store' });
    expect(seen.body.players.map((p) => p.name)).toEqual(['Ana', 'Bia']);
    expect(JSON.stringify(seen.body)).not.toContain(bia.body.token);
  });

  it.each([
    ['nome vazio', () => read(create(request({ name: '  ' }))), 400, /Escreva seu nome/],
    ['nome longo', () => read(create(request({ name: 'x'.repeat(17) }))), 400, /16 letras/],
    ['nome que não é texto', () => read(create(request({ name: 42 }))), 400, /Escreva seu nome/],
    ['corpo que não é JSON', () => read(create(request('{'))), 400, /Pedido inválido/],
    ['sala inexistente', () => look('ZZZZ', 'x'), 404, /já fechou/],
  ])('recusa %s com mensagem clara', async (_, run, status, message) => {
    const reply = await run();
    expect(reply.status).toBe(status);
    expect((reply.body as unknown as { error: string }).error).toMatch(message);
  });

  it('exige o token e não aceita jogada desconhecida', async () => {
    const ana = await open();
    expect((await look(ana.code)).status).toBe(401);
    expect((await send(ana.code, 'outro', { type: 'leave' })).status).toBe(401);
    for (const bad of [{}, { type: 'nada' }, [], { type: 'theme' }, { type: 'theme', themeId: 7 }]) {
      expect((await send(ana.code, ana.token, bad)).status).toBe(400);
    }
    expect((await look(ana.code, ana.token)).status).toBe(200);
  });

  it('joga uma rodada inteira e ninguém recebe a própria carta antes da hora', async () => {
    const ana = await open();
    const bia = await enter(ana.code, 'Bia');
    const started = await send(ana.code, ana.token, { type: 'start', afterRound: 0 });
    expect(started.status).toBe(200);
    const [a, b] = [(await look(ana.code, ana.token)).body, (await look(ana.code, bia.token)).body];
    const cardOf = (v: RoomView, id: string) => v.round!.hands.find((h) => h.playerId === id)!.characterId;
    expect([cardOf(a, a.meId), cardOf(b, b.meId)]).toEqual([null, null]);

    const tokens = { [a.meId]: ana.token, [b.meId]: bia.token };
    const cards = { [a.meId]: cardOf(b, a.meId)!, [b.meId]: cardOf(a, b.meId)! };
    let now = a;
    while (now.round!.turn) {
      const { playerId, number } = now.round!.turn;
      const guess = { type: 'guess', roundId: now.round!.id, turn: number, characterId: cards[playerId] };
      now = (await send(ana.code, tokens[playerId], guess)).body;
    }
    expect(now.players.map((p) => p.score).sort()).toEqual([1, 2]);
  });

  it('quem chega no meio da rodada não recebe as cartas de ninguém', async () => {
    const ana = await open();
    await enter(ana.code, 'Bia');
    await send(ana.code, ana.token, { type: 'start', afterRound: 0 });
    const caio = await enter(ana.code, 'Caio');
    const { round } = (await look(ana.code, caio.token)).body;
    expect(round!.hands.map((h) => h.characterId)).toEqual([null, null]);
  });

  it('pergunta vencida fecha na consulta de qualquer celular, e a vez passa', async () => {
    const ana = await open();
    const bia = await enter(ana.code, 'Bia');
    const caio = await enter(ana.code, 'Caio');
    const started = (await send(ana.code, ana.token, { type: 'start', afterRound: 0 })).body as RoomView;
    const tokens = new Map(started.players.map((p, i) => [p.id, [ana, bia, caio][i].token]));
    const { id: roundId, turn } = started.round!;
    const asker = tokens.get(turn!.playerId)!;
    const [first, second] = [...tokens.values()].filter((t) => t !== asker);
    const { question } = (await send(ana.code, asker, { type: 'ask', roundId, turn: 1, about: 'homem' })).body.round;
    await send(ana.code, first, { type: 'answer', roundId, questionId: question.id, yes: false });
    expect((await look(ana.code, second)).body.round!.question!.answers).toEqual({});

    vi.advanceTimersByTime(30_000);
    expect((await look(ana.code, second)).body.round).toMatchObject({ question: null, asked: [], turn: { number: 2 } });
    expect((await look(ana.code, asker)).body.round!.asked).toHaveLength(1);
    expect((await send(ana.code, second, { type: 'answer', roundId, questionId: question.id, yes: true })).status).toBe(409);
  });

  it('sair devolve só a confirmação e invalida o token', async () => {
    const ana = await open();
    expect((await send(ana.code, ana.token, { type: 'leave' })).body).toEqual({ left: true });
    expect((await look(ana.code, ana.token)).status).toBe(401);
  });

  it('a consulta renova a presença de quem está com o site aberto', async () => {
    const ana = await open();
    const bia = await enter(ana.code, 'Bia');
    const online = async () => (await look(ana.code, bia.token)).body.players.map((p) => p.online);
    vi.advanceTimersByTime(30_000);
    await look(ana.code, ana.token);
    vi.advanceTimersByTime(30_000);
    expect(await online()).toEqual([true, true]);
    vi.advanceTimersByTime(30_000);
    expect(await online()).toEqual([false, true]);
    vi.advanceTimersByTime(40_000);
    expect((await look(ana.code, bia.token)).body.hostAway).toBe(true);
  });
});
