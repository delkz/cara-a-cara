import { findQuestion, verdict } from '@/lib/game/questions';
import type { AskedView } from '@/lib/game/types';

type Props = {
  value: string;
  onChange: (notes: string) => void;
  themeId: string;
  asked: AskedView[];
  /** Respostas que troquei à mão. */
  fixes: Record<string, boolean>;
  onFix: (questionId: string, yes: boolean) => void;
};

export function Notes({ value, onChange, themeId, asked, fixes, onFix }: Props) {
  return (
    <section className="notes">
      <label htmlFor="notes">Suas notas</label>
      {asked.length > 0 && (
        <ul className="facts" aria-label="Respostas recebidas">
          {asked.map(({ id, about, answers }) => {
            const received = verdict(answers);
            const now = fixes[id] ?? received;
            const changed = now !== received;
            const note = findQuestion(themeId, about)?.note;
            const word = now === null ? 'empate' : now ? 'sim' : 'não';
            return (
              <li key={id}>
                <button onClick={() => onFix(id, !now)} aria-label={`${note}: ${word}${changed ? ', trocado por você' : ''}. Trocar`}>
                  {note} <b className={`mark ${now === null ? '' : now ? 'is-yes' : 'is-no'}`}>{now === null ? '?' : word.toUpperCase()}</b>
                  {changed && <i title="Você trocou esta resposta">!</i>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <textarea id="notes" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Anote aqui o que já descobriu" />
      <small>{asked.length > 0 ? 'Toque numa resposta para trocar. Só aparecem neste celular.' : 'Só aparecem neste celular.'}</small>
    </section>
  );
}
