'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { useHold, useRoundSheet, useWakeLock } from '@/lib/client';
import { getCharacter, type Character } from '@/lib/themes';
import type { Action, HandView, RoomView } from '@/lib/types';
import { Face } from './Face';
import { ClaimHost, ConfirmButton, Invite, LeaveButton, PhotoCredits, PlayerList, ThemePicker } from './Lobby';

type Props = { view: RoomView; run: (a: Action) => Promise<boolean>; busy: boolean };

const outcome = (h: HandView) => (h.result === 'acertou' ? `${h.place}º lugar` : h.result ? 'desistiu' : '');

export function Game({ view, run, busy }: Props) {
  const round = view.round!;
  const sheet = useRoundSheet(view.code, round.id);
  const [covered, setCovered] = useState(true);
  const [tab, setTab] = useState<'board' | 'notes'>('board');
  const [dialog, setDialog] = useState<'guess' | 'menu' | 'end' | null>(null);
  const [person, setPerson] = useState<Character | null>(null);
  const hold = useHold(setPerson);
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

  const [flash, setFlash] = useState(false);
  useEffect(() => {
    if (!myTurn) return;
    navigator.vibrate?.(120);
    setFlash(true);
    const timer = setTimeout(() => setFlash(false), 1600);
    return () => {
      clearTimeout(timer);
      setFlash(false);
    };
  }, [myTurn, round.turn?.number]);

  const over = !round.turn;
  const wasOver = useRef(over);
  useEffect(() => {
    if (over && !wasOver.current) setDialog('end');
    wasOver.current = over;
  }, [over]);

  const pass = () => round.turn && run({ type: 'pass', roundId: round.id, turn: round.turn.number });
  const guess = async (characterId: string) => {
    if (!round.turn) return;
    if (!(await run({ type: 'guess', roundId: round.id, turn: round.turn.number, characterId }))) return;
    setDialog((d) => (d === 'guess' ? null : d));
  };
  const giveUp = async () => {
    if (await run({ type: 'giveUp', roundId: round.id })) setDialog((d) => (d === 'guess' ? null : d));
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
        <div className="turn-box">
          <p className={`turn ${myTurn ? 'turn-mine' : ''}`} role="status">{turnText}</p>
          <p className="round-count">Rodada {round.number}</p>
        </div>
        <button className="chip" onClick={() => setDialog('menu')}>Sala {view.code}</button>
      </header>

      <section className="hands" aria-label="Pessoas sorteadas">
        {others.map((h) => {
          const p = playerOf(h.playerId)!;
          const c = getCharacter(h.characterId!);
          return (
            <button
              key={h.playerId}
              className={`hand c${p.color} ${covered ? 'is-covered' : ''} ${round.turn?.playerId === p.id ? 'is-turn' : ''}`}
              {...hold(covered ? null : c, () => setCovered(!covered))}
              aria-label={covered ? `Ver a pessoa de ${p.name}` : `${p.name} é ${c.name}. Tapar`}
            >
              <span className="hand-owner"><span>{p.name}</span><Score value={p.score} /></span>
              {covered ? <span className="face face-cover">Toque para ver</span> : <Face character={c} />}
              <span className="hand-name">{covered ? '\u00a0' : c.name}</span>
              {h.result && <span className="hand-result">{outcome(h)}</span>}
            </button>
          );
        })}
        <div className={`hand c${playerOf(view.meId)!.color} ${myTurn ? 'is-turn' : ''}`}>
          <span className="hand-owner"><span>Você</span><Score value={playerOf(view.meId)!.score} /></span>
          {mine.characterId ? <Face character={getCharacter(mine.characterId)} /> : <span className="face face-me">?</span>}
          <span className="hand-name">{mine.characterId ? getCharacter(mine.characterId).name : '\u00a0'}</span>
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
            const c = getCharacter(id);
            const owner = others.find((h) => h.characterId === id);
            const down = !!owner || sheet.down.includes(id);
            return (
              <button
                key={id}
                className={`tile ${down ? 'is-down' : ''}`}
                aria-pressed={down}
                aria-label={`${c.name}, ${down ? 'descartado' : 'de pé'}`}
                aria-disabled={!!owner}
                {...hold(c, () => !owner && sheet.toggle(id))}
              >
                <span className="tile-in">
                  <span className="tile-front"><Face character={c} /><span className="tile-name">{c.name}</span></span>
                  <span className="tile-back">{c.name}</span>
                </span>
              </button>
            );
          })}
          <p className="board-hint">Não conhece alguém? Segure o dedo na carta.</p>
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

      {flash && <div className="your-turn" aria-hidden="true"><span>Sua vez</span></div>}
      <GuessToast view={view} />

      {dialog === 'guess' && myTurn && (
        <Dialog title="Quem é você?" onClose={() => setDialog(null)}>
          <GuessPicker
            standing={round.board.filter((id) => !taken.has(id) && !sheet.down.includes(id))}
            dropped={round.board.filter((id) => !taken.has(id) && sheet.down.includes(id))}
            busy={busy}
            onGuess={guess}
          >
            <ConfirmButton disabled={busy} label="Desistir e ver quem eu sou" confirm="Desistir mesmo? Fica sem pontos" onConfirm={giveUp} />
          </GuessPicker>
        </Dialog>
      )}

      {dialog === 'end' && over && (
        <Dialog title={`Fim da rodada ${round.number}`} onClose={() => setDialog(null)}>
          <Ranking view={view} />
          {isHost ? (
            <button className="btn btn-red" disabled={busy || view.players.length < 2} onClick={newRound}>Nova rodada</button>
          ) : (
            <p>Esperando {playerOf(view.hostId)?.name} sortear de novo.</p>
          )}
        </Dialog>
      )}

      {person && (
        <Dialog title={person.name} onClose={() => setPerson(null)}>
          <div className="person">
            <Face character={person} />
            <PersonAbout person={person} />
          </div>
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
          {!getCharacter(round.board[0]).traits && <PhotoCredits />}
          {isHost && view.players.some((p) => p.score > 0) && (
            <ConfirmButton disabled={busy} label="Zerar placar" confirm="Zerar os pontos de todos?" onConfirm={() => run({ type: 'resetScores' })} />
          )}
          <LeaveButton run={run} busy={busy} />
        </Dialog>
      )}
    </main>
  );
}

