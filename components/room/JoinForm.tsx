import Link from 'next/link';
import { useEffect, useState } from 'react';
import { saved } from '@/lib/client/storage';
import { NAME_MAX } from '@/lib/game/rules';

export function JoinForm({ notice, join }: { notice: string | null; join: (name: string) => Promise<void> }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setName(saved.name()), []);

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
        <h2>Entrar na sala</h2>
        {notice && <p>{notice}</p>}
        <label className="field">
          <span>Seu nome</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} autoComplete="given-name" autoFocus />
        </label>
        <button className="btn btn-red" disabled={busy}>{busy ? 'Entrando...' : 'Entrar'}</button>
        <p className="error" role="alert">{error}</p>
        <Link className="quiet" href="/">Ir para o início</Link>
      </form>
    </main>
  );
}
