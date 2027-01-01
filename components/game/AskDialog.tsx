import { useState } from 'react';
import { questionsFor, type Verb } from '@/lib/game/questions';
import { ANSWER_MS } from '@/lib/game/rules';
import { Dialog } from '../ui/Dialog';

type Props = {
  themeId: string;
  /** Perguntas que já fiz nesta rodada. */
  asked: string[];
  busy: boolean;
  onAsk: (about: string) => void;
  onPass: () => void;
  onClose: () => void;
};

const VERBS: Verb[] = ['Sou', 'Estou'];

/** Com uma pergunta escolhida, a mesa responde pelo site. Em branco, é só passar a vez: perguntou em voz alta. */
export function AskDialog({ themeId, asked, busy, onAsk, onPass, onClose }: Props) {
  const [verb, setVerb] = useState<Verb>('Sou');
  const [about, setAbout] = useState('');
  const options = questionsFor(themeId).filter((q) => q.verb === verb);
  const groups = [...new Set(options.map((q) => q.group))];
  return (
    <Dialog title="Sua pergunta" onClose={onClose}>
      <div className="ask">
        <div className="verbs" role="group" aria-label="Começo da pergunta">
          {VERBS.map((v) => (
            <button key={v} aria-pressed={v === verb} onClick={() => { setVerb(v); setAbout(''); }}>{v}</button>
          ))}
        </div>
        <select aria-label="Pergunta" value={about} onChange={(e) => setAbout(e.target.value)}>
          <option value="">Escolha...</option>
          {groups.map((group) => (
            <optgroup key={group} label={group}>
              {options.filter((q) => q.group === group).map((q) => (
                <option key={q.id} value={q.id}>{q.note}{asked.includes(q.id) ? ' (já perguntou)' : ''}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      <p>{about ? `A mesa tem ${ANSWER_MS / 1000} segundos para marcar sim ou não.` : 'Já perguntou em voz alta? Deixe em branco e passe a vez.'}</p>
      {about ? (
        <button className="btn btn-red" disabled={busy} onClick={() => onAsk(about)}>Perguntar</button>
      ) : (
        <button className="btn btn-white" disabled={busy} onClick={onPass}>Passar a vez</button>
      )}
    </Dialog>
  );
}