const points = (n: number) => `${n} ${n === 1 ? 'ponto' : 'pontos'}`;

function Score({ value }: { value: number }) {
  return <b className="score" aria-label={points(value)}>{value}</b>;
}

/** Conta para a mesa o palpite que acabou de sair. */
function GuessToast({ view }: { view: RoomView }) {
  const guess = view.round!.guess;
  // Ao abrir a tela, o palpite guardado já é passado.
  const seen = useRef(guess?.turn);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!guess || guess.turn === seen.current) return;
    seen.current = guess.turn;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 5000);
    return () => clearTimeout(timer);
  }, [guess?.turn]);

  let text = '';
  if (visible && guess) {
    const mine = guess.playerId === view.meId;
    const who = view.players.find((p) => p.id === guess.playerId)?.name ?? 'Alguém';
    const person = getCharacter(guess.characterId).name;
    const won = view.round!.hands.find((h) => h.playerId === guess.playerId)?.points ?? 0;
    text = guess.correct
      ? mine ? `Acertou! Você é ${person}. Ganhou ${points(won)}` : `${who} acertou: ${person}. Ganhou ${points(won)}`
      : mine ? `Errou, você não é ${person}` : `${who} chutou ${person} e errou`;
  }
  return <p className={`toast ${guess?.correct ? 'toast-good' : ''}`} role="status" hidden={!text}>{text}</p>;
}

function GuessPicker({ standing, dropped, busy, onGuess, children }: {
  standing: string[]; dropped: string[]; busy: boolean; onGuess: (id: string) => void; children: React.ReactNode;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const option = (id: string) => {
    const c = getCharacter(id);
    return (
      <button key={id} className="pick" aria-pressed={picked === id} onClick={() => setPicked(id)}>
        <Face character={c} />
        <span className="tile-name">{c.name}</span>
      </button>
    );
  };
  return (
    <>
      <div className="picker">
        {standing.map(option)}
        {dropped.length > 0 && <p>Descartadas por você</p>}
        {dropped.map(option)}
      </div>
      <div className="pick-actions">
        <button className="btn btn-red" disabled={busy || !picked} onClick={() => picked && onGuess(picked)}>
          {picked ? `Eu sou ${getCharacter(picked).name}` : 'Escolha uma pessoa'}
        </button>
        <small className="pick-note">Se errar, a vez passa.</small>
        {children}
      </div>
    </>
  );
}

function Ranking({ view }: { view: RoomView }) {
  const hands = new Map(view.round!.hands.map((h) => [h.playerId, h]));
  const players = [...view.players].sort((a, b) => b.score - a.score);
  return (
    <ol className="ranking">
      {players.map((p) => {
        const h = hands.get(p.id);
        return (
          <li key={p.id}>
            <span className={`dot c${p.color}`}>{1 + players.filter((q) => q.score > p.score).length}</span>
            <span className="ranking-who">
              <strong>{p.name}{p.id === view.meId && ' (você)'}</strong>
              {h?.characterId && <small>{h.result === 'acertou' ? 'Acertou' : 'Desistiu'}: {getCharacter(h.characterId).name}</small>}
            </span>
            {!!h?.points && <span className="ranking-plus">+{h.points}</span>}
            <b aria-label={points(p.score)}>{p.score}</b>
          </li>
        );
      })}
    </ol>
  );
}

function PersonAbout({ person }: { person: Character }) {
  // "Chaves" é o apelido no jogo; o artigo traz o nome de verdade.
  const fullName = person.wiki?.replace(/ \(.*\)$/, '');
  const real = fullName && fullName !== person.name && <p className="person-full">{fullName}</p>;
  if (!person.facts) return real || null;

  const [sex, jobs, from, died, known] = person.facts;
  const man = sex === 'H';
  return (
    <div className="person-about">
      <div>
        <p className="person-tags">
          <span>{man ? 'Homem' : 'Mulher'}</span>
          <span className={died ? 'is-dead' : 'is-alive'}>{died ? (man ? 'Morto' : 'Morta') : (man ? 'Vivo' : 'Viva')}</span>
          <span>{person.group}</span>
        </p>
        {real}
      </div>
      <p className="person-facts">
        {person.name} {died ? 'foi' : 'é'} {man ? 'um' : 'uma'}{' '}
        {jobs.split(' e ').map((job, i) => <Fragment key={job}>{i > 0 && ' e '}<mark>{job}</mark></Fragment>)}{' '}
        <mark>{from}</mark>
        {died > 0 && <> que faleceu em <mark>{died}</mark></>}
      </p>
      <p><strong>{man ? 'Conhecido' : 'Conhecida'} por</strong> {known}</p>
    </div>
  );
}

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const touched = useRef(false);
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
      onPointerDownCapture={() => { touched.current = true; }}
      onClickCapture={(e) => {
        // Ao soltar o dedo que segurava a carta, o clique cai aqui: não vale. detail 0 é teclado.
        if (!touched.current && e.detail > 0) { e.preventDefault(); e.stopPropagation(); }
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="stack dialog-in">
        <div className="dialog-head"><h2>{title}</h2><button className="quiet" onClick={onClose}>Fechar</button></div>
        {children}
      </div>
    </dialog>
  );
}
