import type { RoomView } from '../game/types';

const QUIET_AFTER_MS = 10 * 60_000;

/**
 * Ritmo das consultas, em ms. Na própria vez quase nada muda sem passar por este celular,
 * então dá para consultar pouco; quem espera precisa ver a vez mudar.
 * Com o servidor fora do ar, cada falha dobra a espera, até 10 s.
 */
export function pollDelay(view: RoomView | null, quietMs: number, failures = 0) {
  if (failures) return Math.min(1_000 * 2 ** failures, 10_000);
  if (quietMs > QUIET_AFTER_MS) return 10_000;
  // Pergunta aberta: as respostas aparecem conforme chegam.
  if (view?.round?.question) return 1_500;
  const turn = view?.round?.turn;
  if (!turn) return 2_000;
  return turn.playerId === view.meId ? 15_000 : 3_000;
}

/** A versão muda a cada presença gravada; o que interessa é se a tela mudaria. */
export function sameScreen(a: RoomView, b: RoomView) {
  return JSON.stringify({ ...a, version: 0 }) === JSON.stringify({ ...b, version: 0 });
}
