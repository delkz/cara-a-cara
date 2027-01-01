'use client';

import { useEffect, useRef, useState } from 'react';
import { useRoundSheet, useWakeLock } from '@/lib/client';
import { getCharacter } from '@/lib/themes';
import type { Action, HandView, Result, RoomView } from '@/lib/types';
import { Face } from './Face';
import { ClaimHost, Invite, PhotoCredits, PlayerList, ThemePicker } from './Lobby';

type Props = { view: RoomView; run: (a: Action) => Promise<boolean>; busy: boolean };

const outcome = (h: HandView) => (h.result === 'acertou' ? `${h.place}º a descobrir` : h.result ? 'desistiu' : '');

export function Game({ view, run, busy }: Props) {
  const round = view.round!;
  const sheet = useRoundSheet(view.code, round.id);
  const [covered, setCovered] = useState(true);
  const [tab, setTab] = useState<'board' | 'notes'>('board');
  const [dialog, setDialog] = useState<'guess' | 'menu' | null>(null);
  useWakeLock();

  // Ao voltar para o jogo as cartas vêm tapadas: alguém pode estar olhando sua tela.
  useEffect(() => {
    const hide = () => document.hidden && setCovered(true);
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);

  const mine = round.hands.find((h) => h.playerId === view.meId)!;
  const others = round.hands.filter((h) => h !== mine);
  const playerOf = (id: string) => view.players.find((p) => p.id === id);
  const isHost = view.meId === view.hostId;
  const myTurn = round.turn?.playerId === view.meId;
  const turnName = round.turn && playerOf(round.turn.playerId)?.name;
  const taken = new Set(others.map((h) => h.characterId));
  const standing = round.board.filter((id) => !taken.has(id) && !sheet.down.includes(id)).length;

  useEffect(() => {
    if (myTurn) navigator.vibrate?.(120);
  }, [myTurn]);

  const pass = () => round.turn && run({ type: 'pass', roundId: round.id, turn: round.turn.number });
  const reveal = async (result: Result) => {
    if (await run({ type: 'reveal', roundId: round.id, result })) setDialog(null);
  };
  const newRound = async () => {
    if (await run({ type: 'start', afterRound: view.roundCount })) setDialog(null);
  };

  const turnText = !round.turn
    ? 'Fim da rodada'
    : myTurn
      ? round.turn.number === 1 ? 'Você começa' : 'Sua vez'
      : round.turn.number === 1 ? `${turnName} começa` : `Vez de ${turnName}`;

  return (
    <main className="game">
      <header className="bar">
        <p className={`turn ${myTurn ? 'turn-mine' : ''}`} role="status">{turnText}</p>
        <button className="chip" onClick={() => setDialog('menu')}>Sala {view.code}</button>
      </header>

      <section className="hands" aria-label="Pessoas sorteadas">
        {others.map((h) => {
          const p = playerOf(h.playerId)!;
          const c = getCharacter(h.characterId!)!;
          return (
            <button
              key={h.playerId}
              className={`hand c${p.color} ${covered ? 'is-covered' : ''} ${round.turn?.playerId === p.id ? 'is-turn' : ''}`}
              onClick={() => setCovered(!covered)}
              aria-label={covered ? `Ver a pessoa de ${p.name}` : `${p.name} é ${c.name}. Tapar`}
            >
              <span className="hand-owner">{p.name}</span>
              {covered ? <span className="face face-cover">Toque para ver</span> : <Face character={c} />}
              <span className="hand-name">{covered ? '\u00a0' : c.name}</span>
              {h.result && <span className="hand-result">{outcome(h)}</span>}
            </button>
          );
        })}
        <div className={`hand c${playerOf(view.meId)!.color} ${myTurn ? 'is-turn' : ''}`}>
          <span className="hand-owner">Você</span>
          {mine.characterId ? <Face character={getCharacter(mine.characterId)!} /> : <span className="face face-me">?</span>}
          <span className="hand-name">{mine.characterId ? getCharacter(mine.characterId)!.name : '\u00a0'}</span>
          {mine.result && <span className="hand-result">{outcome(mine)}</span>}
        </div>
      </section>

      <div className="tabs" role="group" aria-label="O que mostrar">
        <button aria-pressed={tab === 'board'} onClick={() => setTab('board')}>Tabuleiro <b>{standing}</b></button>
        <button aria-pressed={tab === 'notes'} onClick={() => setTab('notes')}>Notas</button>
      </div>

      <div className="play" data-tab={tab}>
        <section className="board" aria-label={`Tabuleiro, ${standing} de pé`}>
          {round.board.map((id) => {
            const c = getCharacter(id)!;
            const owner = others.find((h) => h.characterId === id);
            const down = !!owner || sheet.down.includes(id);
            return (
              <button
                key={id}
                className={`tile ${down ? 'is-down' : ''}`}
                aria-pressed={down}
                aria-label={`${c.name}, ${down ? 'descartado' : 'de pé'}`}
                disabled={!!owner}
                onClick={() => sheet.toggle(id)}
              >
                <span className="tile-in">
                  <span className="tile-front"><Face character={c} /><span className="tile-name">{c.name}</span></span>
                  <span className="tile-back">{c.name}</span>
                </span>
              </button>
            );
          })}
        </section>
        <section className="notes">
          <label htmlFor="notes">Suas notas</label>
          <textarea
            id="notes"
            value={sheet.notes}
            onChange={(e) => sheet.setNotes(e.target.value)}
            placeholder="Anote aqui o que já descobriu"
          />
          <small>Só aparecem neste celular.</small>
        </section>
      </div>

      <footer className="actions">
        {myTurn ? (
          <>
            <button className="btn btn-white" disabled={busy} onClick={pass}>Passar a vez</button>
            <button className="btn btn-red" disabled={busy} onClick={() => setDialog('guess')}>Adivinhar</button>
          </>
        ) : !round.turn && isHost ? (
          <button className="btn btn-red" disabled={busy || view.players.length < 2} onClick={newRound}>Nova rodada</button>
        ) : (
          <p>
            {!round.turn
              ? `Esperando ${playerOf(view.hostId)?.name} sortear de novo.`
              : mine.result ? 'Você já sabe quem é. Ajude a responder.' : 'Responda com sinceridade e espere sua vez.'}
          </p>
        )}
      </footer>

      {dialog === 'guess' && myTurn && (
        <Dialog title="Diga seu palpite em voz alta" onClose={() => setDialog(null)}>
          <p>O pessoal vê quem você é e confirma. Como foi?</p>
          <button className="btn btn-green" disabled={busy} onClick={() => reveal('acertou')}>Acertei</button>
          <button className="btn btn-white" disabled={busy} onClick={async () => { if (await pass()) setDialog(null); }}>
            Errei, passar a vez
          </button>
          <button className="quiet" disabled={busy} onClick={() => reveal('desistiu')}>Desistir e ver quem eu sou</button>
        </Dialog>
      )}

      {dialog === 'menu' && (
        <Dialog title={`Rodada ${round.number}`} onClose={() => setDialog(null)}>
          <Invite code={view.code} />
          <PlayerList view={view} run={run} busy={busy} />
          <ClaimHost view={view} run={run} busy={busy} />
          {isHost && (
            <>
              {round.turn && !myTurn && (
                <button className="btn btn-white" disabled={busy} onClick={pass}>Pular a vez de {turnName}</button>
              )}
              <ThemePicker view={view} run={run} busy={busy} />
              <button className="btn btn-red" disabled={busy || view.players.length < 2} onClick={newRound}>
                {round.turn ? 'Encerrar e sortear de novo' : 'Nova rodada'}
              </button>
            </>
          )}
          {!getCharacter(round.board[0])!.traits && <PhotoCredits themeId={round.themeId} />}
          <button className="quiet" disabled={busy} onClick={() => run({ type: 'leave' })}>Sair da sala</button>
        </Dialog>
      )}
    </main>
  );
}

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="stack dialog-in">
        <div className="dialog-head"><h2>{title}</h2><button className="quiet" onClick={onClose}>Fechar</button></div>
        {children}
      </div>
    </dialog>
  );
}
