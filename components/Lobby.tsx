'use client';

import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { usePhotos } from '@/lib/client';
import { THEMES } from '@/lib/themes';
import type { Action, RoomView } from '@/lib/types';
import { Face } from './Face';

type Props = { view: RoomView; run: (a: Action) => Promise<boolean>; busy: boolean };

export function Invite({ code }: { code: string }) {
  const [url, setUrl] = useState('');
  const [copied, setCopied] = useState(false);
  useEffect(() => setUrl(`${location.origin}/s/${code}`), [code]);

  const share = async () => {
    try {
      if (navigator.share) return await navigator.share({ title: 'Cara a Cara', url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {}
  };
  return (
    <div className="invite">
      <div className="qr">{url && <QRCodeSVG value={url} size={132} title={`Entrar na sala ${code}`} />}</div>
      <div>
        <p className="invite-label">Código da sala</p>
        <p className="invite-code">{code}</p>
        <button className="quiet" onClick={share}>{copied ? 'Link copiado' : 'Enviar link'}</button>
      </div>
    </div>
  );
}

export function PlayerList({ view, run, busy }: Props) {
  const isHost = view.meId === view.hostId;
  return (
    <ul className="players">
      {view.players.map((p) => (
        <li key={p.id} className={p.online ? '' : 'away'}>
          <span className={`dot c${p.color}`} />
          <span className="player-name">{p.name}{p.id === view.meId && ' (você)'}</span>
          <span className="player-tag">{!p.online ? 'ausente' : p.id === view.hostId ? 'comanda a sala' : ''}</span>
          {isHost && p.id !== view.meId && (
            <button className="quiet" disabled={busy} onClick={() => run({ type: 'remove', playerId: p.id })} aria-label={`Tirar ${p.name} da sala`}>
              Tirar
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

export function ThemePicker({ view, run, busy }: Props) {
  return (
    <fieldset className="themes" disabled={busy}>
      <legend>Tema</legend>
      {THEMES.map((t) => (
        <label key={t.id} className="theme">
          <input type="radio" name="theme" checked={view.themeId === t.id} onChange={() => run({ type: 'theme', themeId: t.id })} />
          <span className="theme-faces">{t.characters.slice(0, 3).map((c) => <Face key={c.id} character={c} />)}</span>
          <span><strong>{t.name}</strong><small>{t.hint}</small></span>
        </label>
      ))}
    </fieldset>
  );
}

export function PhotoCredits({ themeId }: { themeId: string }) {
  const photos = usePhotos(themeId);
  const credited = THEMES.find((t) => t.id === themeId)!.characters.filter((c) => photos?.[c.id]);
  if (!credited.length) return null;
  return (
    <details className="credits">
      <summary>Créditos das fotos</summary>
      <p>Autor e licença de cada foto estão na Wikipédia:</p>
      <p>
        {credited.map((c) => (
          <a key={c.id} href={photos![c.id].credit} target="_blank" rel="noreferrer">{c.name}</a>
        ))}
      </p>
    </details>
  );
}

export function ClaimHost({ view, run, busy }: Props) {
  if (!view.hostAway || view.hostId === view.meId) return null;
  return (
    <p className="claim">
      Quem comanda a sala saiu do ar.{' '}
      <button className="quiet" disabled={busy} onClick={() => run({ type: 'claimHost' })}>Assumir a sala</button>
    </p>
  );
}

export function Lobby({ view, run, busy }: Props) {
  const isHost = view.meId === view.hostId;
  const host = view.players.find((p) => p.id === view.hostId);
  const ready = view.players.length >= 2;
  const theme = THEMES.find((t) => t.id === view.themeId)!;
  const waiting = !!view.round;

  return (
    <main className="lobby">
      <h1 className="logo logo-small">Cara a Cara</h1>
      <div className="panel"><Invite code={view.code} /></div>
      <section className="panel stack">
        <h2>Na sala: {view.players.length} de 4</h2>
        <PlayerList view={view} run={run} busy={busy} />
        <ClaimHost view={view} run={run} busy={busy} />
      </section>
      <section className="panel stack">
        {isHost ? (
          <ThemePicker view={view} run={run} busy={busy} />
        ) : (
          <p>Tema: <strong>{theme.name}</strong></p>
        )}
        {!theme.characters[0].traits && <PhotoCredits themeId={view.themeId} />}
        {waiting ? (
          <p role="status">Tem uma rodada rolando. Você entra na próxima.</p>
        ) : !isHost ? (
          <p role="status">Esperando {host?.name} começar.</p>
        ) : null}
        {isHost && (
          <button
            className="btn btn-red"
            disabled={busy || !ready}
            onClick={() => run({ type: 'start', afterRound: view.roundCount })}
          >
            {ready ? 'Sortear e começar' : 'Falta mais um jogador'}
          </button>
        )}
      </section>
      <button className="quiet quiet-light" disabled={busy} onClick={() => run({ type: 'leave' })}>Sair da sala</button>
    </main>
  );
}
