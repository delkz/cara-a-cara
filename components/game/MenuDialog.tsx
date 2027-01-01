import { nameOf, isHost } from '@/lib/game/selectors';
import { getCharacter } from '@/lib/people/themes';
import { ClaimHost, LeaveButton, PhotoCredits } from '../room/controls';
import { Invite } from '../room/Invite';
import { PlayerList } from '../room/PlayerList';
import type { RoomProps } from '../room/props';
import { ThemePicker } from '../room/ThemePicker';
import { ConfirmButton } from '../ui/ConfirmButton';
import { Dialog } from '../ui/Dialog';
import { NewRoundButton } from './NewRoundButton';

type Props = RoomProps & { onPass: () => void; onNewRound: () => void; onClose: () => void };

/** A sala, sem sair da partida. */
export function MenuDialog({ view, run, busy, onPass, onNewRound, onClose }: Props) {
  const round = view.round!;
  const host = isHost(view);
  return (
    <Dialog title={`Rodada ${round.number}`} onClose={onClose}>
      <Invite code={view.code} />
      <PlayerList view={view} run={run} busy={busy} />
      <ClaimHost view={view} run={run} busy={busy} />
      {host && (
        <>
          {round.turn && round.turn.playerId !== view.meId && (
            <button className="btn btn-white" disabled={busy} onClick={onPass}>Pular a vez de {nameOf(view, round.turn.playerId)}</button>
          )}
          <ThemePicker view={view} run={run} busy={busy} />
          <NewRoundButton view={view} busy={busy} onClick={onNewRound} />
        </>
      )}
      {!getCharacter(round.board[0]).traits && <PhotoCredits />}
      {host && view.players.some((p) => p.score > 0) && (
        <ConfirmButton disabled={busy} label="Zerar placar" confirm="Zerar os pontos de todos?" onConfirm={() => run({ type: 'resetScores' })} />
      )}
      <LeaveButton run={run} busy={busy} />
    </Dialog>
  );
}
