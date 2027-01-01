import { expect, type Page } from '@playwright/test';
import type { RoomView } from '../../lib/game/types';

/** Nomes compridos de propósito: o layout tem de aguentar o pior caso. */
const BOARD = [
  'fernanda-montenegro', 'neymar', 'rainha-elizabeth', 'leonardo-dicaprio', 'reynaldo-gianecchini', 'max-verstappen',
  'martin-luther-king', 'ivete-sangalo', 'scarlett-johansson', 'chaves', 'emerson-fittipaldi', 'alexandre-de-moraes',
  'freddie-mercury', 'hebe-camargo', 'rubens-barrichello', 'bad-bunny', 'princesa-diana', 'whindersson-nunes',
  'schwarzenegger', 'zeca-pagodinho', 'renata-vasconcellos', 'einstein', 'rebeca-andrade', 'lula',
].map((photo) => `conhecidos-${photo}`);

const player = (id: string, name: string, color: number, score: number, online = true) => ({ id, name, color, score, online });

export function lobby(): RoomView {
  return {
    code: 'TEST', version: 1, meId: 'eu', hostId: 'eu', hostAway: false, themeId: 'conhecidos', roundCount: 0, round: null,
    players: [
      player('eu', 'Ana', 0, 0),
      player('p2', 'Maria Aparecida', 1, 0),
      player('p3', 'Wanderson Wilson', 2, 0, false),
      player('p4', 'Zé', 3, 0),
    ],
  };
}

export function playing({ myTurn = false, over = false, question = '', asked = false } = {}): RoomView {
  const view = lobby();
  const hand = (playerId: string, characterId: string | null) =>
    ({ playerId, characterId, result: null, place: null, points: 0 }) as NonNullable<RoomView['round']>['hands'][number];
  view.players.forEach((p, i) => (p.score = [12, 7, 103, 0][i]));
  view.roundCount = 12;
  view.round = {
    id: 'rodada', number: 12, themeId: 'conhecidos', board: BOARD, guess: null, question: null, asked: [],
    turn: { playerId: myTurn ? 'eu' : 'p3', number: 5 },
    hands: [hand('eu', null), hand('p2', BOARD[0]), hand('p3', BOARD[4]), hand('p4', BOARD[15])],
  };
  if (question) {
    view.round.turn = { playerId: question, number: 5 };
    view.round.question = { id: 'q9', playerId: question, about: 'ator', endsIn: 24_000, answers: question === 'eu' ? { p2: true, p4: false } : {} };
  }
  if (asked) {
    const abouts = ['homem', 'latina', 'vivo', 'empresario', 'chapeu', 'internet'];
    view.round.asked = abouts.map((about, i) => ({ id: `q${i}`, playerId: 'eu', about, answers: { p2: i % 2 === 0, p3: i === 4 ? false : i % 2 === 0 } }));
  }
  if (over) {
    view.round.turn = null;
    view.round.guess = { playerId: 'p2', characterId: BOARD[0], correct: true, turn: 9 };
    view.round.hands.forEach((h, i) => {
      h.characterId ??= BOARD[2];
      Object.assign(h, i < 3 ? { result: 'acertou', place: i + 1, points: 4 - i } : { result: 'desistiu' });
    });
  }
  return view;
}

/** Abre a sala com um estado fixo, sem servidor: toda execução vê a mesma tela. */
export async function openFixture(page: Page, view: RoomView) {
  await page.unroute('**/api/rooms/TEST');
  await page.route('**/api/rooms/TEST', (route) => route.fulfill({ json: view }));
  await page.addInitScript(() => localStorage.setItem('cara-a-cara:sala:TEST', '"chave"'));
  await page.goto('/s/TEST');
  await expect(page.locator('.lobby, .game')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
