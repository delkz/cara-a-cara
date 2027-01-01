import { useEffect } from 'react';
import { useCountdown } from '@/lib/client/use-countdown';
import { findQuestion, questionText } from '@/lib/game/questions';
import { nameOf } from '@/lib/game/selectors';
import type { RoomView } from '@/lib/game/types';
import { getCharacter } from '@/lib/people/themes';
import { Dialog } from '../ui/Dialog';
import { Countdown } from './Countdown';
import { PersonCard } from './PersonDialog';

type Props = {
  view: RoomView;
  question: NonNullable<NonNullable<RoomView['round']>['question']>;
  busy: boolean;
  onAnswer: (questionId: string, yes: boolean) => void;
  onClose: () => void;
};

/** Alguém perguntou pelo site: mostra quem a pessoa é, para responder certo. */
export function AnswerDialog({ view, question, busy, onAnswer, onClose }: Props) {
  const seconds = useCountdown(question.endsIn);
  useEffect(() => void navigator.vibrate?.(80), [question.id]);
  const round = view.round!;
  const about = findQuestion(round.themeId, question.about);
  const card = round.hands.find((h) => h.playerId === question.playerId)?.characterId;
  const name = nameOf(view, question.playerId);
  if (!about || !card) return null;
  const person = getCharacter(card);
  return (
    <Dialog title={`${name} pergunta`} onClose={onClose}>
      <p className="question">{questionText(about)}</p>
      <Countdown seconds={seconds} />
      <div className="yes-no">
        <button className="btn btn-green" disabled={busy || !seconds} onClick={() => onAnswer(question.id, true)}>Sim</button>
        <button className="btn btn-red" disabled={busy || !seconds} onClick={() => onAnswer(question.id, false)}>Não</button>
      </div>
      <p>{name} é <strong>{person.name}</strong></p>
      <PersonCard person={person} />
    </Dialog>
  );
}
