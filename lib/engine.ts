import { randomBytes, randomInt } from 'node:crypto';
import { getTheme, type Character } from './themes';
import type { Action, HandView, RoomView } from './types';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
export const BOARD_SIZE = 24;
const ONLINE_MS = 45_000;
const HOST_AWAY_MS = 90_000;
/** De quanto em quanto tempo uma consulta regrava a presença do jogador. */
export const SEEN_EVERY_MS = 25_000;

type Player = { id: string; token: string; name: string; color: number; lastSeen: number; score: number };
type Hand = HandView & { characterId: string };

export type Room = {
  code: string;
  version: number;
  /** Última jogada ou entrada. Só olhar a tela não conta. */
  activeAt?: number;
  hostId: string;
  themeId: string;
  players: Player[];
  /** Quem saiu, com pontos e carta: volta de onde parou se entrar com o mesmo nome. */
  left: { player: Player; roundId?: string; hand?: Hand }[];
  roundCount: number;
  /** Pessoas já sorteadas no tema atual, para não repetir até o tema acabar. */
  used: string[];
  round: {
    id: string;
    number: number;
    themeId: string;
    board: string[];
    /** null quando todos já revelaram */
    turn: { playerId: string; number: number } | null;
    hands: Hand[];
    /** Jogadores no sorteio: quanto vale o 1º lugar. */
    size: number;
    /** Quantos já acertaram. */
    solved: number;
    guess: NonNullable<RoomView['round']>['guess'];
  } | null;
};

export class GameError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

