import { describe, expect, it } from 'vitest';
import { applyAction } from '@/lib/game/actions';
import { clashes } from '@/lib/game/board';
import { authenticate, createRoom, joinRoom, type Room } from '@/lib/game/room';
import { viewFor } from '@/lib/game/view';
import { FICHAS } from '@/lib/people/fichas';
import { ALL_PEOPLE, getCharacter, THEMES } from '@/lib/people/themes';

const T0 = 1_000_000;

function setup(names: string[], themeId = 'turma') {
  const { room, player } = createRoom(names[0], themeId, T0);
  const players = [player, ...names.slice(1).map((n) => joinRoom(room, n, T0))];
  return { room, players };
}
const start = (room: Room, host: Parameters<typeof applyAction>[1]) =>
  applyAction(room, host, { type: 'start', afterRound: room.roundCount }, T0);
const current = (room: Room) => room.players.find((p) => p.id === room.round!.turn!.playerId)!;

const guess = (room: Room, me: Parameters<typeof applyAction>[1], right: boolean) => {
  const round = room.round!;
  const mine = round.hands.find((h) => h.playerId === me.id)!.characterId;
  const characterId = right ? mine : round.board.find((id) => round.hands.every((h) => h.characterId !== id))!;
  applyAction(room, me, { type: 'guess', roundId: round.id, turn: round.turn!.number, characterId }, T0);
  return characterId;
};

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

describe('placar', () => {
  it('guarda pontos e carta de quem sai sem querer e volta com o mesmo nome', () => {
    const { room, players } = setup(['Ana', 'Bia', 'Caio']);
    start(room, players[0]);
    const me = current(room);
    guess(room, me, true);
    start(room, players[0]);
    const card = room.round!.hands.find((h) => h.playerId === me.id)!.characterId;
    applyAction(room, me, { type: 'leave' }, T0);
    expect(() => authenticate(room, me.token)).toThrow();

    const back = joinRoom(room, me.name.toUpperCase(), T0);
    expect([back.id, back.score, back.color]).toEqual([me.id, 3, me.color]);
    expect(back.token).not.toBe(me.token);
    expect(room.round!.hands.find((h) => h.playerId === me.id)!.characterId).toBe(card);
    expect(room.round!.hands).toHaveLength(3);
    expect(room.left).toHaveLength(0);
  });

  it('devolve o lugar a quem trocou de celular, mas não a quem usa o nome de alguém presente', () => {
    const { room, players } = setup(['Ana', 'Bia']);
    players[1].score = 5;
    expect(() => joinRoom(room, 'Bia', T0 + 10_000)).toThrow(/esse nome/);
    const old = players[1].token;
    const back = joinRoom(room, 'Bia', T0 + 60_000);
    expect([back.id, back.score, room.players.length]).toEqual([players[1].id, 5, 2]);
    expect(() => authenticate(room, old)).toThrow();
  });

  it('quem volta para uma sala vazia comanda e mantém os pontos', () => {
    const { room, players } = setup(['Ana', 'Bia']);
    players[1].score = 4;
    for (const p of players) applyAction(room, p, { type: 'leave' }, T0);
    const back = joinRoom(room, 'Bia', T0);
    expect([back.score, room.hostId]).toEqual([4, back.id]);
  });

  it('só quem comanda zera, e zera também quem saiu', () => {
    const { room, players } = setup(['Ana', 'Bia', 'Caio']);
    players.forEach((p) => (p.score = 2));
    applyAction(room, players[2], { type: 'leave' }, T0);
    expect(() => applyAction(room, players[1], { type: 'resetScores' }, T0)).toThrow(/Só quem comanda/);
    applyAction(room, players[0], { type: 'resetScores' }, T0);
    expect(room.players.map((p) => p.score)).toEqual([0, 0]);
    expect(joinRoom(room, 'Caio', T0).score).toBe(0);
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
    expect(() => guess(room, other, true)).toThrow(/sua vez/);

    guess(room, first, true);
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      const p = current(room);
      seen.push(p.id);
      applyAction(room, p, { type: 'pass', roundId, turn: room.round!.turn!.number }, T0);
    }
    expect(seen).not.toContain(first.id);
    expect(new Set(seen).size).toBe(2);

    const quitter = current(room);
    applyAction(room, quitter, { type: 'giveUp', roundId }, T0);
    const last = current(room);
    guess(room, last, true);
    expect(room.round!.turn).toBeNull();
    const handOf = (id: string) => room.round!.hands.find((h) => h.playerId === id)!;
    expect([handOf(first.id).place, handOf(last.id).place]).toEqual([1, 2]);
    // 3 jogadores: o primeiro leva 3, o segundo 2 e quem desiste, nada.
    expect([first.score, last.score, quitter.score]).toEqual([3, 2, 0]);
  });

  it('palpite errado passa a vez, não conta ponto e avisa a mesa sem revelar a carta', () => {
    const { room, players } = setup(['Ana', 'Bia']);
    start(room, players[0]);
    const me = current(room);
    const turn = room.round!.turn!.number;
    const wrong = guess(room, me, false);
    expect(current(room)).not.toBe(me);
    expect(me.score).toBe(0);
    expect(room.round!.guess).toEqual({ playerId: me.id, characterId: wrong, correct: false, turn });
    expect(viewFor(room, me.id, T0).round!.hands.find((h) => h.playerId === me.id)!.characterId).toBeNull();
    // Toque duplo: a vez já passou, então não vale como outro palpite.
    expect(() => applyAction(room, me, { type: 'guess', roundId: room.round!.id, turn, characterId: wrong }, T0)).toThrow(/sua vez/);
    expect(() =>
      applyAction(room, current(room), { type: 'guess', roundId: room.round!.id, turn: turn + 1, characterId: 'x' }, T0),
    ).toThrow(/tabuleiro/);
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

  it('toda pessoa tem ficha, e nenhuma ficha sobra', () => {
    expect(ALL_PEOPLE.map((p) => p.photo).sort()).toEqual(Object.keys(FICHAS).sort());
    for (const [sex, jobs, from, died, known] of Object.values(FICHAS)) {
      // Concordância: "uma atriz brasileira", "um ator brasileiro".
      if (sex === 'M') expect(from).toMatch(/(a|ense)$/);
      else expect(from).not.toMatch(/[^g]a$/);
      expect(jobs).not.toBe('');
      expect(known).toMatch(/^(se )?[a-zç]+r /);
      expect(died === 0 || died > 1800).toBe(true);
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
