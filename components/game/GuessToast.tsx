import { useEffect, useRef, useState } from 'react';
import { nameOf } from '@/lib/game/selectors';
import type { RoomView } from '@/lib/game/types';
import { getCharacter } from '@/lib/people/themes';
import { points } from './Score';

/** Conta para a mesa o palpite que acabou de sair. */
export function GuessToast({ view }: { view: RoomView }) {
  const guess = view.round!.guess;
  const turn = guess?.turn;
  // Ao abrir a tela, o palpite guardado já é passado.
  const seen = useRef(turn);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (turn === undefined || turn === seen.current) return;
    seen.current = turn;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 5000);
    return () => clearTimeout(timer);
  }, [turn]);

  let text = '';
  if (visible && guess) {
    const mine = guess.playerId === view.meId;
    const who = nameOf(view, guess.playerId);
    const person = getCharacter(guess.characterId).name;
    const won = view.round!.hands.find((h) => h.playerId === guess.playerId)?.points ?? 0;
    text = guess.correct
      ? mine ? `Acertou! Você é ${person}. Ganhou ${points(won)}` : `${who} acertou: ${person}. Ganhou ${points(won)}`
      : mine ? `Errou, você não é ${person}` : `${who} chutou ${person} e errou`;
  }
  return <p className={`toast ${guess?.correct ? 'toast-good' : ''}`} role="status" hidden={!text}>{text}</p>;
}