const CODE_LETTERS = 'ABCDEFGHJKLMNPRSTUVXZ';
export const newCode = () =>
  Array.from({ length: 4 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join('');
export const normalizeCode = (code: string) => code.trim().toUpperCase();

function shuffle<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function cleanName(raw: unknown) {
  const name = typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim() : '';
  if (!name) throw new GameError('Escreva seu nome para entrar.');
  if (name.length > 16) throw new GameError('Use um nome de até 16 letras.');
  return name;
}

function newPlayer(name: string, color: number, now: number): Player {
  return {
    id: randomBytes(6).toString('hex'),
    token: randomBytes(24).toString('base64url'),
    name,
    color,
    lastSeen: now,
    score: 0,
  };
}

export function createRoom(rawName: unknown, themeId: string, now: number) {
  const player = newPlayer(cleanName(rawName), 0, now);
  const room: Room = {
    code: newCode(),
    version: 1,
    hostId: player.id,
    themeId,
    players: [player],
    left: [],
    roundCount: 0,
    used: [],
    round: null,
  };
  return { room, player };
}

const MAX_LEFT = 12;

export function joinRoom(room: Room, rawName: unknown, now: number): Player {
  const name = cleanName(rawName);
  const same = (p: Player) => p.name.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR');
  const { token } = newPlayer(name, 0, now);

  const seated = room.players.find(same);
  if (seated) {
    if (now - seated.lastSeen < ONLINE_MS) {
      throw new GameError('Já tem alguém com esse nome na sala. Se for você, espere 1 minuto e tente de novo.', 409);
    }
    // Trocou de navegador ou de celular: senta no mesmo lugar.
    return Object.assign(seated, { token, lastSeen: now });
  }
  if (room.players.length >= MAX_PLAYERS) throw new GameError('A sala já tem 4 jogadores.', 409);

  const free = (color: number) => room.players.every((p) => p.color !== color);
  const back = room.left.find((l) => same(l.player));
  const color = back && free(back.player.color) ? back.player.color : ([0, 1, 2, 3].find(free) ?? 0);
  const player = back ? { ...back.player, token, color, lastSeen: now } : newPlayer(name, color, now);
  if (!room.players.length) room.hostId = player.id;
  room.players.push(player);
  if (back) {
    room.left = room.left.filter((l) => l !== back);
    const { hand, roundId } = back;
    // A carta só volta se a rodada ainda for a mesma e der para jogar com ela.
    if (hand && room.round?.id === roundId && (room.round!.turn || hand.result)) room.round!.hands.push(hand);
  }
  return player;
}

export function authenticate(room: Room, token: string | null): Player {
  const player = token ? room.players.find((p) => p.token === token) : undefined;
  if (!player) throw new GameError('Você não está nesta sala.', 401);
  return player;
}

const hostAway = (room: Room, now: number) => {
  const host = room.players.find((p) => p.id === room.hostId);
  return !host || now - host.lastSeen > HOST_AWAY_MS;
};

/**
 * Escolhe quem vai ao tabuleiro: as áreas entram em partes iguais e, dentro de cada uma,
 * vem antes quem não estava no tabuleiro passado e, depois, quem ainda não foi sorteado.
 */
function pickBoard(characters: Character[], used: Set<string>, last: Set<string>) {
  const rank = (c: Character) => (last.has(c.id) ? 2 : 0) + (used.has(c.id) ? 1 : 0);
  const groups = Map.groupBy(shuffle(characters), (c) => c.group ?? '');
  const queues = shuffle([...groups.values()].map((g) => g.sort((a, b) => rank(a) - rank(b))));
  const board: Character[] = [];
  while (board.length < BOARD_SIZE && queues.some((q) => q.length)) {
    for (const queue of queues) {
      const next = board.length < BOARD_SIZE ? queue.shift() : undefined;
      if (next) board.push(next);
    }
  }
  return board;
}

/** Larguras do tabuleiro: 4 colunas em pé, 6 deitado, 8 em tela grande. */
const COLUMNS = [4, 6, 8];

/** Quantas cartas vizinhas são da mesma área. */
export function clashes(board: Pick<Character, 'group'>[]) {
  const same = (i: number, j: number) => !!board[i].group && board[i].group === board[j]?.group;
  return board.reduce(
    (n, _, i) => n + Number(same(i, i + 1)) + COLUMNS.reduce((m, cols) => m + Number(same(i, i + cols)), 0),
    0,
  );
}

/** Embaralha; entre várias tentativas, fica com a que tem menos vizinhos da mesma área. */
function arrange(board: Character[]) {
  let best = shuffle(board);
  for (let i = 0; i < 300 && clashes(best) > 0; i++) {
    const other = shuffle(board);
    if (clashes(other) < clashes(best)) best = other;
  }
  return best;
}

function startRound(room: Room) {
  const count = room.players.length;
  if (count < MIN_PLAYERS) throw new GameError('Precisa de pelo menos 2 jogadores.', 409);
  const theme = getTheme(room.themeId)!;
  const last = new Set(room.round?.board);
  const fresh = (c: Character) => !room.used.includes(c.id);
  if (theme.characters.filter(fresh).length < count) room.used = [];
  const board = arrange(pickBoard(theme.characters, new Set(room.used), last));
  // Sorteia entre as cartas já escolhidas: nada no tabuleiro dá pista de quem saiu.
  const dealt = shuffle(board).sort((a, b) => Number(fresh(b)) - Number(fresh(a))).slice(0, count).map((c) => c.id);
  room.used.push(...dealt);
  room.roundCount += 1;
  room.round = {
    id: randomBytes(6).toString('hex'),
    number: room.roundCount,
    themeId: theme.id,
    board: board.map((c) => c.id),
    turn: { playerId: room.players[randomInt(count)].id, number: 1 },
    hands: room.players.map((p, i) => ({
      playerId: p.id,
      characterId: dealt[i],
      result: null,
      place: null,
      points: 0,
    })),
    size: count,
    solved: 0,
    guess: null,
  };
}

/** Passa a vez para o próximo que ainda não revelou; sem ninguém, a rodada termina. */
function nextTurn(round: NonNullable<Room['round']>) {
  if (!round.turn) return;
  const { playerId, number } = round.turn;
  const from = round.hands.findIndex((h) => h.playerId === playerId);
  const next = round.hands
    .map((_, i) => round.hands[(from + 1 + i) % round.hands.length])
    .find((h) => !h.result);
  round.turn = next ? { playerId: next.playerId, number: number + 1 } : null;
}

function removePlayer(room: Room, playerId: string) {
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return;
  const hand = room.round?.hands.find((h) => h.playerId === playerId);
  room.left = [...room.left, { player, hand, roundId: room.round?.id }].slice(-MAX_LEFT);
  room.players = room.players.filter((p) => p.id !== playerId);
  if (room.round) {
    if (room.round.turn?.playerId === playerId) nextTurn(room.round);
    room.round.hands = room.round.hands.filter((h) => h.playerId !== playerId);
    // Sobrou gente de menos para continuar: volta para a sala de espera.
    if (room.round.hands.length < MIN_PLAYERS) room.round = null;
    else if (room.round.turn?.playerId === playerId) room.round.turn = null;
  }
  if (room.hostId === playerId && room.players.length) {
    room.hostId = room.players.reduce((a, b) => (b.lastSeen > a.lastSeen ? b : a)).id;
  }
}

/** Mão de quem está na vez; sem `hand` se a pessoa já revelou a sua. */
function handInTurn(room: Room, me: Player, roundId: string) {
  const round = room.round;
  if (!round || round.id !== roundId) throw new GameError('Essa rodada já acabou.', 409);
  const hand = round.hands.find((h) => h.playerId === me.id);
  if (!hand) throw new GameError('Você entra na próxima rodada.', 409);
  if (hand.result) return { round, hand: null };
  if (round.turn?.playerId !== me.id) throw new GameError('Espere a sua vez.', 409);
  return { round, hand };
}

export function applyAction(room: Room, me: Player, action: Action, now: number) {
  const requireHost = () => {
    if (room.hostId !== me.id) throw new GameError('Só quem comanda a sala pode fazer isso.', 403);
  };
  switch (action.type) {
    case 'theme':
      requireHost();
      if (!getTheme(action.themeId)) throw new GameError('Esse tema não existe.');
      if (room.themeId !== action.themeId) {
        room.themeId = action.themeId;
        room.used = [];
      }
      return;
    case 'start':
      requireHost();
      // Toque duplo ou pedido repetido: a rodada já foi sorteada.
      if (action.afterRound !== room.roundCount) return;
      return startRound(room);
    case 'guess': {
      const { round, hand } = handInTurn(room, me, action.roundId);
      // Toque duplo ou tela atrasada: esse palpite já foi dado.
      if (!hand || round.turn!.number !== action.turn) return;
      if (!round.board.includes(action.characterId)) throw new GameError('Escolha alguém do tabuleiro.');
      const correct = hand.characterId === action.characterId;
      round.guess = { playerId: me.id, characterId: action.characterId, correct, turn: action.turn };
      if (correct) {
        round.solved += 1;
        hand.result = 'acertou';
        hand.place = round.solved;
        hand.points = Math.max(1, round.size - round.solved + 1);
        me.score += hand.points;
      }
      return nextTurn(round);
    }
    case 'giveUp': {
      const { round, hand } = handInTurn(room, me, action.roundId);
      if (!hand) return;
      hand.result = 'desistiu';
      return nextTurn(round);
    }
    case 'resetScores':
      requireHost();
      for (const p of [...room.players, ...room.left.map((l) => l.player)]) p.score = 0;
      return;
    case 'pass': {
      const turn = room.round?.id === action.roundId ? room.round.turn : null;
      // Toque duplo ou tela atrasada: essa vez já passou.
      if (!turn || turn.number !== action.turn) return;
      // Quem comanda a sala pode pular alguém que esqueceu de passar.
      if (turn.playerId !== me.id) requireHost();
      return nextTurn(room.round!);
    }
    case 'remove':
      requireHost();
      if (action.playerId === me.id) throw new GameError('Para sair, use "Sair da sala".');
      return removePlayer(room, action.playerId);
    case 'claimHost':
      if (!hostAway(room, now)) throw new GameError('Quem comanda a sala ainda está conectado.', 409);
      room.hostId = me.id;
      return;
    case 'leave':
      return removePlayer(room, me.id);
    default:
      throw new GameError('Ação desconhecida.');
  }
}

export function viewFor(room: Room, meId: string, now: number): RoomView {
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
        characterId: h.playerId === meId && !h.result ? null : h.characterId,
      })),
    },
  };
}
