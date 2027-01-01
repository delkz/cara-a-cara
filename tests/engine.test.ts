import { describe, expect, it } from 'vitest';
import { applyAction, authenticate, clashes, createRoom, joinRoom, viewFor, type Room } from '@/lib/engine';
import { getCharacter, THEMES } from '@/lib/themes';

const T0 = 1_000_000;

function setup(names: string[], themeId = 'turma') {
  const { room, player } = createRoom(names[0], themeId, T0);
  const players = [player, ...names.slice(1).map((n) => joinRoom(room, n, T0))];
  return { room, players };
}
const start = (room: Room, host: Parameters<typeof applyAction>[1]) =>
  applyAction(room, host, { type: 'start', afterRound: room.roundCount }, T0);
const current = (room: Room) => room.players.find((p) => p.id === room.round!.turn!.playerId)!;

describe('sala', () => {
  it('aceita no máximo 4 jogadores e recusa nome repetido', () => {
    const { room } = setup(['Ana', 'Bia', 'Caio']);
    expect(() => joinRoom(room, ' ana ', T0)).toThrow(/esse nome/);
    joinRoom(room, 'Davi', T0);
    expect(() => joinRoom(room, 'Eva', T0)).toThrow(/4 jogadores/);
    expect(new Set(room.players.map((p) => p.color)).size).toBe(4);
  });

  it('não começa com uma pessoa só nem por quem não comanda', () => {
    const solo = setup(['Ana']);
    expect(() => start(solo.room, solo.players[0])).toThrow(/2 jogadores/);
    const duo = setup(['Ana', 'Bia']);
    expect(() => start(duo.room, duo.players[1])).toThrow(/Só quem comanda/);
  });

  it('recusa token errado', () => {
    const { room, players } = setup(['Ana']);
    expect(() => authenticate(room, 'x')).toThrow();
    expect(() => authenticate(room, null)).toThrow();
    expect(authenticate(room, players[0].token).id).toBe(players[0].id);
  });

  it('passa o comando quando quem comanda sai ou some', () => {
    const { room, players } = setup(['Ana', 'Bia', 'Caio']);
    expect(() => applyAction(room, players[1], { type: 'claimHost' }, T0 + 5_000)).toThrow();
    applyAction(room, players[1], { type: 'claimHost' }, T0 + 120_000);
    expect(room.hostId).toBe(players[1].id);
    applyAction(room, players[1], { type: 'leave' }, T0);
    expect(room.players.map((p) => p.id)).toContain(room.hostId);
  });
});

