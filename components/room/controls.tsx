import { isHost } from '@/lib/game/selectors';
import { ConfirmButton } from '../ui/ConfirmButton';
import type { RoomProps } from './props';

export function LeaveButton({ run, busy, className }: Omit<RoomProps, 'view'> & { className?: string }) {
  return (
    <ConfirmButton
      className={className} disabled={busy} label="Sair da sala" confirm="Toque de novo para sair"
      onConfirm={() => run({ type: 'leave' })}
    />
  );
}

export function PhotoCredits() {
  return <a className="quiet" href="/creditos" target="_blank">Créditos das fotos</a>;
}

export function ClaimHost({ view, run, busy }: RoomProps) {
  if (!view.hostAway || isHost(view)) return null;
  return (
    <p className="claim">
      Quem comanda a sala saiu do ar.{' '}
      <button className="quiet" disabled={busy} onClick={() => run({ type: 'claimHost' })}>Assumir a sala</button>
    </p>
  );
}
