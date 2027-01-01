import { ANSWER_MS } from '@/lib/game/rules';

export function Countdown({ seconds }: { seconds: number }) {
  return (
    <div className="countdown">
      <progress max={ANSWER_MS / 1000} value={seconds} aria-label="Tempo para responder" />
      <span>{seconds} s</span>
    </div>
  );
}
