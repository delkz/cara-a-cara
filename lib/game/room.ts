import { randomBytes, randomInt } from 'node:crypto';
import { GameError } from './errors';
import { nextTurn } from './round';
import { CODE_LENGTH, HOST_AWAY_MS, MAX_PLAYERS, MIN_PLAYERS, NAME_MAX, ONLINE_MS } from './rules';
import type { AskedView, HandView, RoomView } from './types';

export type Player = { id: string; token: string; name: string; color: number; lastSeen: number; score: number };
export type Hand = HandView & { characterId: string };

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
  round: Round | null;
};

export type Round = {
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
  /** Pergunta aberta, esperando a mesa. */
  question: (AskedView & { askedAt: number }) | null;
  /** Perguntas já respondidas, de todos os jogadores. */
  asked: AskedView[];
};

const CODE_LETTERS = 'ABCDEFGHJKLMNPRSTUVXZ';
export const newCode = () =>
  Array.from({ length: CODE_LENGTH }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join('');

function cleanName(raw: unknown) {
  const name = typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim() : '';
  if (!name) throw new GameError('Escreva seu nome para entrar.');
  if (name.length > NAME_MAX) throw new GameError(`Use um nome de até ${NAME_MAX} letras.`);
  return name;
}

const newToken = () => randomBytes(24).toString('base64url');

function newPlayer(name: string, color: number, now: number): Player {
  return {
    id: randomBytes(6).toString('hex'),
    token: newToken(),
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
  const token = newToken();

  const seated = room.players.find(same);
  if (seated) {
    if (now - seated.lastSeen < ONLINE_MS) {
      throw new GameError('Já tem alguém com esse nome na sala. Se for você, espere 1 minuto e tente de novo.', 409);
    }
    // Trocou de navegador ou de celular: senta no mesmo lugar.
    return Object.assign(seated, { token, lastSeen: now });
  }
  if (room.players.length >= MAX_PLAYERS) throw new GameError(`A sala já tem ${MAX_PLAYERS} jogadores.`, 409);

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

export const hostAway = (room: Room, now: number) => {
  const host = room.players.find((p) => p.id === room.hostId);
  return !host || now - host.lastSeen > HOST_AWAY_MS;
};

export function removePlayer(room: Room, playerId: string) {
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return;
  const hand = room.round?.hands.find((h) => h.playerId === playerId);
  room.left = [...room.left, { player, hand, roundId: room.round?.id }].slice(-MAX_LEFT);
  room.players = room.players.filter((p) => p.id !== playerId);
  if (room.round) {
    if (room.round.question?.playerId === playerId) room.round.question = null;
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
