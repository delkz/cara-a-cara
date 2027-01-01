'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { local, NAME_KEY, useRoom } from '@/lib/client';
import type { Action } from '@/lib/types';
import { Game } from './Game';
import { Lobby } from './Lobby';

export function Room({ code }: { code: string }) {
  const { status, view, offline, notice, act, join } = useRoom(code);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
      <main className="home">
        <h1 className="logo">Cara a Cara</h1>
        <div className="panel stack">
          <h2>A sala {code} está fechada</h2>
          <p>As salas fecham quando todo mundo sai ou depois de um tempo sem jogo. Confira o código ou crie outra.</p>
          <Link className="btn btn-red" href="/">Voltar ao início</Link>
        </div>
      </main>
    );
  }
  if (status === 'join') return <JoinForm code={code} notice={notice} join={join} />;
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

function JoinForm({ code, notice, join }: { code: string; notice: string | null; join: (name: string) => Promise<void> }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setName(local.get<string>(NAME_KEY) ?? ''), []);

  return (
    <main className="home">
      <h1 className="logo">Cara a Cara</h1>
      <form
        className="panel stack"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          try {
            await join(name);
          } catch (err) {
            setError((err as Error).message);
            setBusy(false);
          }
        }}
      >
        <h2>Entrar na sala {code}</h2>
        {notice && <p>{notice}</p>}
        <label className="field">
          <span>Seu nome</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} autoComplete="given-name" autoFocus />
        </label>
        <button className="btn btn-red" disabled={busy}>{busy ? 'Entrando...' : 'Entrar'}</button>
        <p className="error" role="alert">{error}</p>
        <Link className="quiet" href="/">Ir para o início</Link>
      </form>
    </main>
  );
}
