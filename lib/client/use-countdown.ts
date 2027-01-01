import { useEffect, useState } from 'react';

const toSeconds = (ms: number) => Math.max(0, Math.ceil(ms / 1000));

/** Segundos que faltam. Conta no relógio do aparelho e se acerta a cada consulta ao servidor. */
export function useCountdown(endsIn: number) {
  const [seconds, setSeconds] = useState(toSeconds(endsIn));
  useEffect(() => {
    const end = Date.now() + endsIn;
    const tick = () => setSeconds(toSeconds(end - Date.now()));
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [endsIn]);
  return seconds;
}
