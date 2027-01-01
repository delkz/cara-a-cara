import { expect, it } from 'vitest';
import { pollDelay, sameScreen } from '@/lib/client/polling';
import type { RoomView } from '@/lib/game/types';

const view = (turn: string | null) =>
  ({ meId: 'eu', version: 1, round: { turn: turn && { playerId: turn, number: 1 } } }) as unknown as RoomView;

it('o ritmo das consultas segue a vez', () => {
  expect(pollDelay(null, 0)).toBe(2_000);
  expect(pollDelay(view(null), 0)).toBe(2_000);
  expect(pollDelay(view('outro'), 0)).toBe(3_000);
  expect(pollDelay(view('eu'), 0)).toBe(15_000);
  expect(pollDelay(view('outro'), 11 * 60_000)).toBe(10_000);
});

it('com falhas seguidas espera cada vez mais, até 10 segundos', () => {
  expect([1, 2, 3, 4, 50].map((n) => pollDelay(view('eu'), 0, n))).toEqual([2_000, 4_000, 8_000, 10_000, 10_000]);
});

it('só a versão diferente não conta como novidade', () => {
  expect(sameScreen(view('eu'), { ...view('eu'), version: 9 })).toBe(true);
  expect(sameScreen(view('eu'), view('outro'))).toBe(false);
});

it('com pergunta aberta todos consultam mais rápido', () => {
  const asking = { ...view('eu'), round: { ...view('eu').round!, question: {} } } as RoomView;
  expect(pollDelay(asking, 0)).toBe(1_500);
});
