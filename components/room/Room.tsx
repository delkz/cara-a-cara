'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { saved } from '@/lib/client/storage';
import { useRoom } from '@/lib/client/use-room';
import type { Action } from '@/lib/game/types';
import { Game } from '../game/Game';
import { Notice } from '../ui/Notice';
import { JoinForm } from './JoinForm';
import { Lobby } from './Lobby';

export function Room({ code }: { code: string }) {
  const { status, view, offline, notice, act, join } = useRoom(code);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Quem chega pelo link traz o código no endereço: tira de lá, para não aparecer numa transmissão de tela.
  useEffect(() => {
    saved.setCurrent(code);
    if (location.pathname !== '/sala') history.replaceState(null, '', '/sala');
  }, [code]);

  const run = async (action: Action) => {
    setBusy(true);
    setError(null);
    try {
      await act(action);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (status === 'missing') {
    return (
      <Notice
        title={`A sala ${code} está fechada`}
        text="As salas fecham quando todo mundo sai ou depois de um tempo sem jogo. Confira o código ou crie outra."
      >
        <Link className="btn btn-red" href="/">Voltar ao início</Link>
      </Notice>
    );
  }
  if (status === 'join') return <JoinForm notice={notice} join={join} />;
  if (!view) return <main className="home"><p className="lead" role="status">{offline ? 'Sem conexão. Tentando de novo...' : 'Abrindo a sala...'}</p></main>;

  const playing = view.round?.hands.some((h) => h.playerId === view.meId);
  return (
    <>
      {offline && <p className="banner" role="status">Sem conexão. Tentando de novo...</p>}
      {error && (
        <p className="banner banner-error" role="alert">
          {error} <button onClick={() => setError(null)}>Fechar</button>
        </p>
      )}
      {playing ? (
        <Game key={view.round!.id} view={view} run={run} busy={busy} />
      ) : (
        <Lobby view={view} run={run} busy={busy} />
      )}
    </>
  );
}