describe('rodada', () => {
  it('nunca manda a própria pessoa para quem ainda não revelou', () => {
    for (const theme of THEMES) {
      const { room, players } = setup(['Ana', 'Bia', 'Caio', 'Davi'], theme.id);
      start(room, players[0]);
      expect(new Set(room.round!.hands.map((h) => h.characterId)).size).toBe(4);
      expect(room.round!.board).toHaveLength(24);
      for (const p of players) {
        const view = viewFor(room, p.id, T0);
        const mine = room.round!.hands.find((h) => h.playerId === p.id)!.characterId;
        expect(room.round!.board).toContain(mine);
        expect(view.round!.hands.find((h) => h.playerId === p.id)!.characterId).toBeNull();
        expect(view.round!.hands.filter((h) => h.characterId)).toHaveLength(3);
        // Fora do tabuleiro (igual para todos), a própria pessoa não aparece em lugar nenhum.
        const rest = JSON.stringify({ ...view, round: { ...view.round, board: [] } });
        expect(rest).not.toContain(`"${mine}"`);
        for (const q of players) expect(rest).not.toContain(q.token);
      }
    }
  });

  it('gira a vez, pula quem já revelou e termina quando todos revelam', () => {
    const { room, players } = setup(['Ana', 'Bia', 'Caio']);
    start(room, players[0]);
    const roundId = room.round!.id;
    const first = current(room);
    const other = players.find((p) => p !== first)!;
    expect(() => applyAction(room, other, { type: 'reveal', roundId, result: 'acertou' }, T0)).toThrow(/sua vez/);

    applyAction(room, first, { type: 'reveal', roundId, result: 'acertou' }, T0);
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      const p = current(room);
      seen.push(p.id);
      applyAction(room, p, { type: 'pass', roundId, turn: room.round!.turn!.number }, T0);
    }
    expect(seen).not.toContain(first.id);
    expect(new Set(seen).size).toBe(2);

    applyAction(room, current(room), { type: 'reveal', roundId, result: 'desistiu' }, T0);
    const last = current(room);
    applyAction(room, last, { type: 'reveal', roundId, result: 'acertou' }, T0);
    expect(room.round!.turn).toBeNull();
    const place = (id: string) => room.round!.hands.find((h) => h.playerId === id)!.place;
    expect([place(first.id), place(last.id)]).toEqual([1, 2]);
  });

  it('ignora toque duplo em passar e em sortear', () => {
    const { room, players } = setup(['Ana', 'Bia', 'Caio']);
    start(room, players[0]);
    applyAction(room, players[0], { type: 'start', afterRound: 0 }, T0);
    expect(room.roundCount).toBe(1);
    const p = current(room);
    const pass = { type: 'pass', roundId: room.round!.id, turn: 1 } as const;
    applyAction(room, p, pass, T0);
    applyAction(room, p, pass, T0);
    expect(room.round!.turn!.number).toBe(2);
  });

  it('segue o jogo quando alguém sai na própria vez e encerra se sobrar um', () => {
    const { room, players } = setup(['Ana', 'Bia', 'Caio']);
    start(room, players[0]);
    applyAction(room, current(room), { type: 'leave' }, T0);
    expect(room.players).toContain(current(room));
    applyAction(room, current(room), { type: 'leave' }, T0);
    expect(room.round).toBeNull();
  });

  it('quem entra no meio espera a próxima rodada', () => {
    const { room, players } = setup(['Ana', 'Bia']);
    start(room, players[0]);
    const late = joinRoom(room, 'Caio', T0);
    expect(viewFor(room, late.id, T0).round!.hands.map((h) => h.playerId)).not.toContain(late.id);
    start(room, players[0]);
    expect(room.round!.hands).toHaveLength(3);
  });

  it('mantém na mesa quem saiu da lista no meio de uma partida', () => {
    expect(getCharacter('famosos-br-alguem-antigo').name).toBe('Alguem Antigo');
  });

  it('mistura as áreas: nada de três jogadores de futebol lado a lado', () => {
    const { room, players } = setup(['Ana', 'Bia', 'Caio', 'Davi'], 'conhecidos');
    let before: string[] = [];
    for (let i = 0; i < 120; i++) {
      start(room, players[0]);
      expect(new Set(room.round!.hands.map((h) => h.characterId)).size).toBe(4);
      const ids = room.round!.board;
      const board = ids.map((id) => getCharacter(id));
      const perGroup = Object.values(Object.groupBy(board, (c) => c.group!)).map((g) => g!.length);
      expect(new Set(ids).size).toBe(24);
      expect(Math.max(...perGroup)).toBeLessThanOrEqual(Math.ceil(24 / perGroup.length));
      // Em 24 cartas há 77 pares de vizinhos nas três larguras.
      expect(clashes(board)).toBeLessThanOrEqual(5);
      expect(ids.filter((id) => before.includes(id))).toHaveLength(0);
      before = ids;
    }
  });

  it('não repete pessoa até o tema acabar', () => {
    const { room, players } = setup(['Ana', 'Bia', 'Caio', 'Davi']);
    const dealt: string[] = [];
    for (let i = 0; i < 6; i++) {
      start(room, players[0]);
      dealt.push(...room.round!.hands.map((h) => h.characterId));
    }
    expect(new Set(dealt).size).toBe(24);
    start(room, players[0]);
    expect(room.round!.hands).toHaveLength(4);
  });
});
