'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { enterRoom, local, NAME_KEY } from '@/lib/client';
import { getTheme } from '@/lib/themes';
import { Face } from './Face';

const COVER = ['Dandara', 'Nando', 'Olívia', 'Renato', 'Elisa', 'Paulo'].map(
  (name) => getTheme('turma')!.characters.find((c) => c.name === name)!,
);

export function Home() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setName(local.get<string>(NAME_KEY) ?? ''), []);

  const enter = async (kind: 'create' | 'join') => {
    setError(null);
    if (!name.trim()) return setError('Escreva seu nome primeiro.');
    if (kind === 'join' && code.length !== 4) return setError('O código da sala tem 4 letras.');
    setBusy(kind);
    try {
      const session = await enterRoom(name, kind === 'join' ? code : undefined);
      router.push(`/s/${session.code}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  };

  return (
    <main className="home">
      <div className="cover" aria-hidden="true">
        {COVER.map((c) => (
          <span key={c.id} className="cover-card"><Face character={c} /></span>
        ))}
      </div>
      <h1 className="logo">Cara a Cara</h1>
      <p className="lead">Todo mundo vê quem você é, menos você. Pergunte, descarte e descubra.</p>

      <div className="panel stack">
        <label className="field">
          <span>Seu nome</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} autoComplete="given-name" />
        </label>
        <button className="btn btn-red" disabled={!!busy} onClick={() => enter('create')}>
          {busy === 'create' ? 'Criando...' : 'Criar sala'}
        </button>
        <form
          className="join-row"
          onSubmit={(e) => {
            e.preventDefault();
            void enter('join');
          }}
        >
          <label className="field">
            <span>Código da sala</span>
            <input
              className="code-input"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^a-z]/gi, '').toUpperCase().slice(0, 4))}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <button className="btn btn-blue" disabled={!!busy}>{busy === 'join' ? 'Entrando...' : 'Entrar'}</button>
        </form>
        <p className="error" role="alert">{error}</p>
      </div>
    </main>
  );
}
