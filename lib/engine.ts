import { randomBytes, randomInt } from 'node:crypto';
import { getTheme } from './themes';
import type { Action, Result, RoomView } from './types';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
export const BOARD_SIZE = 24;
const ONLINE_MS = 45_000;
const HOST_AWAY_MS = 90_000;
/** De quanto em quanto tempo uma consulta regrava a presença do jogador. */
export const SEEN_EVERY_MS = 25_000;

type Player = { id: string; token: string; name: string; color: number; lastSeen: number };
type Hand = { playerId: string; characterId: string; result: Result | null; place: number | null };

export type Room = {
  code: string;
  version: number;
  hostId: string;
  themeId: string;
  players: Player[];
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
    roundCount: 0,
    used: [],
    round: null,
  };
  return { room, player };
}

export function joinRoom(room: Room, rawName: unknown, now: number): Player {
  const name = cleanName(rawName);
  if (room.players.length >= MAX_PLAYERS) {
    throw new GameError('A sala já tem 4 jogadores.', 409);
  }
  const same = (p: Player) => p.name.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR');
  if (room.players.some(same)) {
    throw new GameError('Já tem alguém com esse nome na sala. Use outro.', 409);
  }
  const color = [0, 1, 2, 3].find((c) => room.players.every((p) => p.color !== c)) ?? 0;
  const player = newPlayer(name, color, now);
  room.players.push(player);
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

function startRound(room: Room) {
  if (room.players.length < MIN_PLAYERS) {
    throw new GameError('Precisa de pelo menos 2 jogadores.', 409);
  }
  const theme = getTheme(room.themeId)!;
  const all = theme.characters.map((c) => c.id);
  let fresh = all.filter((id) => !room.used.includes(id));
  if (fresh.length < room.players.length) {
    room.used = [];
    fresh = all;
  }
  const dealt = shuffle(fresh).slice(0, room.players.length);
  const fillers = shuffle(all.filter((id) => !dealt.includes(id))).slice(0, BOARD_SIZE - dealt.length);
  const order = new Map(all.map((id, i) => [id, i]));
  room.used.push(...dealt);
  room.roundCount += 1;
  room.round = {
    id: randomBytes(6).toString('hex'),
    number: room.roundCount,
    themeId: theme.id,
    // Ordem do tema (fixa), para o tabuleiro não dar pista de quem foi sorteado.
    board: [...dealt, ...fillers].sort((a, b) => order.get(a)! - order.get(b)!),
    turn: { playerId: room.players[randomInt(room.players.length)].id, number: 1 },
    hands: room.players.map((p, i) => ({
      playerId: p.id,
      characterId: dealt[i],
      result: null,
      place: null,
    })),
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
    case 'reveal': {
      if (action.result !== 'acertou' && action.result !== 'desistiu') {
        throw new GameError('Resultado inválido.');
      }
      if (!room.round || room.round.id !== action.roundId) {
        throw new GameError('Essa rodada já acabou.', 409);
      }
      const hand = room.round.hands.find((h) => h.playerId === me.id);
      if (!hand) throw new GameError('Você entra na próxima rodada.', 409);
      if (hand.result) return;
      if (room.round.turn?.playerId !== me.id) throw new GameError('Espere a sua vez.', 409);
      if (action.result === 'acertou') {
        hand.place = Math.max(0, ...room.round.hands.map((h) => h.place ?? 0)) + 1;
      }
      hand.result = action.result;
      return nextTurn(room.round);
    }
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
    })),
    round: room.round && {
      id: room.round.id,
      number: room.round.number,
      themeId: room.round.themeId,
      board: room.round.board,
      turn: room.round.turn,
      hands: room.round.hands.map((h) => ({
        ...h,
        characterId: h.playerId === meId && !h.result ? null : h.characterId,
      })),
    },
  };
}
