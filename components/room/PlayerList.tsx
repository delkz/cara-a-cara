import { isHost } from '@/lib/game/selectors';
import type { RoomProps } from './props';

export function PlayerList({ view, run, busy }: RoomProps) {
  return (
    <ul className="players">
      {view.players.map((p) => (
        <li key={p.id} className={p.online ? '' : 'away'}>
          <span className={`dot c${p.color}`} />
          <span className="player-name">{p.name}{p.id === view.meId && ' (você)'}</span>
          <span className="player-tag">{!p.online ? 'ausente' : p.id === view.hostId ? 'comanda a sala' : ''}</span>
          {view.roundCount > 0 && <b className="player-score">{p.score} pts</b>}
          {isHost(view) && p.id !== view.meId && (
            <button className="quiet" disabled={busy} onClick={() => run({ type: 'remove', playerId: p.id })} aria-label={`Tirar ${p.name} da sala`}>
              Tirar
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
