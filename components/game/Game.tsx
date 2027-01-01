import { useEffect, useRef, useState } from 'react';
import { useHold } from '@/lib/client/use-hold';
import { useRoundSheet } from '@/lib/client/use-round-sheet';
import { useWakeLock } from '@/lib/client/use-wake-lock';
import { isHost, nameOf, splitBoard } from '@/lib/game/selectors';
import type { RoomView } from '@/lib/game/types';
import type { Character } from '@/lib/people/themes';
import type { RoomProps } from '../room/props';
import { Dialog } from '../ui/Dialog';
import { AnswerDialog } from './AnswerDialog';
import { AnswersDialog } from './AnswersDialog';
import { AskDialog } from './AskDialog';
import { Board } from './Board';
import { GuessDialog } from './GuessDialog';
import { GuessToast } from './GuessToast';
import { Hands } from './Hands';
import { MenuDialog } from './MenuDialog';
import { NewRoundButton } from './NewRoundButton';
import { Notes } from './Notes';
import { PersonDialog } from './PersonDialog';
import { Ranking } from './Ranking';
import { TurnFlash } from './TurnFlash';

function turnText(view: RoomView) {
  const { turn } = view.round!;
  if (!turn) return 'Fim da rodada';
  const first = turn.number === 1;
  if (turn.playerId === view.meId) return first ? 'Você começa' : 'Sua vez';
  const name = nameOf(view, turn.playerId);
  return first ? `${name} começa` : `Vez de ${name}`;
}

