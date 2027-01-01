import { playerOf } from '@/lib/game/selectors';
import type { HandView, RoomView } from '@/lib/game/types';
import { getCharacter, type Character } from '@/lib/people/themes';
import { Face } from '../face/Face';
import { Name } from './Name';
import { Score } from './Score';

type Props = {
  view: RoomView;
  covered: boolean;
  onToggle: () => void;
  hold: (person: Character | null, onTap: () => void) => React.HTMLAttributes<HTMLElement>;
};

const outcome = (h: HandView) => (h.result === 'acertou' ? `${h.place}º lugar` : 'desistiu');

/** A pessoa de cada jogador. A minha fica escondida de mim até eu revelar. */
export function Hands({ view, covered, onToggle, hold }: Props) {
  const { hands, turn } = view.round!;
  const look = (playerId: string) => `hand c${playerOf(view, playerId)!.color} ${turn?.playerId === playerId ? 'is-turn' : ''}`;
  const mine = hands.find((h) => h.playerId === view.meId)!;
  const me = mine.characterId ? getCharacter(mine.characterId) : null;
  return (
    <section className="hands" aria-label="Pessoas sorteadas">
      {hands.filter((h) => h !== mine).map((h) => {
        const p = playerOf(view, h.playerId)!;
        const c = getCharacter(h.characterId!);
        return (
          <button
            key={h.playerId}
            className={`${look(p.id)} ${covered ? 'is-covered' : ''}`}
            {...hold(covered ? null : c, onToggle)}
            aria-label={covered ? `Ver a pessoa de ${p.name}` : `${p.name} é ${c.name}. Tapar`}
          >
            <span className="hand-owner"><span>{p.name}</span><Score value={p.score} /></span>
            {covered ? <span className="face face-cover">Toque para ver</span> : <Face character={c} />}
            <Name className="hand-name">{covered ? '\u00a0' : c.name}</Name>
            {h.result && <span className="hand-result">{outcome(h)}</span>}
          </button>
        );
      })}
      <div className={look(view.meId)}>
        <span className="hand-owner"><span>Você</span><Score value={playerOf(view, view.meId)!.score} /></span>
        {me ? <Face character={me} /> : <span className="face face-me">?</span>}
        <Name className="hand-name">{me ? me.name : '\u00a0'}</Name>
        {mine.result && <span className="hand-result">{outcome(mine)}</span>}
      </div>
    </section>
  );
}
