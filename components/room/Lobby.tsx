import { MAX_PLAYERS, MIN_PLAYERS } from '@/lib/game/rules';
import { isHost, nameOf } from '@/lib/game/selectors';
import { getTheme } from '@/lib/people/themes';
import { ClaimHost, LeaveButton, PhotoCredits } from './controls';
import { Invite } from './Invite';
import { PlayerList } from './PlayerList';
import type { RoomProps } from './props';
import { ThemePicker } from './ThemePicker';

/** Sala de espera: convite, quem chegou e o tema. */
export function Lobby({ view, run, busy }: RoomProps) {
  const host = isHost(view);
  const ready = view.players.length >= MIN_PLAYERS;
  const theme = getTheme(view.themeId)!;
  const waiting = !!view.round;

  return (
    <main className="lobby">
      <h1 className="logo logo-small">Cara a Cara</h1>
      <div className="panel"><Invite code={view.code} /></div>
      <section className="panel stack">
        <h2>Na sala: {view.players.length} de {MAX_PLAYERS}</h2>
        <PlayerList view={view} run={run} busy={busy} />
        <ClaimHost view={view} run={run} busy={busy} />
      </section>
      <section className="panel stack">
        {host ? (
          <ThemePicker view={view} run={run} busy={busy} />
        ) : (
          <p>Tema: <strong>{theme.name}</strong></p>
        )}
        {!theme.characters[0].traits && <PhotoCredits />}
        {waiting ? (
          <p role="status">Tem uma rodada rolando. Você entra na próxima.</p>
        ) : !host ? (
          <p role="status">Esperando {nameOf(view, view.hostId)} começar.</p>
        ) : null}
        {host && (
          <button
            className="btn btn-red"
            disabled={busy || !ready}
            onClick={() => run({ type: 'start', afterRound: view.roundCount })}
          >
            {ready ? 'Sortear e começar' : 'Falta mais um jogador'}
          </button>
        )}
      </section>
      <LeaveButton className="quiet-light" run={run} busy={busy} />
    </main>
  );
}
