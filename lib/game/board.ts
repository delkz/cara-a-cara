import type { Character } from '../people/themes';
import { shuffle } from './random';
import { BOARD_SIZE } from './rules';

/**
 * Escolhe quem vai ao tabuleiro: as áreas entram em partes iguais e, dentro de cada uma,
 * vem antes quem não estava no tabuleiro passado e, depois, quem ainda não foi sorteado.
 */
export function pickBoard(characters: Character[], used: Set<string>, last: Set<string>) {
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

/** Larguras do tabuleiro em styles/game.css: 4 colunas em pé, 6 deitado ou tablet, 8 em tela grande. */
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
export function arrange(board: Character[]) {
  let best = shuffle(board);
  let fewest = clashes(best);
  for (let i = 0; i < 300 && fewest > 0; i++) {
    const other = shuffle(board);
    const count = clashes(other);
    if (count < fewest) [best, fewest] = [other, count];
  }
  return best;
}
