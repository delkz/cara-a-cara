import { useCountdown } from '@/lib/client/use-countdown';
import { findQuestion, questionText, verdict } from '@/lib/game/questions';
import { nameOf, playerOf } from '@/lib/game/selectors';
import type { RoomView } from '@/lib/game/types';
import { Dialog } from '../ui/Dialog';
import { Countdown } from './Countdown';

/** Para quem perguntou: o que cada um marcou, ao vivo, e depois o resultado. */
export function AnswersDialog({ view, questionId, onClose }: { view: RoomView; questionId: string; onClose: () => void }) {
  const round = view.round!;
  const open = round.question?.id === questionId ? round.question : null;
  const seconds = useCountdown(open?.endsIn ?? 0);
  const asked = open ?? round.asked.find((a) => a.id === questionId);
  if (!asked) {
    return (
      <Dialog title="Ninguém respondeu" onClose={onClose}>
        <p>O tempo acabou sem respostas. A vez continua com você.</p>
        <button className="btn btn-white" onClick={onClose}>Entendi</button>
      </Dialog>
    );
  }
  const about = findQuestion(round.themeId, asked.about)!;
  const players = round.hands.map((h) => h.playerId).filter((id) => id !== view.meId || id in asked.answers);
  const result = verdict(asked.answers);
  return (
    <Dialog title={questionText(about)} onClose={onClose}>
      <ul className="answers" role="status">
        {players.map((id) => (
          <li key={id}>
            <span className={`dot c${playerOf(view, id)?.color}`} />
            <span className="player-name">{nameOf(view, id)}</span>
            {id in asked.answers
              ? <span>marcou <b className={`mark ${asked.answers[id] ? 'is-yes' : 'is-no'}`}>{asked.answers[id] ? 'SIM' : 'NÃO'}</b></span>
              : <span className="player-tag">{open ? 'pensando...' : 'não respondeu'}</span>}
          </li>
        ))}
      </ul>
      {open ? (
        <Countdown seconds={seconds} />
      ) : (
        <>
          <p>{result === null ? 'Deu empate. Ficou com “?” nas suas notas.' : `Anotado: ${about.note} ${result ? 'SIM' : 'NÃO'}.`}</p>
          <button className="btn btn-white" onClick={onClose}>Entendi</button>
        </>
      )}
    </Dialog>
  );
}
