'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { enterRoom } from '@/lib/client/enter-room';
import { saved } from '@/lib/client/storage';
import { CODE_LENGTH, NAME_MAX } from '@/lib/game/rules';
import { TURMA } from '@/lib/people/turma';
import { DrawnFace } from './face/DrawnFace';
import { EyeButton } from './ui/EyeButton';

/** Direto da turma desenhada: o início não precisa baixar a lista de famosos. */
const COVER = ['Dandara', 'Nando', 'Olívia', 'Renato', 'Elisa', 'Paulo'].map((name) => TURMA.find(([n]) => n === name)!);

export function Home() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setName(saved.name()), []);

  const enter = async (kind: 'create' | 'join') => {
    setError(null);
    if (!name.trim()) return setError('Escreva seu nome primeiro.');
    if (kind === 'join' && code.length !== CODE_LENGTH) return setError(`O código da sala tem ${CODE_LENGTH} letras.`);
    setBusy(kind);
    try {
      const session = await enterRoom(name, kind === 'join' ? code : undefined);
      saved.setCurrent(session.code);
      router.push('/sala');
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  };

  return (
    <main className="home">
      <div className="cover" aria-hidden="true">
        {COVER.map(([n, traits]) => (
          <span key={n} className="cover-card"><DrawnFace traits={traits} /></span>
        ))}
      </div>
      <h1 className="logo">Cara a Cara</h1>
      <p className="lead">Todo mundo vê quem você é, menos você. Pergunte, descarte e descubra.</p>

      <div className="panel stack">
        <label className="field">
          <span>Seu nome</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} autoComplete="given-name" />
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
          <div className="field">
            <label htmlFor="code">Código da sala</label>
            <div className="code-field">
              <input
                id="code"
                className={`code-input ${showCode ? '' : 'is-secret'}`}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/[^a-z]/gi, '').toUpperCase().slice(0, CODE_LENGTH))}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
              />
              <EyeButton shown={showCode} onToggle={() => setShowCode(!showCode)} />
            </div>
          </div>
          <button className="btn btn-blue" disabled={!!busy}>{busy === 'join' ? 'Entrando...' : 'Entrar'}</button>
        </form>
        <p className="error" role="alert">{error}</p>
      </div>
    </main>
  );
}
