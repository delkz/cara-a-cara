import type { RoomView } from '@/lib/game/types';
import { getCharacter } from '@/lib/people/themes';
import { points } from './Score';

export function Ranking({ view }: { view: RoomView }) {
  const hands = new Map(view.round!.hands.map((h) => [h.playerId, h]));
  const players = [...view.players].sort((a, b) => b.score - a.score);
  return (
    <ol className="ranking">
      {players.map((p) => {
        const h = hands.get(p.id);
        return (
          <li key={p.id}>
            <span className={`dot c${p.color}`}>{1 + players.filter((q) => q.score > p.score).length}</span>
            <span className="ranking-who">
              <strong>{p.name}{p.id === view.meId && ' (você)'}</strong>
              {h?.characterId && <small>{h.result === 'acertou' ? 'Acertou' : 'Desistiu'}: {getCharacter(h.characterId).name}</small>}
            </span>
            {!!h?.points && <span className="ranking-plus">+{h.points}</span>}
            <b aria-label={points(p.score)}>{p.score}</b>
          </li>
        );
      })}
    </ol>
  );
}
