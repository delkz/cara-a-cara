import { describe, expect, it } from 'vitest';
import { applyAction, parseAction } from '@/lib/game/actions';
import { settleQuestion } from '@/lib/game/ask';
import { findQuestion, questionsFor, questionText, verdict } from '@/lib/game/questions';
import { createRoom, joinRoom, type Room } from '@/lib/game/room';
import { ANSWER_MS } from '@/lib/game/rules';
import { viewFor } from '@/lib/game/view';
import { THEMES } from '@/lib/people/themes';

const T = 1_000_000;
function table(...others: string[]) {
  const { room, player } = createRoom('Ana', 'turma', T);
  for (const name of others) joinRoom(room, name, T);
  applyAction(room, player, { type: 'start', afterRound: 0 }, T);
  room.round!.turn = { playerId: player.id, number: 1 };
  return room;
}
const roundId = (room: Room) => room.round!.id;
const ask = (room: Room, who = 0, about = 'homem', now = T) =>
  applyAction(room, room.players[who], { type: 'ask', roundId: roundId(room), turn: room.round!.turn!.number, about }, now);
const answer = (room: Room, who: number, yes: boolean, now = T) =>
  applyAction(room, room.players[who], { type: 'answer', roundId: roundId(room), questionId: room.round!.question!.id, yes }, now);

describe('perguntar', () => {
  it('a vez só passa quando todos respondem, e a resposta fica anotada para quem perguntou', () => {
    const room = table('Bia', 'Caio');
    const [ana, bia, caio] = room.players;
    ask(room);
    expect(room.round!.turn!.playerId).toBe(ana.id);
    answer(room, 1, true);
    expect(viewFor(room, ana.id, T).round!.question!.answers).toEqual({ [bia.id]: true });
    answer(room, 2, true);
    expect(room.round!.question).toBeNull();
    expect(room.round!.turn).toEqual({ playerId: bia.id, number: 2 });
    expect(viewFor(room, ana.id, T).round!.asked).toMatchObject([{ about: 'homem', answers: { [bia.id]: true, [caio.id]: true } }]);
    expect(viewFor(room, bia.id, T).round!.asked).toEqual([]);
  });

  it('quem responde vê a pergunta e o tempo, mas não o que os outros marcaram', () => {
    const room = table('Bia', 'Caio');
    ask(room);
    answer(room, 1, false);
    const seen = viewFor(room, room.players[2].id, T + 10_000).round!.question!;
    expect(seen).toMatchObject({ playerId: room.players[0].id, about: 'homem', endsIn: 20_000, answers: {} });
    expect(viewFor(room, room.players[1].id, T).round!.question!.answers).toEqual({ [room.players[1].id]: false });
  });

  it('aos 30 segundos a vez passa com as respostas que chegaram', () => {
    const room = table('Bia', 'Caio');
    ask(room);
    answer(room, 2, false);
    expect(settleQuestion(room, T + ANSWER_MS - 1)).toBe(false);
    expect(settleQuestion(room, T + ANSWER_MS)).toBe(true);
    expect(room.round!.turn!.playerId).toBe(room.players[1].id);
    expect(room.round!.asked).toHaveLength(1);
  });

  it('se ninguém responde, a vez continua com quem perguntou', () => {
    const room = table('Bia');
    ask(room);
    expect(settleQuestion(room, T + ANSWER_MS)).toBe(true);
    expect(room.round).toMatchObject({ question: null, asked: [], turn: { playerId: room.players[0].id, number: 1 } });
    ask(room);
    expect(room.round!.question).not.toBeNull();
  });

  it('recusa pergunta fora da vez, desconhecida, resposta própria e resposta atrasada', () => {
    const room = table('Bia', 'Caio');
    expect(() => ask(room, 1)).toThrow(/sua vez/);
    expect(() => ask(room, 0, 'vivo')).toThrow(/Escolha/);
    ask(room);
    expect(() => answer(room, 0, true)).toThrow(/outros/);
    const late = { type: 'answer', roundId: roundId(room), questionId: room.round!.question!.id, yes: true } as const;
    settleQuestion(room, T + ANSWER_MS);
    expect(() => applyAction(room, room.players[1], late, T + ANSWER_MS)).toThrow(/tempo/);
  });

  it('toque duplo não troca a pergunta nem a resposta, e não dá para chutar com pergunta aberta', () => {
    const room = table('Bia', 'Caio');
    ask(room);
    const { id } = room.round!.question!;
    ask(room, 0, 'mulher');
    expect(room.round!.question).toMatchObject({ id, about: 'homem' });
    answer(room, 1, true);
    answer(room, 1, false);
    expect(room.round!.question!.answers).toEqual({ [room.players[1].id]: true });
    const guess = { type: 'guess', roundId: roundId(room), turn: 1, characterId: room.round!.board[0] } as const;
    expect(() => applyAction(room, room.players[0], guess, T)).toThrow(/Espere/);
  });

  it('sair no meio não trava a pergunta', () => {
    const room = table('Bia', 'Caio', 'Davi');
    ask(room);
    answer(room, 1, true);
    answer(room, 2, true);
    applyAction(room, room.players[3], { type: 'leave' }, T);
    expect(room.round!.question).toBeNull();
    expect(room.round!.asked).toHaveLength(1);

    ask(room, 1);
    applyAction(room, room.players[1], { type: 'leave' }, T);
    expect(room.round!.question).toBeNull();
    expect(room.round!.turn!.playerId).not.toBe('');
  });

  it('pular a vez encerra a pergunta aberta', () => {
    const room = table('Bia', 'Caio');
    ask(room);
    answer(room, 1, true);
    applyAction(room, room.players[0], { type: 'pass', roundId: roundId(room), turn: 1 }, T);
    expect(room.round).toMatchObject({ question: null, turn: { number: 2 }, asked: [{ about: 'homem' }] });
  });

  it('a API confere a resposta', () => {
    expect(() => parseAction({ type: 'answer', roundId: 'x', questionId: 'y', yes: 'sim' })).toThrow();
  });
});

it('cada tema tem perguntas que fazem sentido, sem repetir', () => {
  for (const { id } of THEMES) {
    const ids = questionsFor(id).map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  }
  expect(findQuestion('turma', 'vivo')).toBeUndefined();
  expect(questionText(findQuestion('conhecidos', 'vivo')!)).toBe('Estou vivo?');
});

it('a maioria decide a anotação, e empate fica em aberto', () => {
  expect(verdict({ a: true, b: true, c: false })).toBe(true);
  expect(verdict({ a: false })).toBe(false);
  expect(verdict({ a: true, b: false })).toBeNull();
});