/** A partida, montada de novo a cada rodada. */
export function Game({ view, run, busy }: RoomProps) {
  const round = view.round!;
  const { turn } = round;
  const over = !turn;
  const myTurn = turn?.playerId === view.meId;
  const sheet = useRoundSheet(view.code, round.id);
  const { taken, standing, dropped } = splitBoard(view, sheet.down);
  const [covered, setCovered] = useState(true);
  const [tab, setTab] = useState<'board' | 'notes'>('board');
  const [dialog, setDialog] = useState<'ask' | 'guess' | 'menu' | 'end' | null>(null);
  const [person, setPerson] = useState<Character | null>(null);
  /** Pergunta minha cujas respostas estão na tela. */
  const [watching, setWatching] = useState<string | null>(null);
  /** Pergunta de outro que fechei sem responder. */
  const [postponed, setPostponed] = useState<string | null>(null);
  const hold = useHold(setPerson);
  useWakeLock();

  // Ao voltar para o jogo as cartas vêm tapadas: alguém pode estar olhando sua tela.
  useEffect(() => {
    const hide = () => document.hidden && setCovered(true);
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);

  // O placar só se abre sozinho para quem viu a rodada acabar.
  const wasOver = useRef(over);
  useEffect(() => {
    if (over && !wasOver.current) setDialog('end');
    wasOver.current = over;
  }, [over]);

  const { question } = round;
  const myQuestion = question?.playerId === view.meId ? question : null;
  const toAnswer = question && !myQuestion && !(view.meId in question.answers) ? question : null;
  const myQuestionId = myQuestion?.id;
  useEffect(() => {
    if (myQuestionId) setWatching(myQuestionId);
  }, [myQuestionId]);

  const close = () => setDialog(null);
  const closeGuess = () => setDialog((d) => (d === 'guess' ? null : d));
  const pass = () => turn && void run({ type: 'pass', roundId: round.id, turn: turn.number });
  const passAfterAsking = () => {
    pass();
    close();
  };
  const ask = async (about: string) => {
    if (turn && (await run({ type: 'ask', roundId: round.id, turn: turn.number, about }))) close();
  };
  const answer = (questionId: string, yes: boolean) => void run({ type: 'answer', roundId: round.id, questionId, yes });
  const guess = async (characterId: string) => {
    if (turn && (await run({ type: 'guess', roundId: round.id, turn: turn.number, characterId }))) closeGuess();
  };
  const giveUp = async () => {
    if (await run({ type: 'giveUp', roundId: round.id })) closeGuess();
  };
  const newRound = async () => {
    if (await run({ type: 'start', afterRound: view.roundCount })) close();
  };

  const waitingHost = <p>Esperando {nameOf(view, view.hostId)} sortear de novo.</p>;
  const nextRound = isHost(view) ? <NewRoundButton view={view} busy={busy} onClick={newRound} /> : waitingHost;
  const solved = round.hands.some((h) => h.playerId === view.meId && h.result);

  return (
    <main className="game">
      <header className="bar">
        <div className="turn-box">
          <p className={`turn ${myTurn ? 'turn-mine' : ''}`} role="status">{turnText(view)}</p>
          <p className="round-count">Rodada {round.number}</p>
        </div>
        <button className="chip" onClick={() => setDialog('menu')}>Sala</button>
      </header>

      <Hands view={view} covered={covered} onToggle={() => setCovered(!covered)} hold={hold} />

      <div className="tabs" role="group" aria-label="O que mostrar">
        <button aria-pressed={tab === 'board'} onClick={() => setTab('board')}>Tabuleiro <b>{standing.length}</b></button>
        <button aria-pressed={tab === 'notes'} onClick={() => setTab('notes')}>Notas {round.asked.length > 0 && <b>{round.asked.length}</b>}</button>
      </div>

      <div className="play" data-tab={tab}>
        <Board board={round.board} taken={taken} down={sheet.down} standing={standing.length} onToggle={sheet.toggle} hold={hold} />
        <Notes value={sheet.notes} onChange={sheet.setNotes} themeId={round.themeId} asked={round.asked} fixes={sheet.fixes} onFix={sheet.fix} />
      </div>

      <footer className="actions">
        {over ? (
          nextRound
        ) : myQuestion ? (
          <button className="btn btn-white" onClick={() => setWatching(myQuestion.id)}>Ver respostas</button>
        ) : toAnswer ? (
          <button className="btn btn-red" onClick={() => setPostponed(null)}>Responder {nameOf(view, toAnswer.playerId)}</button>
        ) : myTurn ? (
          <>
            <button className="btn btn-white" disabled={busy} onClick={() => setDialog('ask')}>Perguntar</button>
            <button className="btn btn-red" disabled={busy} onClick={() => setDialog('guess')}>Adivinhar</button>
          </>
        ) : (
          <p>{solved ? 'Você já sabe quem é. Ajude a responder.' : 'Responda com sinceridade e espere sua vez.'}</p>
        )}
      </footer>

      <TurnFlash myTurn={myTurn} turn={turn?.number} />
      <GuessToast view={view} />

      {dialog === 'ask' && myTurn && !myQuestion && (
        <AskDialog themeId={round.themeId} asked={round.asked.map((a) => a.about)} busy={busy} onAsk={ask} onPass={passAfterAsking} onClose={close} />
      )}
      {watching && <AnswersDialog view={view} questionId={watching} onClose={() => setWatching(null)} />}
      {toAnswer && postponed !== toAnswer.id && (
        <AnswerDialog view={view} question={toAnswer} busy={busy} onAnswer={answer} onClose={() => setPostponed(toAnswer.id)} />
      )}
      {dialog === 'guess' && myTurn && !myQuestion && (
        <GuessDialog standing={standing} dropped={dropped} busy={busy} onGuess={guess} onGiveUp={giveUp} onClose={close} />
      )}
      {dialog === 'end' && over && (
        <Dialog title={`Fim da rodada ${round.number}`} onClose={close}>
          <Ranking view={view} />
          {nextRound}
        </Dialog>
      )}
      {dialog === 'menu' && <MenuDialog view={view} run={run} busy={busy} onPass={pass} onNewRound={newRound} onClose={close} />}
      {person && <PersonDialog person={person} onClose={() => setPerson(null)} />}
    </main>
  );
}
