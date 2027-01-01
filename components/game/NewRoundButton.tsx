import { MIN_PLAYERS } from '@/lib/game/rules';
import type { RoomView } from '@/lib/game/types';

export function NewRoundButton({ view, busy, onClick }: { view: RoomView; busy: boolean; onClick: () => void }) {
  return (
    <button className="btn btn-red" disabled={busy || view.players.length < MIN_PLAYERS} onClick={onClick}>
      {view.round?.turn ? 'Encerrar e sortear de novo' : 'Nova rodada'}
    </button>
  );
}
