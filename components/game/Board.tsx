import { getCharacter, type Character } from '@/lib/people/themes';
import { Face } from '../face/Face';
import { Name } from './Name';

type Props = {
  board: string[];
  /** Cartas dos outros jogadores: já nascem descartadas e não voltam. */
  taken: Set<string | null>;
  down: string[];
  standing: number;
  onToggle: (id: string) => void;
  hold: (person: Character | null, onTap: () => void) => React.HTMLAttributes<HTMLElement>;
};

export function Board({ board, taken, down, standing, onToggle, hold }: Props) {
  return (
    <section className="board" aria-label={`Tabuleiro, ${standing} de pé`}>
      {board.map((id) => {
        const c = getCharacter(id);
        const fixed = taken.has(id);
        const isDown = fixed || down.includes(id);
        return (
          <button
            key={id}
            className={`tile ${isDown ? 'is-down' : ''}`}
            aria-pressed={isDown}
            aria-label={`${c.name}, ${isDown ? 'descartado' : 'de pé'}`}
            aria-disabled={fixed}
            {...hold(c, () => !fixed && onToggle(id))}
          >
            <span className="tile-in">
              <span className="tile-front"><Face character={c} /><Name className="tile-name">{c.name}</Name></span>
              <span className="tile-back"><Name className="tile-back-name">{c.name}</Name></span>
            </span>
          </button>
        );
      })}
      <p className="board-hint">Não conhece alguém? Segure o dedo na carta.</p>
    </section>
  );
}
