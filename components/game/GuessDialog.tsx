import { useState } from 'react';
import { getCharacter } from '@/lib/people/themes';
import { Face } from '../face/Face';
import { ConfirmButton } from '../ui/ConfirmButton';
import { Dialog } from '../ui/Dialog';
import { Name } from './Name';

type Props = {
  standing: string[];
  dropped: string[];
  busy: boolean;
  onGuess: (characterId: string) => void;
  onGiveUp: () => void;
  onClose: () => void;
};

export function GuessDialog({ standing, dropped, busy, onGuess, onGiveUp, onClose }: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  const option = (id: string) => {
    const c = getCharacter(id);
    return (
      <button key={id} className="pick" aria-pressed={picked === id} onClick={() => setPicked(id)}>
        <Face character={c} />
        <Name className="tile-name">{c.name}</Name>
      </button>
    );
  };
  return (
    <Dialog title="Quem é você?" onClose={onClose}>
      <div className="picker">
        {standing.map(option)}
        {dropped.length > 0 && <p>Descartadas por você</p>}
        {dropped.map(option)}
      </div>
      <div className="pick-actions">
        <button className="btn btn-red" disabled={busy || !picked} onClick={() => picked && onGuess(picked)}>
          {picked ? `Eu sou ${getCharacter(picked).name}` : 'Escolha uma pessoa'}
        </button>
        <small className="pick-note">Se errar, a vez passa.</small>
        <ConfirmButton disabled={busy} label="Desistir e ver quem eu sou" confirm="Desistir mesmo? Fica sem pontos" onConfirm={onGiveUp} />
      </div>
    </Dialog>
  );
}
